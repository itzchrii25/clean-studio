import test from 'node:test';
import assert from 'node:assert/strict';
import { IPHONE_DEMO_DATA, SCAN_PHASES } from '../data/demoData';
import {
  buildDonutSegments,
  calculateFreeGb,
  calculateRecoverableGb,
  calculateRingOffset,
  calculateSelectedPhotoMb,
  calculateUsagePercent,
  calculateUsedGb,
  formatCount,
  formatGb,
  formatLastScanLabel,
  getActiveScanPhase,
} from './storage';

test('formats gigabytes and counts cleanly for Italian iOS UI', () => {
  assert.equal(formatGb(4.8), '4,8 GB');
  assert.equal(formatGb(172.8), '172,8 GB');
  assert.equal(formatGb(-3), '0,0 GB');
  assert.equal(formatCount(6842), '6.842');
});

test('formats last scan relative timestamps', () => {
  const now = Date.parse('2026-12-26T18:00:00Z');
  assert.equal(formatLastScanLabel(null, now), 'Non ancora');
  assert.equal(formatLastScanLabel('2026-12-26T17:59:35Z', now), 'Adesso');
  assert.equal(formatLastScanLabel('2026-12-26T17:45:00Z', now), '15 min fa');
  assert.equal(formatLastScanLabel('2026-12-26T15:00:00Z', now), '3 h fa');
});

test('computes iPhone 16 Pro used, free, and percentage accurately', () => {
  const used = calculateUsedGb(IPHONE_DEMO_DATA.categories);
  const free = calculateFreeGb(IPHONE_DEMO_DATA.totalGb, used);
  const percent = calculateUsagePercent(used, IPHONE_DEMO_DATA.totalGb);

  assert.equal(used, 172.8);
  assert.equal(free, 83.2);
  assert.equal(percent, 68);
});

test('four report categories total exactly 4.8 GB', () => {
  assert.equal(IPHONE_DEMO_DATA.reviewItems.length, 4);
  const total = calculateRecoverableGb(IPHONE_DEMO_DATA.reviewItems);
  assert.equal(total, 4.8);

  const partial = calculateRecoverableGb(
    IPHONE_DEMO_DATA.reviewItems,
    new Set(['similar-photos', 'screenshots'])
  );
  assert.equal(partial, 2.1);
});

test('sums selected gallery photo sizes accurately', () => {
  const mb = calculateSelectedPhotoMb(
    IPHONE_DEMO_DATA.galleryItems,
    new Set(['g-1', 'g-3'])
  );
  assert.equal(mb, 10.0);
});

test('clamps ring offset and percentage within valid bounds', () => {
  assert.equal(calculateRingOffset(500, 0), 500);
  assert.equal(calculateRingOffset(500, 50), 250);
  assert.equal(calculateRingOffset(500, 120), 0);
  assert.equal(calculateUsagePercent(100, 0), 0);
});

test('builds 5 donut segments with non-negative zero offset on first segment', () => {
  const segments = buildDonutSegments(IPHONE_DEMO_DATA.categories, 500, 4);
  assert.equal(segments.length, 5);
  assert.equal(Object.is(segments[0].offset, 0), true);
  const pctSum = segments.reduce((sum, s) => sum + s.percentage, 0);
  assert.ok(pctSum >= 98 && pctSum <= 102, `Expected ~100%, got ${pctSum}`);
});

test('maps progress to all 5 Smart Scan phase messages', () => {
  assert.equal(getActiveScanPhase(5, SCAN_PHASES).message, 'Calcolo dello spazio occupato.');
  assert.equal(getActiveScanPhase(25, SCAN_PHASES).message, 'Analisi delle foto.');
  assert.equal(getActiveScanPhase(50, SCAN_PHASES).message, 'Ricerca delle immagini simili.');
  assert.equal(getActiveScanPhase(72, SCAN_PHASES).message, 'Ricerca dei video più grandi.');
  assert.equal(getActiveScanPhase(92, SCAN_PHASES).message, 'Preparazione del rapporto.');
});
