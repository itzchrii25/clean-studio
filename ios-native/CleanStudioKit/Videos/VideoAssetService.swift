import AVFoundation
import CoreMedia
import Foundation
import Photos

/// Gestione reale dei video tramite PhotoKit + AVFoundation.
/// Estrae durata, risoluzione (4K/HD), frame rate, codec e dimensione tramite API documentate Apple
/// (`URLResourceKey.fileSizeKey` su `AVURLAsset.url`, con fallback `PHAssetResourceManager`).
/// NOTA DI VERIFICA: richiede compilazione e test in Xcode / su iPhone reale.
public final class VideoAssetService: @unchecked Sendable {
    private let permissionManager: PhotoPermissionManager
    private let imageManager = PHCachingImageManager()

    public init(permissionManager: PhotoPermissionManager = PhotoPermissionManager()) {
        self.permissionManager = permissionManager
    }

    public func fetchVideos(
        limit: Int? = nil,
        minBytes: Int64 = 0
    ) async throws -> (videos: [CSVideoAsset], totalAvailable: Int) {
        let status = permissionManager.currentStatus()
        guard status == .authorized || status == .limited else {
            throw status == .restricted ? CSNativeError.permissionRestricted : CSNativeError.permissionDenied
        }

        let options = PHFetchOptions()
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        let fetchResult = PHAsset.fetchAssets(with: .video, options: options)
        let total = fetchResult.count

        let isoFormatter = ISO8601DateFormatter()
        isoFormatter.formatOptions = [.withInternetDateTime]

        var videos: [CSVideoAsset] = []

        for index in 0..<total {
            let asset = fetchResult.object(at: index)
            let resources = PHAssetResource.assetResources(for: asset)
            let primary = resources.first(where: { $0.type == .video }) ?? resources.first
            let avInfo = await inspectAVMetadata(for: asset)

            let byteSize: Int64
            if let avSize = avInfo.fileSizeBytes, avSize > 0 {
                byteSize = avSize
            } else {
                byteSize = await PhotoLibraryService.measureLocalResourceSize(for: primary)
            }
            if byteSize < minBytes { continue }

            let maxDimension = max(asset.pixelWidth, asset.pixelHeight)

            videos.append(
                CSVideoAsset(
                    localIdentifier: asset.localIdentifier,
                    mediaType: "video",
                    filename: primary?.originalFilename ?? "VID_\(index + 1).MOV",
                    byteSize: byteSize,
                    pixelWidth: asset.pixelWidth,
                    pixelHeight: asset.pixelHeight,
                    creationDateIso: asset.creationDate.map { isoFormatter.string(from: $0) },
                    isScreenshot: false,
                    isBurst: false,
                    isFavorite: asset.isFavorite,
                    thumbnailDataUrl: nil,
                    durationSeconds: asset.duration,
                    frameRate: avInfo.frameRate,
                    is4K: maxDimension >= 3840,
                    codecName: avInfo.codecName
                )
            )
        }

        videos.sort { $0.byteSize > $1.byteSize }
        if let limit {
            videos = Array(videos.prefix(limit))
        }
        return (videos: videos, totalAvailable: total)
    }

    private func inspectAVMetadata(
        for asset: PHAsset
    ) async -> (frameRate: Double?, codecName: String?, fileSizeBytes: Int64?) {
        let opts = PHVideoRequestOptions()
        opts.isNetworkAccessAllowed = false
        opts.deliveryMode = .fastFormat

        let avAsset: AVAsset? = await withCheckedContinuation { continuation in
            var resumed = false
            imageManager.requestAVAsset(forVideo: asset, options: opts) { result, _, _ in
                guard !resumed else { return }
                resumed = true
                continuation.resume(returning: result)
            }
        }

        guard let urlAsset = avAsset as? AVURLAsset else {
            return (nil, nil, nil)
        }

        // API documentata Foundation per la dimensione file locale.
        let fileSize = try? urlAsset.url.resourceValues(forKeys: [.fileSizeKey]).fileSize
        let tracks = (try? await urlAsset.loadTracks(withMediaType: .video)) ?? []
        let track = tracks.first
        let fps = try? await track?.load(.nominalFrameRate)
        let codec = await Self.readCodecFourCC(from: track)
        return (fps.map(Double.init), codec, fileSize.map(Int64.init))
    }

    private static func readCodecFourCC(from track: AVAssetTrack?) async -> String? {
        guard let track,
              let descriptions = try? await track.load(.formatDescriptions),
              let first = descriptions.first else {
            return nil
        }
        let subType = CMFormatDescriptionGetMediaSubType(first)
        let bytes: [UInt8] = [
            UInt8((subType >> 24) & 0xFF),
            UInt8((subType >> 16) & 0xFF),
            UInt8((subType >> 8) & 0xFF),
            UInt8(subType & 0xFF),
        ]
        return String(bytes: bytes, encoding: .ascii)
    }
}
