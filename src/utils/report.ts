import type {
  OtherFileSubCategory,
  ReportCategoryId,
  ReportItem,
  ReportSortBy,
} from '../types/storage';

/**
 * Formats MB values cleanly into "420 MB" or "1.3 GB" using decimal GB (iOS style).
 */
export function formatSizeFromMb(mb: number): string {
  const safe = Math.max(0, mb);
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1).replace('.', ',')} GB`;
  }
  return `${Math.round(safe)} MB`;
}

/**
 * Returns items belonging to a category excluding already simulated-deleted IDs.
 */
export function getActiveCategoryItems(
  items: ReportItem[],
  category: ReportCategoryId,
  deletedIds: Set<string>
): ReportItem[] {
  return items.filter(
    (item) => item.category === category && !deletedIds.has(item.id)
  );
}

/**
 * Sorts report items either by largest size first or newest date first.
 */
export function sortReportItems(
  items: ReportItem[],
  sortBy: ReportSortBy
): ReportItem[] {
  const copy = [...items];
  if (sortBy === 'date') {
    copy.sort((a, b) => b.sortDateMs - a.sortDateMs);
  } else {
    copy.sort((a, b) => b.sizeMb - a.sizeMb);
  }
  return copy;
}

/**
 * Groups similar photos by groupId preserving the order of the first appearance.
 */
export function groupSimilarPhotos(
  items: ReportItem[]
): { groupId: string; groupLabel: string; totalMb: number; items: ReportItem[] }[] {
  const map = new Map<string, { groupLabel: string; items: ReportItem[] }>();
  for (const item of items) {
    const key = item.groupId ?? 'ungrouped';
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(key, {
        groupLabel: item.groupLabel ?? 'Similar Shots',
        items: [item],
      });
    }
  }
  return Array.from(map.entries()).map(([groupId, entry]) => ({
    groupId,
    groupLabel: entry.groupLabel,
    totalMb: entry.items.reduce((sum, i) => sum + i.sizeMb, 0),
    items: entry.items,
  }));
}

/**
 * Groups Other Files by subcategory with subtotal MB.
 */
export function groupOtherFiles(
  items: ReportItem[]
): { subCategory: OtherFileSubCategory; totalMb: number; items: ReportItem[] }[] {
  const order: OtherFileSubCategory[] = [
    'Caches',
    'Downloads',
    'Documents',
    'Message Media',
  ];
  const map = new Map<OtherFileSubCategory, ReportItem[]>();
  for (const item of items) {
    const sub = item.subCategory ?? 'Caches';
    const list = map.get(sub) ?? [];
    list.push(item);
    map.set(sub, list);
  }
  return order
    .filter((sub) => (map.get(sub)?.length ?? 0) > 0)
    .map((subCategory) => {
      const list = map.get(subCategory) ?? [];
      return {
        subCategory,
        totalMb: list.reduce((sum, i) => sum + i.sizeMb, 0),
        items: list,
      };
    });
}

/**
 * Computes item count, represented count, MB, and decimal GB for selected items.
 */
export function calculateSelectedReportStats(
  items: ReportItem[],
  selectedIds: Set<string>
): { count: number; totalMb: number; totalGb: number } {
  let count = 0;
  let totalMb = 0;
  for (const item of items) {
    if (selectedIds.has(item.id)) {
      count += 1;
      totalMb += Math.max(0, item.sizeMb);
    }
  }
  return {
    count,
    totalMb,
    totalGb: Number((totalMb / 1000).toFixed(2)),
  };
}

/**
 * Computes remaining MB, GB, and represented count across all or a single category.
 */
export function calculateRemainingTotals(
  items: ReportItem[],
  deletedIds: Set<string>,
  category?: ReportCategoryId
): { representedCount: number; itemCount: number; totalMb: number; totalGb: number } {
  let representedCount = 0;
  let itemCount = 0;
  let totalMb = 0;
  for (const item of items) {
    if (category && item.category !== category) continue;
    if (deletedIds.has(item.id)) continue;
    itemCount += 1;
    representedCount += item.representsCount;
    totalMb += Math.max(0, item.sizeMb);
  }
  return {
    representedCount,
    itemCount,
    totalMb,
    totalGb: Number((totalMb / 1000).toFixed(1)),
  };
}
