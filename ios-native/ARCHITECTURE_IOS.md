# CLEAN STUDIO — Architettura Tecnica di Transizione a iOS Nativo

> **Nota trasparente:** il progetto attuale in questa workspace è un prototipo web realizzato con **React 19 + TypeScript + Vite 8 + Tailwind CSS v4**. **Non è ancora un'app nativa iOS** e nel browser non può accedere alla libreria fotografica reale di iPhone né a PhotoKit/Vision/AVFoundation.

---

## 1. Audit del codice esistente

- **Framework e linguaggio:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, `lucide-react`.
- **Schermate attive in `src/App.tsx`:**
  1. `OnboardingView.tsx` — 4 schermate iniziali in italiano (persistite in `localStorage`).
  2. `SplashScreen.tsx` — animazione di apertura dopo il primo avvio.
  3. `DashboardView.tsx` — Home (`StorageRing`, `StorageHealthCard`, suggerimenti intelligenti, ultima scansione).
  4. `SmartScanView.tsx` — Scansione intelligente animata in 5 fasi + animazione finale.
  5. `PhotosView.tsx` — Galleria filtrabile (`Tutte`, `Duplicate`, `Simili`, `Screenshot`, `Sfocate`).
  6. `ScanResultsView.tsx` + `ReportCategoryView.tsx` + `PhotoCompareModal.tsx` + `DeleteConfirmSheet.tsx` — Rapporto spazio, confronto foto e foglio di conferma.
  7. `ProfileView.tsx` — Impostazioni, `Riduci animazioni`, intensità glow, `Rivedi introduzione`.
  8. `NavigationBar.tsx`, `NotificationsSheet.tsx`.
- **Componenti legacy non montati (mantenuti intatti):**
  - `StorageAnalysisView.tsx`, `StorageDonutChart.tsx`, `PhotoCategorySheet.tsx`, `SuggestionsSheet.tsx`.
- **Componenti che usano ancora dati dimostrativi:**
  - `src/data/demoData.ts` (`IPHONE_DEMO_DATA`: 256 GB, iPhone 16 Pro, categorie, notifiche, galleria simulata).
  - `src/data/reportItems.ts` (`REPORT_ITEMS`: elementi del report per un totale fisso di 4,8 GB / 420 elementi).
  - `src/services/analysis/engine.ts` e `detectors.ts` (punteggio `isSimulated: true`, motivazioni demo).
  - `src/App.tsx` (`handleScanComplete` e `handleDeleteReportItems` aggiornano solo stato locale/localStorage).
- **Funzioni collegabili alle API native iOS:**
  - **PhotoKit (`Photos`):** autorizzazione (`readWrite` / `limited`), lettura di `PHAsset` foto e video, dimensioni reali (`PHAssetResource`), screenshot (`PHAssetMediaSubtype.photoScreenshot`), miniature locali (`PHCachingImageManager`), eliminazione con conferma nativa di sistema (`PHAssetChangeRequest.deleteAssets` -> *Eliminati di recente*).
  - **Vision (`Vision`):** impronte visive `VNGenerateImageFeaturePrintRequest` per raggruppare foto simili e raffiche interamente on-device.
  - **CryptoKit (`CryptoKit`):** hash SHA-256 locale per individuare duplicati esatti.
  - **AVFoundation (`AVFoundation`):** durata, risoluzione 4K, frame rate e codec dei video reali.
  - **Accelerate / CoreImage (`vImage` / `CoreImage`):** stima nitidezza (varianza del laplaciano) per immagini sfocate.
  - **FileManager:** **solo** per file contenuti nella sandbox privata dell'app o selezionati esplicitamente dall'utente tramite Document Picker. iOS vieta l'accesso ai dati privati e alle cache di altre app.

---

## 2. Strategia consigliata: Ibrida (WKWebView/Capacitor) vs SwiftUI puro

| Opzione | Vantaggi | Svantaggi |
| --- | --- | --- |
| **A. Ibrida (Web UI esistente + `CleanStudioKit` Swift)** | **Riutilizza al 100%** tutta la grafica, l'onboarding, le transizioni e le schermate già realizzate senza riscrivere nulla. | Richiede bridge JS ↔ Swift (già preparato) e miniature passate con attenzione alla memoria. |
| **B. SwiftUI nativo puro** | Prestazioni massime con librerie > 30.000 foto, scroll 120 Hz ProMotion, zero overhead WebView. | Richiede la riscrittura completa di tutte le schermate e animazioni in SwiftUI. |

