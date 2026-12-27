import assert from 'node:assert/strict';
import test from 'node:test';
import { REPORT_ITEMS } from '../data/reportItems';
import { runSmartStorageAnalysis, SMART_SCAN_PHASES } from '../services/analysis/engine';

test('analysis engine covers all 8 required detector kinds in demo report', () => {
  const report = runSmartStorageAnalysis(REPORT_ITEMS, new Set(), 68);
  assert.equal(report.isSimulated, true);
  assert.equal(report.totalRecoverableGb, 4.8);
  assert.equal(report.totalItemsCount, 420);

  const expectedKinds = [
    'duplicate_photo',
    'similar_photo',
    'old_screenshot',
    'large_video',
    'similar_video',
    'blurry_image',
    'unnecessary_photo',
    'large_file',
  ];
  for (const kind of expectedKinds) {
    assert.ok(
      report.findingKindsPresent.includes(kind as typeof report.findingKindsPresent[number]),
      `Expected detector kind ${kind} to be present`
    );
  }
  assert.ok(report.findings.every((f) => f.reason.length > 10));
});

test('Storage Health score stays in [0,100] and improves after simulated cleanup', () => {
  const before = runSmartStorageAnalysis(REPORT_ITEMS, new Set(), 68);
  assert.ok(before.health.score >= 0 && before.health.score <= 100);
  assert.match(before.health.disclaimer, /Non è una misura ufficiale di Apple/i);

  const deleted = new Set(REPORT_ITEMS.map((i) => i.id));
  const after = runSmartStorageAnalysis(REPORT_ITEMS, deleted, 68);
  assert.ok(after.health.score > before.health.score);
  assert.equal(after.totalRecoverableMb, 0);
  assert.equal(after.recommendations.length, 0);
});

test('generates Smart Recommendations and AI Insights linking to Results categories', () => {
  const report = runSmartStorageAnalysis(REPORT_ITEMS, new Set(), 68);
  assert.equal(report.recommendations.length, 4);
  assert.ok(report.recommendations.some((r) => r.title.includes('foto simili')));
  assert.ok(report.recommendations.some((r) => r.title.includes('video più grandi')));
  assert.ok(report.recommendations.some((r) => r.title.includes('screenshot')));
  assert.ok(report.recommendations.some((r) => r.title.includes('sfocate')));

  assert.equal(report.insights.length, 4);
  for (const insight of report.insights) {
    assert.ok(insight.sizeMb > 0);
    assert.ok(insight.explanation.length > 10);
  }
});

test('defines all 5 animated Smart Scan phases spanning 0 to 100%', () => {
  assert.equal(SMART_SCAN_PHASES.length, 5);
  assert.deepEqual(
    SMART_SCAN_PHASES.map((p) => p.title),
    [
      'Analisi delle foto',
      'Ricerca delle immagini simili',
      'Ricerca dei video più grandi',
      'Analisi degli screenshot',
      'Calcolo dello spazio occupato',
    ]
  );
  assert.equal(SMART_SCAN_PHASES[0].minProgress, 0);
  assert.equal(SMART_SCAN_PHASES[4].maxProgress, 100);
});
