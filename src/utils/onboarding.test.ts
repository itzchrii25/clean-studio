import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampOnboardingStep,
  ONBOARDING_STEP_COUNT,
  ONBOARDING_STORAGE_KEY,
  readOnboardingCompleted,
  writeOnboardingCompleted,
} from './onboarding';

test('onboarding exposes exactly 4 steps and clamps out-of-range indexes', () => {
  assert.equal(ONBOARDING_STEP_COUNT, 4);
  assert.equal(clampOnboardingStep(-3), 0);
  assert.equal(clampOnboardingStep(0), 0);
  assert.equal(clampOnboardingStep(2), 2);
  assert.equal(clampOnboardingStep(99), 3);
  assert.equal(clampOnboardingStep(Number.NaN), 0);
});

test('reads and persists onboarding completion safely', () => {
  const map = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };

  assert.equal(readOnboardingCompleted(mockStorage), false);
  writeOnboardingCompleted(mockStorage, true);
  assert.equal(map.get(ONBOARDING_STORAGE_KEY), 'true');
  assert.equal(readOnboardingCompleted(mockStorage), true);

  writeOnboardingCompleted(mockStorage, false);
  assert.equal(readOnboardingCompleted(mockStorage), false);
});

test('handles missing or throwing storage gracefully', () => {
  assert.equal(readOnboardingCompleted(null), false);
  const throwingStorage = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(readOnboardingCompleted(throwingStorage), false);
  assert.doesNotThrow(() => writeOnboardingCompleted(throwingStorage, true));
});
