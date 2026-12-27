import type { ReportItem } from '../../types/storage';
import { formatSizeFromMb } from '../../utils/report';
import { runLocalDetectors } from './detectors';
import type {
  AIInsight,
  AnalysisReport,
  ScanPhaseDetail,
  SmartRecommendation,
  StorageHealthFactor,
  StorageHealthScore,
} from './types';

/**
 * Le 5 fasi animate mostrate durante la Scansione intelligente.
 */
export const SMART_SCAN_PHASES: ScanPhaseDetail[] = [
  {
    id: 0,
    title: 'Analisi delle foto',
    description: 'Verifica dei metadati e delle sequenze dimostrative.',
    counterTarget: 6842,
    counterDecimals: 0,
    counterSuffix: ' foto',
    minProgress: 0,
    maxProgress: 20,
    iconKey: 'photos',
  },
  {
    id: 1,
    title: 'Ricerca delle immagini simili',
    description: 'Raggruppamento di duplicati, raffiche e scatti sfocati.',
    counterTarget: 142,
    counterDecimals: 0,
    counterSuffix: ' corrispondenze',
    minProgress: 20,
    maxProgress: 42,
    iconKey: 'similar',
  },
  {
    id: 2,
    title: 'Ricerca dei video più grandi',
    description: 'Controllo delle clip 4K pesanti e dei video simili.',
    counterTarget: 12,
    counterDecimals: 0,
    counterSuffix: ' clip',
    minProgress: 42,
    maxProgress: 64,
    iconKey: 'videos',
  },
  {
    id: 3,
    title: 'Analisi degli screenshot',
    description: 'Selezione delle catture datate e delle ricevute.',
    counterTarget: 218,
    counterDecimals: 0,
    counterSuffix: ' catture',
    minProgress: 64,
    maxProgress: 84,
    iconKey: 'screenshots',
  },
  {
    id: 4,
    title: 'Calcolo dello spazio occupato',
    description: 'Elaborazione dello stato dello spazio e delle analisi.',
    counterTarget: 4.8,
    counterDecimals: 1,
    counterSuffix: ' GB',
    minProgress: 84,
    maxProgress: 100,
    iconKey: 'storage',
  },
];

/**
 * Calcola un punteggio trasparente 0–100 per "Stato dello spazio" basato
 * esclusivamente su criteri dimostrativi (non è una misura ufficiale di Apple).
 */
export function computeStorageHealth(
  usagePercent: number,
  findings: ReturnType<typeof runLocalDetectors>
): StorageHealthScore {
  const usageRatio = Math.min(1, Math.max(0, usagePercent / 100));
  const usagePenalty = Math.round(Math.max(0, (usageRatio - 0.35) / 0.65) * 14);

  const duplicateMb = findings
    .filter((f) => f.kind === 'duplicate_photo' || f.kind === 'similar_photo' || f.kind === 'similar_video')
    .reduce((sum, f) => sum + f.sizeMb, 0);
  const duplicatesPenalty = Math.min(10, Math.round((duplicateMb / 2000) * 10));

  const largeMb = findings
    .filter((f) => f.kind === 'large_video' || f.kind === 'large_file')
    .reduce((sum, f) => sum + f.sizeMb, 0);
  const largePenalty = Math.min(10, Math.round((largeMb / 2000) * 10));

  const reviewCount = findings.reduce((sum, f) => sum + f.count, 0);
  const reviewPenalty = Math.min(8, Math.round((reviewCount / 420) * 8));

  const totalPenalty = usagePenalty + duplicatesPenalty + largePenalty + reviewPenalty;
  const score = Math.max(0, Math.min(100, 100 - totalPenalty));

  const label: StorageHealthScore['label'] =
    score >= 88 ? 'Ottimo' : score >= 74 ? 'Buono' : score >= 58 ? 'Discreto' : 'Insufficiente';

  const explanation =
    reviewCount === 0
      ? 'Nessun elemento dimostrativo rimasto da esaminare: lo spazio simulato è in ordine.'
      : `Basato su ${usagePercent}% di spazio occupato, contenuti simili, file grandi e ${reviewCount} elementi da esaminare.`;

  const factors: StorageHealthFactor[] = [
    {
      id: 'usage',
      label: 'Spazio utilizzato',
      penalty: usagePenalty,
      maxPenalty: 14,
      detail: `${usagePercent}% occupato`,
    },
    {
      id: 'duplicates',
      label: 'Duplicati e simili',
      penalty: duplicatesPenalty,
      maxPenalty: 10,
      detail: formatSizeFromMb(duplicateMb),
    },
    {
      id: 'large_files',
      label: 'Video e file grandi',
      penalty: largePenalty,
      maxPenalty: 10,
      detail: formatSizeFromMb(largeMb),
    },
    {
      id: 'review_queue',
      label: 'Da esaminare',
      penalty: reviewPenalty,
      maxPenalty: 8,
      detail: `${reviewCount} elementi`,
    },
  ];

  return {
    score,
    label,
    explanation,
    disclaimer: 'Stima dimostrativa Clean Studio · Non è una misura ufficiale di Apple.',
    factors,
  };
}

/**
 * Genera i Suggerimenti intelligenti della Home collegati direttamente alle categorie in Risultati.
 */
