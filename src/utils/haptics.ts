export type HapticStyle = 'light' | 'selection' | 'confirm' | 'success';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 8,
  selection: 10,
  confirm: [10, 28, 12],
  success: [12, 36, 18, 44, 24],
};

/**
 * Returns the Vibration API pattern for a given haptic preset.
 */
export function getHapticPattern(style: HapticStyle): number | number[] {
  return HAPTIC_PATTERNS[style];
}

/**
 * Triggers subtle haptic feedback where supported without ever throwing.
 */
export function triggerHaptic(style: HapticStyle = 'light', reducedMotion = false): boolean {
  if (reducedMotion) return false;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      return navigator.vibrate(getHapticPattern(style));
    }
  } catch {
    // Gracefully ignore in browsers/contexts without haptic support
  }
  return false;
}