**Scelta pragmatica per iniziare subito:** usare l'approccio **A (Ibrido)** con il bridge già creato per validare subito PhotoKit, permessi ed eliminazioni reali su iPhone, mantenendo l'intera logica nativa isolata dentro `ios-native/CleanStudioKit/` così da poter passare in futuro a SwiftUI puro **senza riscrivere una sola riga** dei servizi PhotoKit/Vision/AVFoundation.

---

## 3. Organizzazione in 7 moduli indipendenti

| Modulo | Lato TypeScript (`src/modules/`) | Lato Swift nativo (`ios-native/CleanStudioKit/`) |
| --- | --- | --- |
| 1. Interfaccia | `src/components/*` (invariata) | Container `WKWebView` (o future view SwiftUI) |
| 2. Autorizzazioni | `permissions/permissionService.ts` | `Permissions/PhotoPermissionManager.swift` |
| 3. Accesso foto | `photos/photoAccessService.ts` | `Photos/PhotoLibraryService.swift` |
| 4. Motore di analisi | `analysis/analysisService.ts` | `Analysis/ImageAnalysisEngine.swift` |
| 5. Gestione video | `videos/videoService.ts` | `Videos/VideoAssetService.swift` |
| 6. Eliminazioni | `deletion/deletionService.ts` | `Deletion/MediaDeletionService.swift` |
| 7. Statistiche/Risultati | `stats/statsService.ts` | `Stats/StorageStatsService.swift` |

Separazione **Modalità Demo / Modalità Reale**:
- `detectRuntimeMode()` restituisce `'demo'` su qualsiasi browser web e `'native_ios'` **solo** quando è registrato l'handler nativo `window.webkit.messageHandlers.cleanStudioPhotoKit`.
- Quando è in modalità `'demo'`, nessuna chiamata ai moduli reali restituisce dati finti: lancia esplicitamente `BRIDGE_UNAVAILABLE`.

---

## 4. Stato file creati ora vs file da modificare nel passo successivo

### Già creati (nessuna modifica grafica):
- `src/modules/contracts.ts`
- `src/modules/bridge/nativeBridge.ts`
- `src/modules/permissions/permissionService.ts`
- `src/modules/photos/photoAccessService.ts`
- `src/modules/videos/videoService.ts`
- `src/modules/analysis/analysisService.ts`
- `src/modules/deletion/deletionService.ts`
- `src/modules/stats/statsService.ts`
- `src/modules/index.ts`
- `src/modules/nativeModules.test.ts`
- `ios-native/Info.plist.snippet.xml`
- `ios-native/CleanStudioKit/Models/MediaModels.swift`
- `ios-native/CleanStudioKit/Permissions/PhotoPermissionManager.swift`
- `ios-native/CleanStudioKit/Photos/PhotoLibraryService.swift`
- `ios-native/CleanStudioKit/Videos/VideoAssetService.swift`
- `ios-native/CleanStudioKit/Analysis/ImageAnalysisEngine.swift`
- `ios-native/CleanStudioKit/Deletion/MediaDeletionService.swift`
- `ios-native/CleanStudioKit/Stats/StorageStatsService.swift`
- `ios-native/CleanStudioKit/Bridge/CleanStudioBridgePlugin.swift`

### File esistenti da collegare nel prossimo step (quando aprirai il target Xcode):
1. `src/App.tsx` — aggiungere uno stato esplicito `runtimeMode` (`detectRuntimeMode()`), così `demo` continua a usare `IPHONE_DEMO_DATA`/`REPORT_ITEMS` e `native_ios` legge realmente PhotoKit.
2. `src/components/SmartScanView.tsx` — su `native_ios`, chiamare `requestPhotoLibraryPermission` → `fetchDevicePhotos` → `fetchDeviceVideos` → `analyzeRealMetadata`.
3. `src/components/ScanResultsView.tsx` / `ReportCategoryView.tsx` — su `native_ios`, mostrare gli asset reali e collegare `DeleteConfirmSheet` a `requestConfirmedDeletion`.
4. `src/components/ProfileView.tsx` — mostrare lo stato reale dell'autorizzazione PhotoKit e il tasto per aprire le Impostazioni di iPhone.

---

