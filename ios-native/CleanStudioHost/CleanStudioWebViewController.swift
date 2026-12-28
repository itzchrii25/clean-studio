import UIKit
import WebKit

/// NOTA DI VERIFICA: Su Windows questi file sono verificati solo staticamente.
/// La compilazione definitiva e l'esecuzione richiedono macOS / Xcode e un iPhone reale.
public final class CleanStudioWebViewController: UIViewController, WKNavigationDelegate {
    private var webView: WKWebView!
    private var bridgePlugin: CleanStudioBridgePlugin?
    private let errorBanner = UILabel()

    public override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 8/255.0, green: 10/255.0, blue: 14/255.0, alpha: 1.0) // #080A0E
        setupWebView()
        loadWebContent()
    }

    private func setupWebView() {
        let config = WKWebViewConfiguration()

        let preferences = WKPreferences()
        preferences.javaScriptCanOpenWindowsAutomatically = false
        config.preferences = preferences

        let pagePrefs = WKWebpagePreferences()
        pagePrefs.allowsContentJavaScript = true
        config.defaultWebpagePreferences = pagePrefs

        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.backgroundColor = UIColor(red: 8/255.0, green: 10/255.0, blue: 14/255.0, alpha: 1.0)
        webView.scrollView.backgroundColor = UIColor(red: 8/255.0, green: 10/255.0, blue: 14/255.0, alpha: 1.0)
        webView.scrollView.contentInsetAdjustmentBehavior = .always
        webView.scrollView.bounces = true
        webView.navigationDelegate = self

        // Registrazione del bridge nativo PhotoKit / Vision / AVFoundation
        let bridge = CleanStudioBridgePlugin(webView: webView)
        self.bridgePlugin = bridge
        config.userContentController.add(bridge, name: CleanStudioBridgePlugin.handlerName)

        view.addSubview(webView)

        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            webView.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        errorBanner.translatesAutoresizingMaskIntoConstraints = false
        errorBanner.textColor = .white
        errorBanner.textAlignment = .center
        errorBanner.numberOfLines = 0
        errorBanner.font = UIFont.systemFont(ofSize: 14, weight: .medium)
        errorBanner.backgroundColor = UIColor(red: 21/255.0, green: 26/255.0, blue: 33/255.0, alpha: 0.95)
        errorBanner.isHidden = true
        view.addSubview(errorBanner)

        NSLayoutConstraint.activate([
            errorBanner.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            errorBanner.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            errorBanner.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 32),
            errorBanner.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -32)
        ])
    }

    private func loadWebContent() {
        if let indexPath = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "dist") {
            let folderUrl = indexPath.deletingLastPathComponent()
            webView.loadFileURL(indexPath, allowingReadAccessTo: folderUrl)
        } else if let fallbackPath = Bundle.main.path(forResource: "index", ofType: "html") {
            let fileUrl = URL(fileURLWithPath: fallbackPath)
            webView.loadFileURL(fileUrl, allowingReadAccessTo: fileUrl.deletingLastPathComponent())
        } else {
            showBundleError("Bundle web non trovato (dist/index.html). Esegui 'npm run build' e aggiungi la cartella dist al target Xcode.")
        }
    }

    private func showBundleError(_ message: String) {
        errorBanner.text = message
        errorBanner.isHidden = false
    }

    public func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let js = """
        (function() {
          if (window.__cleanStudioErrorHooked) return;
          window.__cleanStudioErrorHooked = true;
          function report(msg) {
            var el = document.getElementById('root');
            if (el && el.childNodes.length === 0) {
              el.innerHTML = '<pre style="color:#fff;background:#151a21;padding:16px;white-space:pre-wrap;font-size:12px;">' + msg + '</pre>';
            }
          }
          window.addEventListener('error', function(e) {
            report('JS Error: ' + (e.message || e.type) + ' @ ' + (e.filename || '') + ':' + (e.lineno || ''));
          });
          window.addEventListener('unhandledrejection', function(e) {
            report('Promise Error: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)));
          });
        })();
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    public func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        showBundleError("Il processo WebContent è stato terminato da iOS.")
    }

    public func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        showBundleError("Errore di caricamento: \(error.localizedDescription)")
    }

    public func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showBundleError("Errore di caricamento preliminare: \(error.localizedDescription)")
    }
}
