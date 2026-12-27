import type { AnalysisFindingKind, ReportItem } from '../../types/storage';
import type { AnalysisFinding } from './types';

/**
 * Rilevatori locali modulari con motivazioni comprensibili in italiano.
 * Predisposti per future integrazioni native on-device:
 *   - duplicate_photo   -> PHAsset + hash locale SHA-256 / percettivo
 *   - similar_photo     -> Vision VNGenerateImageFeaturePrintRequest
 *   - blurry_image      -> Punteggio nitidezza CoreImage / varianza laplaciana
 *   - unnecessary_photo -> Euristiche per screenshot e foto a bassa utilità
 *   - old_screenshot    -> PHAssetMediaSubtype.photoScreenshot + creationDate
 *   - large_video       -> Controllo dimensione e bitrate AVURLAsset
 *   - similar_video     -> Somiglianza dei fotogrammi chiave
 *   - large_file        -> Analisi locale di cache e archivi
 */
const DEFAULT_REASON_BY_KIND: Record<
  AnalysisFindingKind,
  { reason: string; engineSource: AnalysisFinding['engineSource'] }
> = {
  duplicate_photo: {
    reason: 'Duplicato esatto individuato nella libreria dimostrativa.',
    engineSource: 'photokit_hash',
  },
  similar_photo: {
    reason: 'Scatti in raffica molto simili: valuta se tenere solo il migliore.',
    engineSource: 'vision_similarity',
  },
  old_screenshot: {
    reason: 'Cattura schermo meno recente che potrebbe non servire più.',
    engineSource: 'photokit_hash',
  },
  large_video: {
    reason: 'Video voluminoso che occupa molto spazio simulato.',
    engineSource: 'avasset_size',
  },
  similar_video: {
    reason: 'Clip simile rilevata con inquadratura e durata affini.',
    engineSource: 'vision_similarity',
  },
  blurry_image: {
    reason: 'Nitidezza ridotta rilevata: controllala prima di eliminarla.',
    engineSource: 'vision_blur',
  },
  unnecessary_photo: {
    reason: 'Immagine segnalata come potenzialmente superflua.',
    engineSource: 'vision_blur',
  },
  large_file: {
    reason: 'File temporaneo o archivio grande adatto a una revisione manuale.',
    engineSource: 'files_cache',
  },
};

export function inferFindingKind(item: ReportItem): AnalysisFindingKind {
  if (item.findingKind) return item.findingKind;
  if (item.category === 'similar_photos') {
    return item.isBestShot ? 'unnecessary_photo' : 'similar_photo';
  }
  if (item.category === 'screenshots') return 'old_screenshot';
  if (item.category === 'large_videos') return 'large_video';
  return 'large_file';
}

export function getFindingReason(item: ReportItem): string {
  if (item.reason) return item.reason;
  const kind = inferFindingKind(item);
  return DEFAULT_REASON_BY_KIND[kind].reason;
}

/**
 * Pipeline locale pura che produce risultati trasparenti e spiegabili.
 * Non modifica né elimina mai automaticamente alcun contenuto.
 */
export function runLocalDetectors(
  items: ReportItem[],
  deletedIds: Set<string>
): AnalysisFinding[] {
  const findings: AnalysisFinding[] = [];
  for (const item of items) {
    if (deletedIds.has(item.id)) continue;
    const kind = inferFindingKind(item);
    const meta = DEFAULT_REASON_BY_KIND[kind];
    findings.push({
      id: `finding-${item.id}`,
      itemId: item.id,
      kind,
      category: item.category,
      sizeMb: item.sizeMb,
      count: item.representsCount,
      reason: item.reason ?? meta.reason,
      engineSource: meta.engineSource,
    });
  }
  return findings;
}
