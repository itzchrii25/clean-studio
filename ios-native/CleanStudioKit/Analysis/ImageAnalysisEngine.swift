import CoreGraphics
import CryptoKit
import Foundation
import Photos
import Vision

/// NOTA DI VERIFICA: Su Windows questi file sono verificati solo staticamente.
/// La compilazione definitiva e l'esecuzione richiedono macOS / Xcode e un iPhone reale.
public struct CSPhotoQualityScore: Codable, Sendable {
    public let localIdentifier: String
    /// Varianza del laplaciano discreto 3×3 (valori bassi indicano minore nitidezza).
    public let blurVariance: Double?
}

/// Motore di analisi on-device.
/// Nessuna immagine viene mai inviata fuori dall'iPhone.
public final class ImageAnalysisEngine: @unchecked Sendable {
    private let imageManager = PHCachingImageManager()

    public init() {}

    /// Hash SHA-256 binario per individuare duplicati esatti.
    public func sha256Hex(for data: Data) -> String {
        let digest = SHA256.hash(data: data)
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    /// Calcola il SHA-256 locale per un PHAsset senza forzare download da iCloud.
    public func computeSha256(for asset: PHAsset) async -> String? {
        await withCheckedContinuation { continuation in
            let options = PHImageRequestOptions()
            options.isNetworkAccessAllowed = false
            options.deliveryMode = .highQualityFormat
            
            imageManager.requestImageDataAndOrientation(for: asset, options: options) { data, _, _, info in
                let isCancelled = (info?[PHImageCancelledKey] as? Bool) ?? false
                let hasError = info?[PHImageErrorKey] != nil
                guard let data = data, !isCancelled, !hasError else {
                    continuation.resume(returning: nil)
                    return
                }
                let hash = self.sha256Hex(for: data)
                continuation.resume(returning: hash)
            }
        }
    }

    /// Genera il `VNFeaturePrintObservation` di Vision per confrontare la somiglianza visiva.
    /// Distanze ridotte (es. `< 0.35`) indicano fotografie quasi identiche o raffiche.
    public func featurePrint(for cgImage: CGImage) throws -> VNFeaturePrintObservation? {
        let request = VNGenerateImageFeaturePrintRequest()
        let handler = VNImageRequestHandler(cgImage: cgImage, options: [:])
        try handler.perform([request])
        return request.results?.first as? VNFeaturePrintObservation
    }

    /// Serializza una VNFeaturePrintObservation in Base64 tramite archiviazione sicura.
    public func featurePrintDataBase64(for observation: VNFeaturePrintObservation) -> String? {
        do {
            let data = try NSKeyedArchiver.archivedData(withRootObject: observation, requiringSecureCoding: true)
            return data.base64EncodedString()
        } catch {
            return nil
        }
    }

    /// Deserializza una VNFeaturePrintObservation da Base64.
   public func observation(fromBase64 base64String: String) -> VNFeaturePrintObservation? {
        guard let data = Data(base64Encoded: base64String),
              let observation = try? NSKeyedUnarchiver.unarchivedObject(
                  ofClass: VNFeaturePrintObservation.self,
                  from: data
              ) else {
            return nil
        }
        return observation
    }

    /// Calcola il feature print Vision per un PHAsset e restituisce la stringa Base64.
    public func computeFeaturePrintBase64(for asset: PHAsset) async -> String? {
        let cgImage: CGImage? = await withCheckedContinuation { continuation in
            var resumed = false
            let opts = PHImageRequestOptions()
            opts.deliveryMode = .highQualityFormat
            opts.resizeMode = .fast
            opts.isNetworkAccessAllowed = false
            
            imageManager.requestImage(
                for: asset,
                targetSize: CGSize(width: 512, height: 512),
                contentMode: .aspectFit,
                options: opts
            ) { image, info in
                guard !resumed else { return }
                let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) ?? false
                let isCancelled = (info?[PHImageCancelledKey] as? Bool) ?? false
                let hasError = info?[PHImageErrorKey] != nil
                if isDegraded && !isCancelled && !hasError { return }
                resumed = true
                continuation.resume(returning: image?.cgImage)
            }
        }
        
        guard let cgImage,
              let observation = try? featurePrint(for: cgImage),
              let base64 = featurePrintDataBase64(for: observation) else {
            return nil
        }
        return base64
    }

