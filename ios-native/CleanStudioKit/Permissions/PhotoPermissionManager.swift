import Foundation
import Photos
import UIKit

/// Gestisce in modo trasparente l'autorizzazione PhotoKit (iOS 14+).
/// Supporta sia l'accesso completo (`.authorized`) sia quello limitato (`.limited`).
public final class PhotoPermissionManager: @unchecked Sendable {
    public init() {}

    public func currentStatus() -> CSPhotoPermissionStatus {
        Self.mapStatus(PHPhotoLibrary.authorizationStatus(for: .readWrite))
    }

    public func requestReadWriteAccess() async -> CSPhotoPermissionStatus {
        let status = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
        return Self.mapStatus(status)
    }

    @MainActor
    public func openSystemSettings() -> Bool {
        guard let url = URL(string: UIApplication.openSettingsURLString),
              UIApplication.shared.canOpenURL(url) else {
            return false
        }
        UIApplication.shared.open(url)
        return true
    }

    @MainActor
    public func presentLimitedLibraryPicker(from presenter: UIViewController) {
        if let url = URL(string: UIApplication.openSettingsURLString) {
    UIApplication.shared.open(url)
}
    }

    public static func mapStatus(_ status: PHAuthorizationStatus) -> CSPhotoPermissionStatus {
        switch status {
        case .notDetermined: return .notDetermined
        case .authorized: return .authorized
        case .limited: return .limited
        case .denied: return .denied
        case .restricted: return .restricted
        @unknown default: return .unavailable
        }
    }
}