function buildRecommendations(findings: ReturnType<typeof runLocalDetectors>): SmartRecommendation[] {
  const recs: SmartRecommendation[] = [];

  const similarItems = findings.filter(
    (f) => f.kind === 'similar_photo' || f.kind === 'duplicate_photo'
  );
  if (similarItems.length > 0) {
    const count = similarItems.reduce((s, f) => s + f.count, 0);
    const mb = similarItems.reduce((s, f) => s + f.sizeMb, 0);
    recs.push({
      id: 'rec-similar',
      title: `Hai ${count} foto simili.`,
      subtitle: 'Raffiche e duplicati raggruppati per il confronto.',
      targetCategory: 'similar_photos',
      metric: formatSizeFromMb(mb),
      kind: 'similar_photo',
    });
  }

  const videoItems = findings.filter(
    (f) => f.kind === 'large_video' || f.kind === 'similar_video'
  );
  if (videoItems.length > 0) {
    const mb = videoItems.reduce((s, f) => s + f.sizeMb, 0);
    recs.push({
      id: 'rec-videos',
      title: `I video più grandi occupano ${formatSizeFromMb(mb)}.`,
      subtitle: 'Controlla le clip 4K pesanti e le registrazioni simili.',
      targetCategory: 'large_videos',
      metric: `${videoItems.length} clip`,
      kind: 'large_video',
    });
  }

  const screenshotItems = findings.filter((f) => f.category === 'screenshots');
  if (screenshotItems.length > 0) {
    const count = screenshotItems.reduce((s, f) => s + f.count, 0);
    const mb = screenshotItems.reduce((s, f) => s + f.sizeMb, 0);
    recs.push({
      id: 'rec-screenshots',
      title: `Hai ${count} screenshot da esaminare.`,
      subtitle: 'Ricevute datate, mappe e catture temporanee.',
      targetCategory: 'screenshots',
      metric: formatSizeFromMb(mb),
      kind: 'old_screenshot',
    });
  }

  const blurryItems = findings.filter((f) => f.kind === 'blurry_image');
  if (blurryItems.length > 0) {
    const mb = blurryItems.reduce((s, f) => s + f.sizeMb, 0);
    recs.push({
      id: 'rec-blurry',
      title: 'Alcune foto potrebbero essere sfocate.',
      subtitle: 'Scatti con messa a fuoco debole da controllare.',
      targetCategory: 'similar_photos',
      metric: formatSizeFromMb(mb),
      kind: 'blurry_image',
    });
  }

  return recs;
}

/**
 * Genera le schede Analisi intelligenti visualizzate nella schermata Risultati.
 */
function buildInsights(findings: ReturnType<typeof runLocalDetectors>): AIInsight[] {
  const insights: AIInsight[] = [];

  const videoMb = findings
    .filter((f) => f.category === 'large_videos')
    .reduce((s, f) => s + f.sizeMb, 0);
  if (videoMb > 0) {
    insights.push({
      id: 'ins-videos',
      title: 'Forte peso dei video 4K',
      explanation: 'Poche registrazioni ad alto bitrate rappresentano la quota maggiore di spazio recuperabile.',
      sizeMb: videoMb,
      targetCategory: 'large_videos',
      badge: 'Maggior impatto',
    });
  }

  const similarMb = findings
    .filter((f) => f.category === 'similar_photos')
    .reduce((s, f) => s + f.sizeMb, 0);
  if (similarMb > 0) {
    insights.push({
      id: 'ins-similar',
      title: 'Raffiche ripetute e scatti sfocati',
      explanation: 'Tenere solo la foto più nitida per ogni sequenza libera spazio senza perdere ricordi.',
      sizeMb: similarMb,
      targetCategory: 'similar_photos',
      badge: 'Somiglianza visiva',
    });
  }

  const screenshotMb = findings
    .filter((f) => f.category === 'screenshots')
    .reduce((s, f) => s + f.sizeMb, 0);
  if (screenshotMb > 0) {
    insights.push({
      id: 'ins-screenshots',
      title: 'Screenshot temporanei datati',
      explanation: 'Ricevute, spedizioni e carte d\'imbarco offrono una pulizia rapida e semplice.',
      sizeMb: screenshotMb,
      targetCategory: 'screenshots',
      badge: 'Pulizia rapida',
    });
  }

  const filesMb = findings
    .filter((f) => f.category === 'other_files')
    .reduce((s, f) => s + f.sizeMb, 0);
  if (filesMb > 0) {
    insights.push({
      id: 'ins-files',
      title: 'Cache residue e archivi',
      explanation: 'Anteprime del browser e archivi ZIP estratti si possono controllare in un unico passaggio.',
      sizeMb: filesMb,
      targetCategory: 'other_files',
      badge: 'Ordine di sistema',
    });
  }

  return insights;
}

/**
 * Punto d'ingresso principale del motore simulato di analisi intelligente locale.
 */
export function runSmartStorageAnalysis(
  items: ReportItem[],
  deletedIds: Set<string>,
  usagePercent: number
): AnalysisReport {
  const findings = runLocalDetectors(items, deletedIds);
  const findingKindsPresent = Array.from(new Set(findings.map((f) => f.kind)));
  const totalRecoverableMb = findings.reduce((sum, f) => sum + f.sizeMb, 0);
  const totalItemsCount = findings.reduce((sum, f) => sum + f.count, 0);

  return {
    isSimulated: true,
    findings,
    findingKindsPresent,
    health: computeStorageHealth(usagePercent, findings),
    recommendations: buildRecommendations(findings),
    insights: buildInsights(findings),
    totalRecoverableMb,
    totalRecoverableGb: Number((totalRecoverableMb / 1000).toFixed(1)),
    totalItemsCount,
  };
}
