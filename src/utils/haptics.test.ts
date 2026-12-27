import test from 'node:test';
import assert from 'node:assert/strict';
import { getHapticPattern, triggerHaptic } from './haptics';

test('returns expected haptic patterns for all presets', () => {
  assert.equal(getHapticPattern('light'), 8);
  assert.equal(getHapticPattern('selection'), 10);
  assert.deepEqual(getHapticPattern('confirm'), [10, 28, 12]);
  assert.deepEqual(getHapticPattern('success'), [12, 36, 18, 44, 24]);
});

test('triggerHaptic never throws in environments without Vibration API and honors reducedMotion', () => {
  assert.equal(triggerHaptic('light', true), false);
  assert.equal(triggerHaptic('success', false), false);
});