## 5. Come eseguire il progetto su un iPhone reale

1. **Prerequisiti:** Mac con **Xcode 16+**, **Node.js 20+**, cavo USB-C/Lightning e iPhone con iOS 16+.
2. **Build della UI web:**
   ```bash
   npm install
   npm run build
   ```
   Il bundle pronto per iOS si trova in `dist/`.
3. **Creazione progetto iOS in Xcode:**
   - Apri Xcode → *New Project* → *iOS* → *App* (`Clean Studio`, Swift, UIKit/SwiftUI, **solo iPhone**, orientamento verticale).
   - Copia la cartella `ios-native/CleanStudioKit/` nel target Xcode.
   - Inserisci le chiavi di `ios-native/Info.plist.snippet.xml` nel file `Info.plist` del progetto (obbligatoria `NSPhotoLibraryUsageDescription`).
   - Copia il contenuto di `dist/` nel bundle Xcode (oppure usa Capacitor con `npx cap init` / `npx cap add ios`).
   - Nella `WKWebView` principale registra il bridge:
     ```swift
     let bridge = CleanStudioBridgePlugin(webView: webView)
     webView.configuration.userContentController.add(bridge, name: CleanStudioBridgePlugin.handlerName)
     ```
4. **Avvio sul dispositivo fisico:**
   - Collega l'iPhone via cavo e attiva *Modalità sviluppatore* in *Impostazioni → Privacy e sicurezza*.
   - In Xcode → *Signing & Capabilities* seleziona il tuo Apple ID (Personal Team gratuito o Developer Account) e un `Bundle Identifier` univoco.
   - Seleziona il tuo iPhone in alto e premi **Run (⌘R)**.
   - Al primo tentativo di scansione comparirà il dialog ufficiale iOS per autorizzare l'accesso alle foto (completo o limitato).
   - **Nota privacy:** tutte le foto, miniature, hash e impronte Vision restano **esclusivamente nella memoria del dispositivo**; non esiste alcun upload verso server esterni.

---

## 6. Host Nativo WKWebView (`CleanStudioHost/`)

Per evitare framework di terze parti (come Capacitor) e mantenere il pieno controllo nativo, CLEAN STUDIO adotta un host WKWebView personalizzato in `ios-native/CleanStudioHost/`:

- **`CleanStudioWebViewController.swift`**:
  - Inizializza una `WKWebView` ottimizzata per iPhone in orientamento verticale con sfondo scuro coerente (`#080A0E`).
  - Rispetta le Safe Areas di iPhone e gestisce il caricamento del bundle web (`dist/index.html`) con gestione robusta degli errori in caso di bundle mancante.
  - Registra automaticamente il bridge `CleanStudioBridgePlugin` sul `WKUserContentController` con il nome esatto `"cleanStudioPhotoKit"`.
- **`AppDelegate.swift`** & **`SceneDelegate.swift`**:
  - Ciclo di vita UIKit minimale che imposta `CleanStudioWebViewController` come `rootViewController` della finestra principale.

### Passaggi per l'apertura e test in Xcode su Mac:
1. Clona o copia il repository sul Mac.
2. Esegui la build della web app:
   ```bash
   npm install
   npm run build
   ```
3. Apri Xcode e crea un nuovo progetto iOS (*App*, Swift, UIKit, Target: iPhone, Portrait).
4. Trascina nel progetto Xcode:
   - La cartella `ios-native/CleanStudioKit/` (core moduli PhotoKit, Vision, AVFoundation, Bridge).
   - La cartella `ios-native/CleanStudioHost/` (`CleanStudioWebViewController`, `AppDelegate`, `SceneDelegate`).
   - La cartella `dist/` come folder reference nel bundle principale dell'app.
5. Configura il file `Info.plist` inserendo le chiavi da `ios-native/Info.plist.snippet.xml` (in particolare `NSPhotoLibraryUsageDescription`).
6. Seleziona il dispositivo fisico iPhone, configura il team di firma in *Signing & Capabilities* e premi **Run (⌘R)**.

> **Nota di verifica:** Tutti i file Swift in `ios-native/CleanStudioKit/` e `ios-native/CleanStudioHost/` sono verificati staticamente su Windows. La compilazione binaria finale, l'esecuzione in Xcode e il test delle API PhotoKit, Vision e AVFoundation richiedono macOS, Xcode e un iPhone reale.
