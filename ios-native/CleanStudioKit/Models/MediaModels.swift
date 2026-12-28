import Foundation

public enum CSPhotoPermissionStatus: String, Codable, Sendable {
    case notDetermined = "not_determined"
    case authorized
    case limited
    case denied
    case restricted
    case unavailable
}

public struct CSMediaAsset: Codable, Sendable, Equatable {
    public let localIdentifier: String
    public let mediaType: String
    public let filename: String
    public let byteSize: Int64
    public let pixelWidth: Int
    public let pixelHeight: Int
    public let creationDateIso: String?
    public let isScreenshot: Bool
    public let isBurst: Bool
    public let isFavorite: Bool
    public let thumbnailDataUrl: String?
    public let sha256Hash: String?
    public let visionFeaturePrintBase64: String?
    public let blurVariance: Double?

    public init(
        localIdentifier: String,
        mediaType: String,
        filename: String,
        byteSize: Int64,
        pixelWidth: Int,
        pixelHeight: Int,
        creationDateIso: String? = nil,
        isScreenshot: Bool,
        isBurst: Bool,
        isFavorite: Bool,
        thumbnailDataUrl: String? = nil,
        sha256Hash: String? = nil,
        visionFeaturePrintBase64: String? = nil,
        blurVariance: Double? = nil
    ) {
        self.localIdentifier = localIdentifier
        self.mediaType = mediaType
        self.filename = filename
        self.byteSize = byteSize
        self.pixelWidth = pixelWidth
        self.pixelHeight = pixelHeight
        self.creationDateIso = creationDateIso
        self.isScreenshot = isScreenshot
        self.isBurst = isBurst
        self.isFavorite = isFavorite
        self.thumbnailDataUrl = thumbnailDataUrl
        self.sha256Hash = sha256Hash
        self.visionFeaturePrintBase64 = visionFeaturePrintBase64
        self.blurVariance = blurVariance
    }
}
public struct CSVideoAsset: Codable, Sendable, Equatable {
    public let localIdentifier: String
    public let mediaType: String
    public let filename: String
    public let byteSize: Int64
    public let pixelWidth: Int
    public let pixelHeight: Int
    public let creationDateIso: String?
    public let isScreenshot: Bool
    public let isBurst: Bool
    public let isFavorite: Bool
    public let thumbnailDataUrl: String?
    public let durationSeconds: Double
    public let frameRate: Double?
    public let is4K: Bool
    public let codecName: String?

    public init(
        localIdentifier: String,
        mediaType: String,
        filename: String,
        byteSize: Int64,
        pixelWidth: Int,
        pixelHeight: Int,
        creationDateIso: String? = nil,
        isScreenshot: Bool,
        isBurst: Bool,
        isFavorite: Bool,
        thumbnailDataUrl: String? = nil,
        durationSeconds: Double,
        frameRate: Double? = nil,
        is4K: Bool,
        codecName: String? = nil
    ) {
        self.localIdentifier = localIdentifier
        self.mediaType = mediaType
        self.filename = filename
        self.byteSize = byteSize
        self.pixelWidth = pixelWidth
        self.pixelHeight = pixelHeight
        self.creationDateIso = creationDateIso
        self.isScreenshot = isScreenshot
        self.isBurst = isBurst
        self.isFavorite = isFavorite
        self.thumbnailDataUrl = thumbnailDataUrl
        self.durationSeconds = durationSeconds
        self.frameRate = frameRate
        self.is4K = is4K
        self.codecName = codecName
    }
}
public struct CSAssetAnalysisDetail: Codable, Sendable {
    public let localIdentifier: String
    public let sha256Hash: String?
    public let visionFeaturePrintBase64: String?
    public let blurVariance: Double?
    public let blurState: String
}

public struct CSAssetSha256Result: Codable, Sendable {
    public let localIdentifier: String
    public let sha256Hash: String?
}

public struct CSAssetFeaturePrintResult: Codable, Sendable {
    public let localIdentifier: String
    public let visionFeaturePrintBase64: String?
}

public struct CSDeletionResult: Codable, Sendable {
    public let deletedIdentifiers: [String]
    public let freedBytes: Int64
    public let cancelledByUser: Bool
}

public enum CSNativeError: LocalizedError, Sendable {
    case permissionDenied
    case permissionRestricted
    case emptySelection
    case assetNotFound
    case systemError(String)

    public var code: String {
        switch self {
        case .permissionDenied: return "PERMISSION_DENIED"
        case .permissionRestricted: return "PERMISSION_RESTRICTED"
        case .emptySelection: return "EMPTY_SELECTION"
        case .assetNotFound: return "ASSET_NOT_FOUND"
        case .systemError: return "SYSTEM_ERROR"
        }
    }

    public var errorDescription: String? {
        switch self {
        case .permissionDenied:
            return "Accesso alla libreria foto negato."
        case .permissionRestricted:
            return "Accesso alla libreria foto soggetto a restrizioni di sistema."
        case .emptySelection:
            return "Nessun elemento selezionato."
        case .assetNotFound:
            return "Uno o più elementi non sono più presenti nella libreria."
        case .systemError(let message):
            return message
        }
    }
}
public struct CSAssetAnalysisDetail: Codable, Sendable {
    public let localIdentifier: String
    public let sha256Hash: String?
    public let visionFeaturePrintBase64: String?
    public let blurVariance: Double?
    public let blurState: String
}

public struct CSAssetSha256Result: Codable, Sendable {
    public let localIdentifier: String
    public let sha256Hash: String?
}

public struct CSAssetFeaturePrintResult: Codable, Sendable {
    public let localIdentifier: String
    public let visionFeaturePrintBase64: String?
}

public struct CSDeletionResult: Codable, Sendable {
    public let deletedIdentifiers: [String]
    public let freedBytes: Int64
    public let cancelledByUser: Bool
}

public enum CSNativeError: LocalizedError, Sendable {
    case permissionDenied
    case permissionRestricted
    case emptySelection
    case assetNotFound
    case systemError(String)

    public var code: String {
        switch self {
        case .permissionDenied: return "PERMISSION_DENIED"
        case .permissionRestricted: return "PERMISSION_RESTRICTED"
        case .emptySelection: return "EMPTY_SELECTION"
        case .assetNotFound: return "ASSET_NOT_FOUND"
        case .systemError: return "SYSTEM_ERROR"
        }
    }

    public var errorDescription: String? {
        switch self {
        case .permissionDenied:
            return "Accesso alla libreria foto negato."
        case .permissionRestricted:
            return "Accesso alla libreria foto soggetto a restrizioni di sistema."
        case .emptySelection:
            return "Nessun elemento selezionato."
        case .assetNotFound:
            return "Uno o più elementi non sono più presenti nella libreria."
        case .systemError(let message):
            return message
        }
    }
}
