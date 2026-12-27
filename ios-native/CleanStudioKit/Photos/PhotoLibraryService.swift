import CoreGraphics
import Foundation
import Photos
import UIKit

/// Collegamento reale con la libreria fotografica di iPhone (PhotoKit).
/// Tutte le operazioni avvengono esclusivamente in locale sul dispositivo.
///
/// NOTE: non usa KVC (`value(forKey: "fileSize")`). La dimensione effettiva
/// viene misurata in streaming locale tramite l'API documentata `PHAssetResourceManager`.
/// NOTA DI VERIFICA: richiede compilazione e test in Xcode / su iPhone reale.
public final class PhotoLibraryService: @unchecked Sendable {
    private let permissionManager: PhotoPermissionManager
    private let imageManager = PHCachingImageManager()

    public init(permissionManager: PhotoPermissionManager = PhotoPermissionManager()) {
        self.permissionManager = permissionManager
    }

    public func fetchPhotos(
        limit: Int? = nil,
        includeThumbnails: Bool = true
    ) async throws -> (assets: [CSMediaAsset], totalAvailable: Int) {
        let status = permissionManager.currentStatus()
        if status == .restricted { throw CSNativeError.permissionRestricted }
        guard status == .authorized || status == .limited else {
            throw CSNativeError.permissionDenied
        }

        let options = PHFetchOptions()
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let fetchResult = PHAsset.fetchAssets(with: .image, options: options)
        let total = fetchResult.count
        let maxItems = min(total, limit ?? total)

        let isoFormatter = ISO8601DateFormatter()
        isoFormatter.formatOptions = [.withInternetDateTime]

        var items: [CSMediaAsset] = []
        items.reserveCapacity(maxItems)

        for index in 0..<maxItems {
            let asset = fetchResult.object(at: index)
            let resources = PHAssetResource.assetResources(for: asset)
            let primary = resources.first(where: { $0.type == .photo }) ?? resources.first
            let byteSize = await Self.measureLocalResourceSize(for: primary)
            let filename = primary?.originalFilename ?? "IMG_\(index + 1).HEIC"
            let thumbnail = includeThumbnails ? await requestThumbnailDataUrl(for: asset) : nil

            items.append(
                CSMediaAsset(
                    localIdentifier: asset.localIdentifier,
                    mediaType: "image",
                    filename: filename,
                    byteSize: byteSize,
                    pixelWidth: asset.pixelWidth,
                    pixelHeight: asset.pixelHeight,
                    creationDateIso: asset.creationDate.map { isoFormatter.string(from: $0) },
                    isScreenshot: asset.mediaSubtypes.contains(.photoScreenshot),
                    isBurst: asset.representsBurst,
                    isFavorite: asset.isFavorite,
                    thumbnailDataUrl: thumbnail
                )
            )
        }

        return (assets: items, totalAvailable: total)
    }

    private func requestThumbnailDataUrl(for asset: PHAsset) async -> String? {
        let targetSize = CGSize(width: 240, height: 300)
        let opts = PHImageRequestOptions()
        opts.deliveryMode = .fastFormat
        opts.resizeMode = .fast
        opts.isNetworkAccessAllowed = false // Solo foto locali: nessun download iCloud implicito

        return await withCheckedContinuation { continuation in
            var resumed = false
            imageManager.requestImage(
                for: asset,
                targetSize: targetSize,
                contentMode: .aspectFill,
                options: opts
            ) { image, info in
                guard !resumed else { return }
                let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) ?? false
                let isCancelled = (info?[PHImageCancelledKey] as? Bool) ?? false
                let hasError = info?[PHImageErrorKey] != nil
                if isDegraded && !isCancelled && !hasError {
                    return
                }
                resumed = true
                guard let data = image?.jpegData(compressionQuality: 0.72) else {
                    continuation.resume(returning: nil)
                    return
                }
                continuation.resume(returning: "data:image/jpeg;base64,\(data.base64EncodedString())")
            }
        }
    }

    /// Misura i byte reali di una risorsa locale usando solo API Apple documentate.
    /// Non carica il file intero in RAM: conta semplicemente la lunghezza di ogni chunk.
    /// Restituisce `0` se la risorsa risiede solo su iCloud (`isNetworkAccessAllowed = false`).
    public static func measureLocalResourceSize(for resource: PHAssetResource?) async -> Int64 {
        guard let resource else { return 0 }
        let options = PHAssetResourceRequestOptions()
        options.isNetworkAccessAllowed = false

        final class ByteCounter: @unchecked Sendable {
            private let lock = NSLock()
            private var total: Int64 = 0
            func add(_ count: Int) {
                lock.lock()
                total += Int64(count)
                lock.unlock()
            }
            func value() -> Int64 {
                lock.lock()
                defer { lock.unlock() }
                return total
            }
        }

        let counter = ByteCounter()
        return await withCheckedContinuation { continuation in
            PHAssetResourceManager.default().requestData(
                for: resource,
                options: options,
                dataReceivedHandler: { chunk in
                    counter.add(chunk.count)
                },
                completionHandler: { error in
                    if error != nil {
                        continuation.resume(returning: 0)
                    } else {
                        continuation.resume(returning: counter.value())
                    }
                }
            )
        }
    }
}
