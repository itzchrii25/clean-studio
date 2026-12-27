import type {
  NativeAnalysisResult,
  NativeMediaAsset,
  NativeVideoAsset,
  PhotoPermissionStatus,
  RealStorageStats,
  RealFindingKind,
} from './contracts';
import type { ReportCategoryId, ReportItem } from '../types/storage';
import { analyzeRealMetadata, DEFAULT_ANALYSIS_THRESHOLDS } from './analysis/analysisService';
import { computeRealStorageStats } from './stats/statsService';

/**
 * Adapter UI per Clean Studio.
 * Traduce permessi, asset nativi, risultati di analisi e statistiche in modelli puliti
 * per le schermate React, preservando l'origine dei dati ed evitando qualsiasi fallback finto.
 */

export interface UiAdaptedReport {
  scannedPhotoCount: number;
  scannedVideoCount: number;
  reportItems: ReportItem[];
  realStats: RealStorageStats;
  analysis: NativeAnalysisResult;
}

export function translatePermissionLabelIt(status: PhotoPermissionStatus): string {
  switch (status) {
    case 'authorized':
      return 'Accesso completo autorizzato';
    case 'limited':
      return 'Accesso limitato (selezione parziale)';
    case 'denied':
      return 'Accesso negato · Abilita in Impostazioni';
    case 'restricted':
      return 'Accesso limitato da controlli di sistema';
    case 'not_determined':
      return 'Autorizzazione non ancora richiesta';
    case 'unavailable':
      return 'Libreria non disponibile in questo ambiente';
  }
}

/**
 * Converte i risultati dell'analisi nativa in un elenco di `ReportItem` compatibili
 * con la vista `ScanResultsView` e `ReportCategoryView`.
 */
export function adaptNativeAnalysisToReportItems(
  photos: NativeMediaAsset[],
  videos: NativeVideoAsset[],
  analysis: NativeAnalysisResult
): UiAdaptedReport {
  const reportItems: ReportItem[] = [];

  for (const finding of analysis.findings) {
    let category: ReportCategoryId = 'other_files';
    if (finding.kind === 'duplicate_photo' || finding.kind === 'similar_photo' || finding.kind === 'blurry_image') {
      category = 'similar_photos';
    } else if (finding.kind === 'old_screenshot') {
      category = 'screenshots';
    } else if (finding.kind === 'large_video') {
      category = 'large_videos';
    }

    const matchingPhoto = photos.find((p) => p.localIdentifier === finding.localIdentifier);
    const matchingVideo = videos.find((v) => v.localIdentifier === finding.localIdentifier);
    const title = matchingPhoto?.filename ?? matchingVideo?.filename ?? finding.localIdentifier;
    const dateLabel = matchingPhoto?.creationDateIso
      ? new Date(matchingPhoto.creationDateIso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
      : 'Recente';

    const sizeMb = Number((finding.byteSize / (1024 * 1024)).toFixed(1));
    const sortDateMs = matchingPhoto?.creationDateIso ? Date.parse(matchingPhoto.creationDateIso) : Date.now();

    reportItems.push({
      id: finding.localIdentifier,
      category,
      title,
      subtitle: finding.reasonIt,
      sizeMb,
      dateLabel,
      sortDateMs,
      gradient: 'linear-gradient(135deg, #102136 0%, #21517d 52%, #70CFFF 100%)',
      groupId: finding.groupId,
      representsCount: 1,
      findingKind: finding.kind as RealFindingKind,
      reason: finding.reasonIt,
    });
  }

  const realStats = computeRealStorageStats(photos, videos, analysis);

  return {
    scannedPhotoCount: photos.length,
    scannedVideoCount: videos.length,
    reportItems,
    realStats,
    analysis,
  };
}

export function performRealScan(
  photos: NativeMediaAsset[],
  videos: NativeVideoAsset[]
): UiAdaptedReport {
  const analysis = analyzeRealMetadata(photos, videos, DEFAULT_ANALYSIS_THRESHOLDS);
  return adaptNativeAnalysisToReportItems(photos, videos, analysis);
}
