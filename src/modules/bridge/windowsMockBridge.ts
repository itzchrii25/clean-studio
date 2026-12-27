import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type NativeMediaAsset,
  type NativeVideoAsset,
  type PhotoPermissionStatus,
  type RuntimeMode,
} from '../contracts';

/**
 * Mock Bridge esplicitamente attivabile su Windows (mai attivo di default in produzione).
 * Permette di testare tutti gli scenari operativi (permessi autorizzati, limitati, negati,
 * libreria vuota, errori, caricamento, eliminazione con conferma esplicita e aggiornamento).
 */
export type WindowsMockScenario =
  | 'authorized_populated'
  | 'limited_populated'
  | 'denied'
  | 'restricted'
  | 'empty_library'
  | 'error_timeout';

export interface WindowsMockOptions {
  scenario?: WindowsMockScenario;
  latencyMs?: number;
}

const MOCK_PHOTOS: NativeMediaAsset[] = [
  {
    localIdentifier: 'mock_ph_1',
    mediaType: 'image',
    filename: 'IMG_2026_001.PNG',
    byteSize: 3_100_000,
    pixelWidth: 1179,
    pixelHeight: 2556,
    creationDateIso: '2026-10-10T10:00:00Z',
    isScreenshot: true,
    isBurst: false,
    isFavorite: false,
  },
  {
    localIdentifier: 'mock_ph_2',
    mediaType: 'image',
    filename: 'IMG_2026_002.HEIC',
    byteSize: 4_500_000,
    pixelWidth: 4032,
    pixelHeight: 3024,
    creationDateIso: '2026-12-20T10:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: true,
    sha256Hash: 'mock_hash_dup_abc',
  },
  {
    localIdentifier: 'mock_ph_3',
    mediaType: 'image',
    filename: 'IMG_2026_002_dup.HEIC',
    byteSize: 4_500_000,
    pixelWidth: 4032,
    pixelHeight: 3024,
    creationDateIso: '2026-12-20T10:00:05Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    sha256Hash: 'mock_hash_dup_abc',
  },
  {
    localIdentifier: 'mock_ph_4',
    mediaType: 'image',
    filename: 'IMG_blur.JPG',
    byteSize: 2_800_000,
    pixelWidth: 3000,
    pixelHeight: 2250,
    creationDateIso: '2026-12-22T10:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    blurVariance: 14.2, // Sotto soglia -> sfocata
  },
];

const MOCK_VIDEOS: NativeVideoAsset[] = [
  {
    localIdentifier: 'mock_vid_1',
    mediaType: 'video',
    filename: 'VID_4K_01.MOV',
    byteSize: 620 * 1024 * 1024,
    pixelWidth: 3840,
    pixelHeight: 2160,
    creationDateIso: '2026-12-18T12:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    durationSeconds: 48,
    frameRate: 60,
    is4K: true,
    codecName: 'hvc1',
  },
];

export function createWindowsMockBridge(options: WindowsMockOptions = {}): CleanStudioBridgeClient {
  const scenario = options.scenario ?? 'authorized_populated';
  const latencyMs = options.latencyMs ?? 80;

  let currentPhotos = [...MOCK_PHOTOS];
  let currentVideos = [...MOCK_VIDEOS];

  const getStatus = (): PhotoPermissionStatus => {
    switch (scenario) {
      case 'denied':
        return 'denied';
      case 'restricted':
        return 'restricted';
      case 'limited_populated':
        return 'limited';
      case 'empty_library':
      case 'authorized_populated':
      case 'error_timeout':
        return 'authorized';
    }
  };

  const delay = () => new Promise((resolve) => setTimeout(resolve, latencyMs));

  return {
    get mode(): RuntimeMode {
      return 'native_ios';
    },

    isAvailable(): boolean {
      return true;
    },

    async call(method, params) {
      await delay();

      if (scenario === 'error_timeout') {
        throw new NativeBridgeError('SYSTEM_ERROR', 'Simulated Windows mock timeout or hardware error.');
      }

      switch (method) {
        case 'getAuthorizationStatus':
        case 'requestPhotoAccess':
          return { status: getStatus() };

        case 'openSystemSettings':
          return { opened: true };

        case 'fetchPhotoAssets': {
          const status = getStatus();
          if (status === 'denied') throw new NativeBridgeError('PERMISSION_DENIED', 'Permesso foto negato nel mock.');
          if (status === 'restricted') throw new NativeBridgeError('PERMISSION_RESTRICTED', 'Accesso foto limitato da restrizioni.');
          if (scenario === 'empty_library') {
            return { assets: [], totalAvailable: 0 };
          }
          return { assets: currentPhotos, totalAvailable: currentPhotos.length };
        }

        case 'fetchVideoAssets': {
          const status = getStatus();
          if (status === 'denied') throw new NativeBridgeError('PERMISSION_DENIED', 'Permesso video negato nel mock.');
          if (scenario === 'empty_library') {
            return { videos: [], totalAvailable: 0 };
          }
          return { videos: currentVideos, totalAvailable: currentVideos.length };
        }

        case 'deleteAssets': {
          const p = params as { localIdentifiers: string[] };
          const idsToDelete = new Set(p.localIdentifiers);
          let freed: number = 0;

          currentPhotos = currentPhotos.filter((ph) => {
            if (idsToDelete.has(ph.localIdentifier)) {
              freed += ph.byteSize;
              return false;
            }
            return true;
          });

          currentVideos = currentVideos.filter((v) => {
            if (idsToDelete.has(v.localIdentifier)) {
              freed += v.byteSize;
              return false;
            }
            return true;
          });

          return {
            deletedIdentifiers: Array.from(idsToDelete),
            freedBytes: freed,
            cancelledByUser: false,
          };
        }

        case 'analyzePhotoQuality': {
          const p = params as { localIdentifiers: string[] };
          const scores = p.localIdentifiers.map((id) => {
            const found = currentPhotos.find((ph) => ph.localIdentifier === id);
            return {
              localIdentifier: id,
              blurVariance: found?.blurVariance ?? null,
            };
          });
          return { scores };
        }

        default:
          throw new NativeBridgeError('SYSTEM_ERROR', `Metodo mock non supportato: ${String(method)}`);
      }
    },
  };
}
