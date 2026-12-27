import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type NativeBridgeMethod,
  type NativeBridgeRequestMap,
  type RuntimeMode,
} from '../contracts';

interface WebKitMessageHandlerLike {
  postMessage: (message: unknown) => void;
}

interface CleanStudioWindow extends Window {
  webkit?: {
    messageHandlers?: {
      cleanStudioPhotoKit?: WebKitMessageHandlerLike;
    };
  };
  __CLEAN_STUDIO_NATIVE_CALLBACK__?: (
    requestId: string,
    payload: { ok: boolean; data?: unknown; error?: { code?: string; message?: string } }
  ) => void;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

const REQUEST_TIMEOUT_MS = 20_000;

/**
 * Registro condiviso per finestra: permette a più istanze di `createCleanStudioNativeBridge`
 * sulla stessa pagina di condividere un unico dispatcher `window.__CLEAN_STUDIO_NATIVE_CALLBACK__`
 * senza sovrascriversi né perdere callback.
 */
const windowDispatchers = new WeakMap<object, Map<string, PendingRequest>>();

function getOrCreateDispatcher(win: CleanStudioWindow): Map<string, PendingRequest> {
  let registry = windowDispatchers.get(win);
  if (!registry) {
    registry = new Map<string, PendingRequest>();
    windowDispatchers.set(win, registry);
  }

  // Reinstalla il callback se non è presente (es. dopo reset di window in test).
  if (typeof win.__CLEAN_STUDIO_NATIVE_CALLBACK__ !== 'function') {
    win.__CLEAN_STUDIO_NATIVE_CALLBACK__ = (requestId, payload) => {
      const activeRegistry = windowDispatchers.get(win);
      const entry = activeRegistry?.get(requestId);
      if (!activeRegistry || !entry) return;
      activeRegistry.delete(requestId);
      clearTimeout(entry.timer);
      if (payload.ok) {
        entry.resolve(payload.data);
      } else {
        entry.reject(
          new NativeBridgeError(
            (payload.error?.code as NativeBridgeError['code']) ?? 'SYSTEM_ERROR',
            payload.error?.message ?? 'Errore imprevisto dal modulo nativo iOS.'
          )
        );
      }
    };
  }

  return registry;
}

/**
 * Rileva in modo onesto se l'app è in esecuzione dentro un contenitore nativo iOS
 * che espone `window.webkit.messageHandlers.cleanStudioPhotoKit`.
 *
 * In un browser web standard restituisce sempre `'demo'`.
 */
export function detectRuntimeMode(win?: CleanStudioWindow | null): RuntimeMode {
  const target = win ?? (typeof window !== 'undefined' ? (window as CleanStudioWindow) : null);
  const handler = target?.webkit?.messageHandlers?.cleanStudioPhotoKit;
  return typeof handler?.postMessage === 'function' ? 'native_ios' : 'demo';
}

/**
 * Client tipizzato per comunicare con `CleanStudioBridgePlugin.swift` tramite WKWebView.
 * Non inventa mai dati finti quando il bridge nativo non è presente.
 */
let globalSequence = 0;

export function createCleanStudioNativeBridge(
  customWindow?: CleanStudioWindow | null
): CleanStudioBridgeClient {
  const getWindow = (): CleanStudioWindow | null =>
    customWindow ?? (typeof window !== 'undefined' ? (window as CleanStudioWindow) : null);

  return {
    get mode(): RuntimeMode {
      return detectRuntimeMode(getWindow());
    },

    isAvailable(): boolean {
      return detectRuntimeMode(getWindow()) === 'native_ios';
    },

    call<M extends NativeBridgeMethod>(
      method: M,
      params: NativeBridgeRequestMap[M]['params']
    ): Promise<NativeBridgeRequestMap[M]['result']> {
      const win = getWindow();
      const handler = win?.webkit?.messageHandlers?.cleanStudioPhotoKit;

      if (!win || typeof handler?.postMessage !== 'function') {
        return Promise.reject(
          new NativeBridgeError(
            'BRIDGE_UNAVAILABLE',
            'Accesso nativo PhotoKit non disponibile nel browser web. Apri il progetto su iPhone tramite Xcode.'
          )
        );
      }

      const registry = getOrCreateDispatcher(win);
      globalSequence += 1;
      const requestId = `cs_${Date.now()}_${globalSequence}`;

      return new Promise<NativeBridgeRequestMap[M]['result']>((resolve, reject) => {
        const timer = setTimeout(() => {
          registry.delete(requestId);
          reject(
            new NativeBridgeError(
              'SYSTEM_ERROR',
              `Timeout nella risposta nativa per "${method}".`
            )
          );
        }, REQUEST_TIMEOUT_MS);

        registry.set(requestId, {
          resolve: (val) => resolve(val as NativeBridgeRequestMap[M]['result']),
          reject,
          timer,
        });

        try {
          handler.postMessage({ requestId, method, params });
        } catch (err) {
          registry.delete(requestId);
          clearTimeout(timer);
          reject(
            new NativeBridgeError(
              'SYSTEM_ERROR',
              err instanceof Error ? err.message : 'Errore nell’invio al bridge nativo iOS.'
            )
          );
        }
      });
    },
  };
}

export const defaultNativeBridge = createCleanStudioNativeBridge();
