import Foundation
import WebKit

/// NOTA DI VERIFICA: Su Windows questi file sono verificati solo staticamente.
/// La compilazione definitiva e l'esecuzione richiedono macOS / Xcode e un iPhone reale.
///
/// Bridge WKWebView per collegare la UI esistente React/TypeScript (strategia ibrida)
/// ai moduli reali Swift/PhotoKit su iPhone.
///
/// - Esegue tutte le operazioni pesanti (PhotoKit, AVFoundation, Vision/CoreGraphics)
///   su `Task.detached` per NON bloccare mai `@MainActor` / interfaccia utente.
/// - Serializza `requestId` e `payload` in un unico oggetto JSON sicuro (incluso escape
///   di `\u2028` e `\u2029`) prima di invocare JavaScript.
@MainActor
public final class CleanStudioBridgePlugin: NSObject, WKScriptMessageHandler {
    public static let handlerName = "cleanStudioPhotoKit"

    private weak var webView: WKWebView?
    private let permissions = PhotoPermissionManager()
    private let photos: PhotoLibraryService
    private let videos: VideoAssetService
    private let deletion = MediaDeletionService()
    private let analysis = ImageAnalysisEngine()

    public init(webView: WKWebView) {
        self.webView = webView
        self.photos = PhotoLibraryService(permissionManager: permissions)
        self.videos = VideoAssetService(permissionManager: permissions)
        super.init()
    }

    public func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == Self.handlerName,
              let body = message.body as? [String: Any],
              let requestId = body["requestId"] as? String,
              let method = body["method"] as? String else {
            return
        }

        // Copia dei soli parametri primitivi/Sendable prima di uscire da @MainActor.
        let limitParam = body["params"].flatMap { ($0 as? [String: Any])?["limit"] as? Int }
        let includeThumbnails = body["params"].flatMap {
            ($0 as? [String: Any])?["includeThumbnails"] as? Bool
        } ?? true
        let minBytesParam = body["params"].flatMap {
            (($0 as? [String: Any])?["minBytes"] as? NSNumber)?.int64Value
        } ?? 0
        let localIdentifiers = body["params"].flatMap {
            ($0 as? [String: Any])?["localIdentifiers"] as? [String]
        } ?? []
        let featurePrint1Param = body["params"].flatMap {
            ($0 as? [String: Any])?["featurePrint1"] as? String
        } ?? ""
        let featurePrint2Param = body["params"].flatMap {
            ($0 as? [String: Any])?["featurePrint2"] as? String
        } ?? ""

        if method == "openSystemSettings" {
            let opened = permissions.openSystemSettings()
            sendSuccess(requestId: requestId, data: ["opened": opened])
            return
        }

        let permissions = self.permissions
        let photos = self.photos
        let videos = self.videos
        let deletion = self.deletion
        let analysis = self.analysis

