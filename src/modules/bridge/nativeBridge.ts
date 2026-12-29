import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type NativeBridgeMethod,
  type NativeBridgeRequestMap,
  type NativeBridgeResponseMap,
  type RuntimeMode,
} from '../contracts';

interface WKScriptMessageHandlerLike {
  postMessage(message: unknown): void;
}

interface CleanStudioWindow extends Window {
  webkit?: {
    messageHandlers?: {
      CleanStudioStudio?: WKScriptMessageHandlerLike;
    };
  };
  __CLEAN_STUDIO_NATIVE__?: (payload: {
    requestId: string;
    ok?: boolean;
    data?: unknown;
    error?: { code?: string; message?: string };
  }) => void;
  __CLEAN_STUDIO_NATIVE_CALLBACK__?: (payload: {
    requestId: string;
    ok?: boolean;
    data?: unknown;
    error?: { code?: string; message?: string };
  }) => void;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

const REQUEST_TIMEOUT_MS = 30_000;

const NATIVE_METHOD_MAP: Record<string, string> = {
  getAuthorizationStatus: 'getPermissionStatus',
  requestPhotoAccess: 'requestReadWriteAccess',
  fetchPhotoAssets: 'fetchPhotos',
  openSystemSettings: 'openSystemSettings',
};

const windowDispatchers = new WeakMap<object, Map<string, PendingRequest>>();

function getOrCreateDispatcher(win: CleanStudioWindow): Map<string, PendingRequest> {
  let registry = windowDispatchers.get(win);
  if (!registry) {
    registry = new Map<string, PendingRequest>();
    windowDispatchers.set(win, registry);
  }

  const dispatch = (payload: {
    requestId: string;
    ok?: boolean;
    data?: unknown;
    error?: { code?: string; message?: string };
  }) => {
    const activeRegistry = windowDispatchers.get(win);
    if (!activeRegistry) return;
    const entry = activeRegistry.get(payload.requestId);
    if (!entry) return;
    activeRegistry.delete(payload.requestId);
    clearTimeout(entry.timer);

    if (payload.ok) {
      entry.resolve(payload.data);
    } else {
      entry.reject(
        new NativeBridgeError(
          (payload.error?.code as NativeBridgeError['code']) || 'NATIVE_ERROR',
          payload.error?.message || 'Errore imprevisto dal modulo nativo iOS.',
        ),
      );
    }
  };

  if (typeof win.__CLEAN_STUDIO_NATIVE__ !== 'function') {
    win.__CLEAN_STUDIO_NATIVE__ = dispatch;
  }
  if (typeof win.__CLEAN_STUDIO_NATIVE_CALLBACK__ !== 'function') {
    win.__CLEAN_STUDIO_NATIVE_CALLBACK__ = dispatch;
  }

  return registry;
}

export function detectRuntimeMode(win?: CleanStudioWindow | null): RuntimeMode {
  const target =
    win ?? (typeof window !== 'undefined' ? (window as CleanStudioWindow) : null);
  const handler = target?.webkit?.messageHandlers?.CleanStudioStudio;
  return typeof handler?.postMessage === 'function' ? 'native_ios' : 'demo';
}

let globalSequence = 0;

export function createCleanStudioNativeBridge(
  win?: CleanStudioWindow | null,
): CleanStudioBridgeClient {
  const getWindow = (): CleanStudioWindow | null =>
    win ?? (typeof window !== 'undefined' ? (window as CleanStudioWindow) : null);

  return {
    get mode(): RuntimeMode {
      return detectRuntimeMode(getWindow());
    },
    isAvailable(): boolean {
      return detectRuntimeMode(getWindow()) === 'native_ios';
    },
    call<M extends NativeBridgeMethod>(
      method: M,
      params: NativeBridgeRequestMap[M],
    ): Promise<NativeBridgeResponseMap[M]> {
      const targetWin = getWindow();
      const handler = targetWin?.webkit?.messageHandlers?.CleanStudioStudio;

      if (!targetWin || typeof handler?.postMessage !== 'function') {
        return Promise.reject(
          new NativeBridgeError(
            'BRIDGE_UNAVAILABLE',
            'Accesso nativo PhotoKit non disponibile nel browser web. Apri il progetto su iPhone tramite Xcode.',
          ),
        );
      }

      const registry = getOrCreateDispatcher(targetWin);
      globalSequence += 1;
      const requestId = `req_${Date.now()}_${globalSequence}`;
      const nativeMethod = NATIVE_METHOD_MAP[method] ?? method;

      return new Promise<NativeBridgeResponseMap[M]>((resolve, reject) => {
        const timer = setTimeout(() => {
          registry.delete(requestId);
          reject(
            new NativeBridgeError(
              'TIMEOUT_ERROR',
              `Timeout nella risposta nativa per "${method}".`,
            ),
          );
        }, REQUEST_TIMEOUT_MS);

        registry.set(requestId, {
          resolve: (value) => resolve(value as NativeBridgeResponseMap[M]),
          reject,
          timer,
        });

        try {
          handler.postMessage({
            requestId,
            method: nativeMethod,
            params,
          });
        } catch (err) {
          clearTimeout(timer);
          registry.delete(requestId);
          reject(
            new NativeBridgeError(
              'NATIVE_ERROR',
              err instanceof Error ? err.message : 'Errore nell’invio al bridge nativo iOS.',
            ),
          );
        }
      });
    },
  };
}

export const defaultNativeBridge = createCleanStudioNativeBridge();
