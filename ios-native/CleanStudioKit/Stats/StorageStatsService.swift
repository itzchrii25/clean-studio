import Foundation

/// Statistiche reali aggregate solo dagli asset effettivamente letti da PhotoKit.
public struct CSStorageSummary: Codable, Sendable {
    public let photoCount: Int
    public let videoCount: Int
    public let screenshotCount: Int
    public let totalScannedBytes: Int64
    public let generatedAtIso: String
}

public enum StorageStatsService {
    public static func summarize(
        photos: [CSMediaAsset],
        videos: [CSVideoAsset]
    ) -> CSStorageSummary {
        let photoBytes = photos.reduce(Int64(0)) { $0 + $1.byteSize }
        let videoBytes = videos.reduce(Int64(0)) { $0 + $1.byteSize }
        let screenshots = photos.filter(\.isScreenshot).count
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]

        return CSStorageSummary(
            photoCount: photos.count,
            videoCount: videos.count,
            screenshotCount: screenshots,
            totalScannedBytes: photoBytes + videoBytes,
            generatedAtIso: formatter.string(from: Date())
        )
    }
}
