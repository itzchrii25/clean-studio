import type {
  DonutSegment,
  GalleryPhotoItem,
  ScanPhase,
  ScanReviewItem,
  StorageCategory,
} from '../types/storage';

/**
 * Formatta un valore in gigabyte secondo la convenzione italiana (es. "4,8 GB").
 */
export function formatGb(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  return `${safe.toFixed(decimals).replace('.', ',')} GB`;
}

/**
 * Formatta i numeri interi con punto separatore delle migliaia italiano (es. "6.842").
 */
export function formatCount(value: number): string {
  const safe = Math.max(0, Math.round(value));
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Formatta un'etichetta relativa in italiano per l'ultima scansione completata.
 */
export function formatLastScanLabel(iso: string | null, nowMs = Date.now()): string {
  if (!iso) return 'Non ancora';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return 'Di recente';
  const diffSec = Math.max(0, Math.round((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Adesso';
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min fa`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} h fa`;
  return 'Ieri';
}

/**
 * Calcola lo spazio totale utilizzato tra tutte le categorie.
 */
export function calculateUsedGb(categories: StorageCategory[]): number {
  const total = categories.reduce((sum, cat) => sum + Math.max(0, cat.sizeGb), 0);
  return Number(total.toFixed(1));
}

/**
 * Calcola lo spazio disponibile libero, limitato a 0.
 */
export function calculateFreeGb(totalGb: number, usedGb: number): number {
  return Number(Math.max(0, totalGb - usedGb).toFixed(1));
}

/**
 * Calcola la percentuale arrotondata di utilizzo compresa tra [0, 100].
 */
export function calculateUsagePercent(usedGb: number, totalGb: number): number {
  if (totalGb <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((usedGb / totalGb) * 100)));
}

/**
 * Calcola l'offset SVG stroke-dashoffset per un anello circolare.
 */
export function calculateRingOffset(circumference: number, percent: number): number {
  const clamped = Math.min(100, Math.max(0, percent));
  return circumference * (1 - clamped / 100);
}

/**
 * Costruisce i segmenti del grafico a ciambella con spaziatura pulita.
 */
export function buildDonutSegments(
  categories: StorageCategory[],
  circumference: number,
  gapPx = 5
): DonutSegment[] {
  const usedGb = calculateUsedGb(categories);
  if (usedGb <= 0) return [];

  let cumulativeOffset = 0;
  return categories.map((cat) => {
    const ratio = cat.sizeGb / usedGb;
    const rawLength = ratio * circumference;
    const dashLength = Math.max(2, rawLength - gapPx);
    const dashGap = Math.max(0, circumference - dashLength);
    const segment: DonutSegment = {
      id: cat.id,
      label: cat.label,
      sizeGb: cat.sizeGb,
      percentage: Math.round(ratio * 100),
      color: cat.color,
      dashLength,
      dashGap,
      offset: cumulativeOffset === 0 ? 0 : -cumulativeOffset,
    };
    cumulativeOffset += rawLength;
    return segment;
  });
}

/**
 * Restituisce la fase di scansione attiva in base al progresso [0, 100].
 */
export function getActiveScanPhase(progress: number, phases: ScanPhase[]): ScanPhase {
  const clamped = Math.min(100, Math.max(0, progress));
  for (const phase of phases) {
    if (clamped < phase.maxProgress) {
      return phase;
    }
  }
  return phases[phases.length - 1];
}

/**
 * Calcola lo spazio totale recuperabile per tutti gli elementi o per un sottoinsieme selezionato.
 */
export function calculateRecoverableGb(
  items: ScanReviewItem[],
  selectedIds?: Set<string>
): number {
  const total = items.reduce((sum, item) => {
    if (selectedIds && !selectedIds.has(item.id)) {
      return sum;
    }
    return sum + Math.max(0, item.sizeGb);
  }, 0);
  return Number(total.toFixed(1));
}

/**
 * Somma la dimensione totale (MB) degli elementi selezionati in galleria.
 */
export function calculateSelectedPhotoMb(
  items: GalleryPhotoItem[],
  selectedIds: Set<string>
): number {
  const total = items.reduce((sum, item) => {
    return selectedIds.has(item.id) ? sum + item.sizeMb : sum;
  }, 0);
  return Number(total.toFixed(1));
}
