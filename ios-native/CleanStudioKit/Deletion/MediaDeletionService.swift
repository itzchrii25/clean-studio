import Foundation
import Photos

/// Gestione eliminazioni sicura tramite PhotoKit.
/// Su iOS, `PHAssetChangeRequest.deleteAssets` richiede sempre la conferma
/// esplicita del foglio di sistema e sposta i media in "Eliminati di recente".
/// NOTA DI VERIFICA: richiede compilazione e test in Xcode / su iPhone reale.
public final class MediaDeletionService: Sendable {
    public init() {}

    public func deleteAssets(localIdentifiers: [String]) async throws -> CSDeletionResult {
        let uniqueIds = Array(Set(localIdentifiers.filter { !$0.isEmpty }))
        guard !uniqueIds.isEmpty else {
            throw CSNativeError.emptySelection
        }

        let fetchResult = PHAsset.fetchAssets(withLocalIdentifiers: uniqueIds, options: nil)
        guard fetchResult.count > 0 else {
            throw CSNativeError.assetNotFound
        }

        var foundIds: [String] = []
        var primaryResources: [PHAssetResource] = []
        fetchResult.enumerateObjects { asset, _, _ in
            foundIds.append(asset.localIdentifier)
            if let resource = PHAssetResource.assetResources(for: asset).first {
                primaryResources.append(resource)
            }
        }

        var estimatedBytes: Int64 = 0
        for resource in primaryResources {
            estimatedBytes += await PhotoLibraryService.measureLocalResourceSize(for: resource)
        }

        do {
            try await PHPhotoLibrary.shared().performChanges {
                PHAssetChangeRequest.deleteAssets(fetchResult)
            }
            return CSDeletionResult(
                deletedIdentifiers: foundIds,
                freedBytes: estimatedBytes,
                cancelledByUser: false
            )
        } catch let error as PHPhotosError where error.code == .userCancelled {
            return CSDeletionResult(
                deletedIdentifiers: [],
                freedBytes: 0,
                cancelledByUser: true
            )
        } catch {
            throw CSNativeError.systemError(error.localizedDescription)
        }
    }
}
