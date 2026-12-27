import type {
  NativeAnalysisResult,
  NativeMediaAsset,
  NativeVideoAsset,
  RealFindingKind,
  RealStorageStats,
} from '../contracts';

/**
 * Modulo Statistiche e Risultati Reali.
 * Calcola byte e conteggi esclusivamente dai dati effettivamente letti su iPhone.
 * Non usa mai valori fissi dimostrativi (es. 4.8 GB o 256 GB).
 */
export function computeRealStorageStats(
  photos: NativeMediaAsset[],
  videos: NativeVideoAsset[],
  analysis: NativeAnalysisResult,
  nowIso: string = new Date().toISOString()
): RealStorageStats {
  const emptyBuckets: Record<RealFindingKind, { count: number; bytes: number }> = {
    duplicate_photo: { count: 0, bytes: 0 },
    similar_photo: { count: 0, bytes: 0 },
    blurry_image: { count: 0, bytes: 0 },
    old_screenshot: { count: 0, bytes: 0 },
    large_video: { count: 0, bytes: 0 },
  };

  let recoverableBytes = 0;
  for (const finding of analysis.findings) {
    emptyBuckets[finding.kind].count += 1;
    emptyBuckets[finding.kind].bytes += finding.byteSize;
    recoverableBytes += finding.byteSize;
  }

  const photoBytes = photos.reduce((sum, p) => sum + p.byteSize, 0);
  const videoBytes = videos.reduce((sum, v) => sum + v.byteSize, 0);
  const screenshotCount = photos.filter((p) => p.isScreenshot).length;

  return {
    mode: 'native_ios',
    isSimulated: false,
    photoCount: photos.length,
    videoCount: videos.length,
    screenshotCount,
    totalScannedBytes: photoBytes + videoBytes,
    recoverableBytes,
    recoverableByKind: emptyBuckets,
    lastUpdatedIso: nowIso,
  };
}

/** Rimuove gli elementi effettivamente eliminati e ricalcola i risultati in modo coerente. */
export function applyRealDeletionToAssets(
  photos: NativeMediaAsset[],
  videos: NativeVideoAsset[],
  deletedIdentifiers: string[]
): { photos: NativeMediaAsset[]; videos: NativeVideoAsset[] } {
  const deletedSet = new Set(deletedIdentifiers);
  return {
    photos: photos.filter((p) => !deletedSet.has(p.localIdentifier)),
    videos: videos.filter((v) => !deletedSet.has(v.localIdentifier)),
  };
}