        Task.detached(priority: .userInitiated) { [weak self] in
            let payload: [String: Any]
            do {
                switch method {
                case "getAuthorizationStatus":
                    payload = ["ok": true, "data": ["status": permissions.currentStatus().rawValue]]

                case "requestPhotoAccess":
                    let status = await permissions.requestReadWriteAccess()
                    payload = ["ok": true, "data": ["status": status.rawValue]]

                case "fetchPhotoAssets":
                    let result = try await photos.fetchPhotos(
                        limit: limitParam,
                        includeThumbnails: includeThumbnails
                    )
                    let encoded = try Self.encodeJSONObject(result.assets)
                    payload = [
                        "ok": true,
                        "data": [
                            "assets": encoded,
                            "totalAvailable": result.totalAvailable,
                        ],
                    ]

                case "fetchVideoAssets":
                    let result = try await videos.fetchVideos(
                        limit: limitParam,
                        minBytes: minBytesParam
                    )
                    let encoded = try Self.encodeJSONObject(result.videos)
                    payload = [
                        "ok": true,
                        "data": [
                            "videos": encoded,
                            "totalAvailable": result.totalAvailable,
                        ],
                    ]

                case "deleteAssets":
                    let result = try await deletion.deleteAssets(localIdentifiers: localIdentifiers)
                    let encoded = try Self.encodeJSONObject(result)
                    payload = ["ok": true, "data": encoded]

                case "analyzePhotoQuality":
                    let status = permissions.currentStatus()
                    if status == .restricted { throw CSNativeError.permissionRestricted }
                    guard status == .authorized || status == .limited else {
                        throw CSNativeError.permissionDenied
                    }
                    let scores = await analysis.analyzePhotoQuality(localIdentifiers: localIdentifiers)
                    let encoded = try Self.encodeJSONObject(scores)
                    payload = ["ok": true, "data": ["scores": encoded]]

                case "computeSha256":
                    let status = permissions.currentStatus()
                    if status == .restricted { throw CSNativeError.permissionRestricted }
                    guard status == .authorized || status == .limited else {
                        throw CSNativeError.permissionDenied
                    }
                    let results = await analysis.computeSha256Batch(localIdentifiers: localIdentifiers)
                    let encoded = try Self.encodeJSONObject(results)
                    payload = ["ok": true, "data": ["results": encoded]]

                case "computeFeaturePrint":
                    let status = permissions.currentStatus()
                    if status == .restricted { throw CSNativeError.permissionRestricted }
                    guard status == .authorized || status == .limited else {
                        throw CSNativeError.permissionDenied
                    }
                    let results = await analysis.computeFeaturePrintBatch(localIdentifiers: localIdentifiers)
                    let encoded = try Self.encodeJSONObject(results)
                    payload = ["ok": true, "data": ["results": encoded]]

                case "compareFeaturePrints":
                    let distance = try analysis.compareFeaturePrints(base64A: featurePrint1Param, base64B: featurePrint2Param)
                    payload = ["ok": true, "data": ["distance": distance]]

                case "analyzeAssetDetails":
                    let status = permissions.currentStatus()
                    if status == .restricted { throw CSNativeError.permissionRestricted }
                    guard status == .authorized || status == .limited else {
                        throw CSNativeError.permissionDenied
                    }
                    let details = await analysis.analyzeFullDetails(localIdentifiers: localIdentifiers)
                    let encoded = try Self.encodeJSONObject(details)
                    payload = ["ok": true, "data": ["details": encoded]]

                default:
                    payload = [
                        "ok": false,
                        "error": ["code": "SYSTEM_ERROR", "message": "Metodo non supportato: \(method)"],
                    ]
                }
            } catch let error as CSNativeError {
                payload = [
                    "ok": false,
                    "error": ["code": error.code, "message": error.localizedDescription],
                ]
            } catch {
                payload = [
                    "ok": false,
                    "error": ["code": "SYSTEM_ERROR", "message": error.localizedDescription],
                ]
            }

            let serializedEnvelope = Self.serializeEnvelope(requestId: requestId, payload: payload)
            await self?.deliverSerializedEnvelope(serializedEnvelope)
        }
    }

    private nonisolated static func encodeJSONObject<T: Encodable>(_ value: T) throws -> Any {
        let data = try JSONEncoder().encode(value)
        return try JSONSerialization.jsonObject(with: data)
    }

    /// Serializza `requestId` e `payload` in un singolo oggetto JSON sicuro per `evaluateJavaScript`.
    private nonisolated static func serializeEnvelope(
        requestId: String,
        payload: [String: Any]
    ) -> String? {
        let envelope: [String: Any] = [
            "requestId": requestId,
            "payload": payload,
        ]
        guard JSONSerialization.isValidJSONObject(envelope),
              let jsonData = try? JSONSerialization.data(withJSONObject: envelope),
              let raw = String(data: jsonData, encoding: .utf8) else {
            return nil
        }
        return raw
            .replacingOccurrences(of: "\u{2028}", with: "\\u2028")
            .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }

    private func sendSuccess(requestId: String, data: Any) {
        let serialized = Self.serializeEnvelope(requestId: requestId, payload: ["ok": true, "data": data])
        deliverSerializedEnvelope(serialized)
    }

    private func deliverSerializedEnvelope(_ jsonEnvelope: String?) {
        guard let webView, let jsonEnvelope else { return }
        let js = "(function(e){if(window.__CLEAN_STUDIO_NATIVE_CALLBACK__){window.__CLEAN_STUDIO_NATIVE_CALLBACK__(e.requestId,e.payload);}})(\(jsonEnvelope));"
        webView.evaluateJavaScript(js)
    }
}
