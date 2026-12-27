/**
 * Clean Studio — Contratti condivisi tra la UI e i moduli nativi iOS.
 *
 * Separa rigorosamente:
 *  - `demo`: prototipo web con dati simulati (`src/data/demoData.ts` e `src/data/reportItems.ts`).
 *  - `native_ios`: esecuzione reale su iPhone tramite bridge Swift / PhotoKit.
 */

export type RuntimeMode = 'demo' | 'native_ios';

/** Corrisponde a `PHAuthorizationStatus` di Apple PhotoKit (iOS 14+). */
export type PhotoPermissionStatus =
  | 'not_determined'
  | 'authorized'
  | 'limited'
  | 'denied'
  | 'restricted'
  | 'unavailable';

export type NativeBridgeErrorCode =
  | 'BRIDGE_UNAVAILABLE'
  | 'PERMISSION_DENIED'
  | 'PERMISSION_RESTRICTED'
  | 'CONFIRMATION_REQUIRED'
  | 'EMPTY_SELECTION'
  | 'ASSET_NOT_FOUND'
  | 'SYSTEM_ERROR';

export class NativeBridgeError extends Error {
  readonly code: NativeBridgeErrorCode;

  constructor(code: NativeBridgeErrorCode, message: string) {
    super(message);
    this.name = 'NativeBridgeError';
    this.code = code;
  }
}

export interface NativeMediaAsset {
  /** `PHAsset.localIdentifier` univoco del dispositivo (mai caricato su server). */
  localIdentifier: string;
  mediaType: 'image' | 'video';
  filename: string;
  byteSize: number;
  pixelWidth: number;
  pixelHeight: number;
  creationDateIso: string | null;
  isScreenshot: boolean;
  isBurst: boolean;
  isFavorite: boolean;
  /** Eventuale data URI di miniatura locale generata on-device da `PHImageManager`. */
  thumbnailDataUrl?: string;
  /** Hash SHA-256 binario del file calcolato on-device (se disponibile). */
  sha256Hash?: string;
  /** Feature print serializzato di Vision (se disponibile). */
  visionFeaturePrintBase64?: string;
  /** Varianza del laplaciano calcolata on-device per la sfocatura (se disponibile). */
  blurVariance?: number | null;
}

export interface NativeVideoAsset extends NativeMediaAsset {
  mediaType: 'video';
  durationSeconds: number;
  frameRate: number | null;
  is4K: boolean;
  codecName: string | null;
}

export type RealFindingKind =
  | 'duplicate_photo'
  | 'similar_photo'
  | 'blurry_image'
  | 'old_screenshot'
  | 'large_video';

/** Gruppo di duplicati esatti basati su hash SHA-256 identico. */
export interface DuplicatePhotoGroup {
  groupId: string;
  hash: string;
  assets: NativeMediaAsset[];
  totalByteSize: number;
}

/** Gruppo di foto simili basate su distanza feature print Vision. */
export interface SimilarPhotoGroup {
  groupId: string;
  representativeIdentifier: string;
  assets: NativeMediaAsset[];
  maxDistance: number;
  totalByteSize: number;
}

/** Stato di classificazione sfocatura per un asset. */
export type BlurClassificationState = 'evaluated' | 'unevaluated' | 'unavailable';

export interface BlurClassificationItem {
  localIdentifier: string;
  state: BlurClassificationState;
  variance: number | null;
  isBlurry: boolean;
}

/** Soglie configurabili e retrocompatibili per l'analisi reale on-device. */
export interface RealAnalysisThresholds {
  /** Soglia minima in giorni per segnalare screenshot datati (default: 30). */
  oldScreenshotDays: number;
  /** Soglia minima in byte per segnalare video pesanti (default: 100 MB). */
  largeVideoMinBytes: number;
  /** Distanza massima in feature space Vision per considerare due foto "simili" (default: 0.35). */
  maxVisionSimilarityDistance: number;
  /** Varianza massima del laplaciano sotto cui una foto è considerata sfocata (default: 45.0). */
  maxBlurVarianceThreshold: number;
  /** Flag per abilitare l'esclusione automatica dei duplicati esatti dal gruppo delle foto simili (default: true). */
  excludeDuplicatesFromSimilar: boolean;
}

