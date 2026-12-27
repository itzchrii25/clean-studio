import UIKit

/// NOTA DI VERIFICA: Su Windows questi file sono verificati solo staticamente.
/// La compilazione definitiva e l'esecuzione richiedono macOS / Xcode e un iPhone reale.
public class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    public var window: UIWindow?

    public func scene(
        _ scene: UIScene,
        willConnectTo session: UISceneSession,
        options connectionOptions: UIScene.ConnectionOptions
    ) {
        guard let windowScene = (scene as? UIWindowScene) else { return }

        let window = UIWindow(windowScene: windowScene)
        let rootVC = CleanStudioWebViewController()
        window.rootViewController = rootVC
        window.makeKeyAndVisible()
        self.window = window
    }
}
