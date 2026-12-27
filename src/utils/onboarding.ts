export const ONBOARDING_STORAGE_KEY = 'clean_studio_ios_onboarding_done';
export const ONBOARDING_STEP_COUNT = 4;

/**
 * Clamps an onboarding step index safely within [0, ONBOARDING_STEP_COUNT - 1].
 */
export function clampOnboardingStep(step: number): number {
  if (!Number.isFinite(step)) return 0;
  return Math.max(0, Math.min(ONBOARDING_STEP_COUNT - 1, Math.round(step)));
}

/**
 * Reads whether the user has already completed or skipped the onboarding flow.
 */
export function readOnboardingCompleted(
  storage: Pick<Storage, 'getItem'> | null | undefined
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists completion of the onboarding flow.
 */
export function writeOnboardingCompleted(
  storage: Pick<Storage, 'setItem'> | null | undefined,
  completed: boolean
): void {
  if (!storage) return;
  try {
    storage.setItem(ONBOARDING_STORAGE_KEY, completed ? 'true' : 'false');
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