export const DEFAULT_REAL_ANALYSIS_THRESHOLDS: RealAnalysisThresholds = {
  oldScreenshotDays: 30,
  largeVideoMinBytes: 100 * 1024 * 1024,
  maxVisionSimilarityDistance: 0.35,
  maxBlurVarianceThreshold: 45.0,
  excludeDuplicatesFromSimilar: true,
};

export interface NativeAnalysisFinding {
  id: string;
  localIdentifier: string;
  kind: RealFindingKind;
  byteSize: number;
  groupId?: string;
  /** Punteggio oggettivo calcolato sul dispositivo (es. distanza feature print Vision o varianza laplaciana). */
  score?: number;
  reasonIt: string;
  detector: 'sha256_hash' | 'vision_feature_print' | 'laplacian_blur' | 'photokit_metadata' | 'avfoundation_size';
}

export interface NativeAnalysisResult {
  mode: 'native_ios';
  isSimulated: false;
  scannedPhotoCount: number;
  scannedVideoCount: number;
  findings: NativeAnalysisFinding[];
  duplicateGroups: DuplicatePhotoGroup[];
  similarGroups: SimilarPhotoGroup[];
  blurClassifications: BlurClassificationItem[];
  pendingDetectors: RealFindingKind[];
  completedAtIso: string;
}

export interface DeletionRequest {
  localIdentifiers: string[];
  /** Obbligatorio: nessuna eliminazione può partire senza conferma esplicita dell'utente. */
  userConfirmed: boolean;
}

export interface DeletionResult {
  mode: 'native_ios';
  requestedCount: number;
  deletedIdentifiers: string[];
  freedBytes: number;
  movedToRecentlyDeleted: boolean;
  cancelledByUser: boolean;
}

export interface RealStorageStats {
  mode: 'native_ios';
  isSimulated: false;
  photoCount: number;
  videoCount: number;
  screenshotCount: number;
  totalScannedBytes: number;
  recoverableBytes: number;
  recoverableByKind: Record<RealFindingKind, { count: number; bytes: number }>;
  lastUpdatedIso: string;
}

export interface NativeBridgeRequestMap {
  getAuthorizationStatus: {
    params: Record<string, never>;
    result: { status: PhotoPermissionStatus };
  };
  requestPhotoAccess: {
    params: Record<string, never>;
    result: { status: PhotoPermissionStatus };
  };
  openSystemSettings: {
    params: Record<string, never>;
    result: { opened: boolean };
  };
  fetchPhotoAssets: {
    params: { limit?: number; includeThumbnails?: boolean };
    result: { assets: NativeMediaAsset[]; totalAvailable: number };
  };
  fetchVideoAssets: {
    params: { limit?: number; minBytes?: number };
    result: { videos: NativeVideoAsset[]; totalAvailable: number };
  };
  deleteAssets: {
    params: { localIdentifiers: string[] };
    result: { deletedIdentifiers: string[]; freedBytes: number; cancelledByUser: boolean };
  };
  analyzePhotoQuality: {
    params: { localIdentifiers: string[] };
    result: {
      scores: Array<{
        localIdentifier: string;
        /** Varianza del laplaciano (valori più bassi indicano minore nitidezza). */
        blurVariance: number | null;
      }>;
    };
  };
}

export type NativeBridgeMethod = keyof NativeBridgeRequestMap;

export interface CleanStudioBridgeClient {
  readonly mode: RuntimeMode;
  isAvailable(): boolean;
  call<M extends NativeBridgeMethod>(
    method: M,
    params: NativeBridgeRequestMap[M]['params']
  ): Promise<NativeBridgeRequestMap[M]['result']>;
}
