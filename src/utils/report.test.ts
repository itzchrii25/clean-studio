import assert from 'node:assert/strict';
import test from 'node:test';
import { REPORT_ITEMS } from '../data/reportItems';
import {
  calculateRemainingTotals,
  calculateSelectedReportStats,
  formatSizeFromMb,
  getActiveCategoryItems,
  groupOtherFiles,
  groupSimilarPhotos,
  sortReportItems,
} from './report';

test('report items sum exactly to 4.8 GB and 420 represented items', () => {
  const all = calculateRemainingTotals(REPORT_ITEMS, new Set());
  assert.equal(all.totalMb, 4800);
  assert.equal(all.totalGb, 4.8);
  assert.equal(all.representedCount, 420);

  assert.equal(calculateRemainingTotals(REPORT_ITEMS, new Set(), 'similar_photos').totalGb, 1.3);
  assert.equal(calculateRemainingTotals(REPORT_ITEMS, new Set(), 'screenshots').totalGb, 0.8);
  assert.equal(calculateRemainingTotals(REPORT_ITEMS, new Set(), 'large_videos').totalGb, 2.1);
  assert.equal(calculateRemainingTotals(REPORT_ITEMS, new Set(), 'other_files').totalGb, 0.6);
});

test('formats sizes accurately in MB and GB', () => {
  assert.equal(formatSizeFromMb(420), '420 MB');
  assert.equal(formatSizeFromMb(1000), '1,0 GB');
  assert.equal(formatSizeFromMb(1350), '1,4 GB');
});

test('sorts report items by size and date accurately', () => {
  const videos = getActiveCategoryItems(REPORT_ITEMS, 'large_videos', new Set());
  const bySize = sortReportItems(videos, 'size');
  assert.ok(bySize[0].sizeMb >= bySize[1].sizeMb);

  const byDate = sortReportItems(videos, 'date');
  assert.ok(byDate[0].sortDateMs >= byDate[1].sortDateMs);
});

test('groups similar photos and other files properly', () => {
  const similar = getActiveCategoryItems(REPORT_ITEMS, 'similar_photos', new Set());
  const photoGroups = groupSimilarPhotos(similar);
  assert.equal(photoGroups.length, 4);
  assert.equal(photoGroups[0].items.length, 2);

  const others = getActiveCategoryItems(REPORT_ITEMS, 'other_files', new Set());
  const fileGroups = groupOtherFiles(others);
  assert.equal(fileGroups.length, 4);
  assert.equal(fileGroups[0].subCategory, 'Caches');
});

test('computes selection stats and remaining totals after simulated deletion', () => {
  const videos = getActiveCategoryItems(REPORT_ITEMS, 'large_videos', new Set());
  const selected = new Set([videos[0].id, videos[1].id]);
  const stats = calculateSelectedReportStats(videos, selected);
  assert.equal(stats.count, 2);
  assert.equal(stats.totalMb, 1120);
  assert.equal(stats.totalGb, 1.12);

  const after = calculateRemainingTotals(REPORT_ITEMS, selected, 'large_videos');
  assert.equal(after.totalMb, 980);
  assert.equal(after.itemCount, 3);
});