    /// Calcola la distanza di somiglianza tra due feature print serializzate in Base64.
    public func compareFeaturePrints(base64A: String, base64B: String) throws -> Float {
        guard let first = observation(fromBase64: base64A),
              let second = observation(fromBase64: base64B) else {
            throw CSNativeError.systemError("Impossibile decodificare le feature print Vision.")
        }
        var distance: Float = 0
        try first.computeDistance(&distance, to: second)
        return distance
    }

    /// Calcola la distanza di somiglianza tra due impronte visive Vision.
    public func visualDistance(
        between first: VNFeaturePrintObservation,
        and second: VNFeaturePrintObservation
    ) throws -> Float {
        var distance: Float = 0
        try first.computeDistance(&distance, to: second)
        return distance
    }

    /// Stima locale della nitidezza tramite varianza del filtro laplaciano 3×3 su bitmap
    /// in scala di grigi ridimensionata (lato massimo 256 px) usando solo `CoreGraphics`.
    public func estimateBlurScore(for cgImage: CGImage) -> Double? {
        guard cgImage.width >= 3, cgImage.height >= 3 else { return nil }

        let maxSide = 256
        let srcW = cgImage.width
        let srcH = cgImage.height
        let scale = min(1.0, Double(maxSide) / Double(max(srcW, srcH)))
        let width = max(3, Int((Double(srcW) * scale).rounded()))
        let height = max(3, Int((Double(srcH) * scale).rounded()))

        let colorSpace = CGColorSpaceCreateDeviceGray()
        var pixels = [UInt8](repeating: 0, count: width * height)

        let drawn = pixels.withUnsafeMutableBytes { rawBuffer -> Bool in
            guard let baseAddress = rawBuffer.baseAddress,
                  let ctx = CGContext(
                    data: baseAddress,
                    width: width,
                    height: height,
                    bitsPerComponent: 8,
                    bytesPerRow: width,
                    space: colorSpace,
                    bitmapInfo: CGImageAlphaInfo.none.rawValue
                  ) else {
                return false
            }
            ctx.interpolationQuality = .medium
            ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard drawn else { return nil }

        var count = 0.0
        var mean = 0.0
        var m2 = 0.0

        for y in 1..<(height - 1) {
            let row = y * width
            let rowUp = (y - 1) * width
            let rowDown = (y + 1) * width
            for x in 1..<(width - 1) {
                let center = Double(pixels[row + x])
                let lap = Double(pixels[rowUp + x])
                    + Double(pixels[rowDown + x])
                    + Double(pixels[row + x - 1])
                    + Double(pixels[row + x + 1])
                    - 4.0 * center

                count += 1.0
                let delta = lap - mean
                mean += delta / count
                let delta2 = lap - mean
                m2 += delta * delta2
            }
        }

        guard count > 1.0 else { return nil }
        return m2 / (count - 1.0)
    }

    public func computeSha256Batch(localIdentifiers: [String]) async -> [CSAssetSha256Result] {
        let uniqueIds = Array(Set(localIdentifiers.filter { !$0.isEmpty }))
        guard !uniqueIds.isEmpty else { return [] }

        let fetchResult = PHAsset.fetchAssets(withLocalIdentifiers: uniqueIds, options: nil)
        var results: [CSAssetSha256Result] = []

        var assets: [PHAsset] = []
        fetchResult.enumerateObjects { asset, _, _ in
            if asset.mediaType == .image {
                assets.append(asset)
            }
        }

        for asset in assets {
            let hash = await computeSha256(for: asset)
            results.append(CSAssetSha256Result(localIdentifier: asset.localIdentifier, sha256Hash: hash))
        }
        return results
    }

    public func computeFeaturePrintBatch(localIdentifiers: [String]) async -> [CSAssetFeaturePrintResult] {
        let uniqueIds = Array(Set(localIdentifiers.filter { !$0.isEmpty }))
        guard !uniqueIds.isEmpty else { return [] }

        let fetchResult = PHAsset.fetchAssets(withLocalIdentifiers: uniqueIds, options: nil)
        var results: [CSAssetFeaturePrintResult] = []

        var assets: [PHAsset] = []
        fetchResult.enumerateObjects { asset, _, _ in
            if asset.mediaType == .image {
                assets.append(asset)
            }
        }

        for asset in assets {
            let fpBase64 = await computeFeaturePrintBase64(for: asset)
            results.append(CSAssetFeaturePrintResult(localIdentifier: asset.localIdentifier, visionFeaturePrintBase64: fpBase64))
        }
        return results
    }

    public func analyzeFullDetails(localIdentifiers: [String]) async -> [CSAssetAnalysisDetail] {
        let uniqueIds = Array(Set(localIdentifiers.filter { !$0.isEmpty }))
        guard !uniqueIds.isEmpty else { return [] }

        let fetchResult = PHAsset.fetchAssets(withLocalIdentifiers: uniqueIds, options: nil)
        var details: [CSAssetAnalysisDetail] = []

        var assets: [PHAsset] = []
        fetchResult.enumerateObjects { asset, _, _ in
            if asset.mediaType == .image {
                assets.append(asset)
            }
        }

        let opts = PHImageRequestOptions()
        opts.deliveryMode = .highQualityFormat
        opts.resizeMode = .fast
        opts.isNetworkAccessAllowed = false

        for asset in assets {
            let hash = await computeSha256(for: asset)
            let fp = await computeFeaturePrintBase64(for: asset)
            
            let cgImage: CGImage? = await withCheckedContinuation { continuation in
                var resumed = false
                imageManager.requestImage(
                    for: asset,
                    targetSize: CGSize(width: 512, height: 512),
                    contentMode: .aspectFit,
                    options: opts
                ) { image, info in
                    guard !resumed else { return }
                    let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) ?? false
                    let isCancelled = (info?[PHImageCancelledKey] as? Bool) ?? false
                    let hasError = info?[PHImageErrorKey] != nil
                    if isDegraded && !isCancelled && !hasError { return }
                    resumed = true
                    continuation.resume(returning: image?.cgImage)
                }
            }

            let variance = cgImage.flatMap { estimateBlurScore(for: $0) }
            let blurState: String = variance != nil ? "evaluated" : "unavailable"

            details.append(CSAssetAnalysisDetail(
                localIdentifier: asset.localIdentifier,
                sha256Hash: hash,
                visionFeaturePrintBase64: fp,
                blurVariance: variance,
                blurState: blurState
            ))
        }

        return details
    }

    /// Calcola il punteggio di nitidezza locale per gli asset richiesti senza accesso di rete.
    public func analyzePhotoQuality(localIdentifiers: [String]) async -> [CSPhotoQualityScore] {
        let uniqueIds = Array(Set(localIdentifiers.filter { !$0.isEmpty }))
        guard !uniqueIds.isEmpty else { return [] }

        let fetchResult = PHAsset.fetchAssets(withLocalIdentifiers: uniqueIds, options: nil)
        var scores: [CSPhotoQualityScore] = []
        scores.reserveCapacity(fetchResult.count)

        let opts = PHImageRequestOptions()
        opts.deliveryMode = .highQualityFormat
        opts.resizeMode = .fast
        opts.isNetworkAccessAllowed = false

        var assets: [PHAsset] = []
        fetchResult.enumerateObjects { asset, _, _ in
            if asset.mediaType == .image {
                assets.append(asset)
            }
        }

        for asset in assets {
            let cgImage: CGImage? = await withCheckedContinuation { continuation in
                var resumed = false
                imageManager.requestImage(
                    for: asset,
                    targetSize: CGSize(width: 512, height: 512),
                    contentMode: .aspectFit,
                    options: opts
                ) { image, info in
                    guard !resumed else { return }
                    let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) ?? false
                    let isCancelled = (info?[PHImageCancelledKey] as? Bool) ?? false
                    let hasError = info?[PHImageErrorKey] != nil
                    if isDegraded && !isCancelled && !hasError { return }
                    resumed = true
                    continuation.resume(returning: image?.cgImage)
                }
            }
            let variance = cgImage.flatMap { estimateBlurScore(for: $0) }
            scores.append(CSPhotoQualityScore(localIdentifier: asset.localIdentifier, blurVariance: variance))
        }

        return scores
    }
}
