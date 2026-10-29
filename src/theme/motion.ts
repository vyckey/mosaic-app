/**
 * Motion tokens - one place for durations, spring and press feedback so
 * sheet / dialog / pressable animations stay consistent.
 */
export const motion = {
  duration: {
    /** Press feedback, small state changes */
    fast: 150,
    /** Overlay fade, sheet slide */
    base: 250,
  },
  /**
   * Soft spring for panels that rise/ settle.
   *
   * `damping` is critical damping for the stiffness/mass pair
   * (2·√(stiffness·mass) = 2·√220 ≈ 29.7), i.e. damping ratio ζ = 1: the
   * panel decelerates into place without ever crossing it. The previous
   * value (22) gave ζ ≈ 0.74, which let a full-height sheet overshoot by
   * ~3% of its own height (~40px) and bounce back — visible as the sheet
   * jumping on open.
   */
  spring: { damping: 29.7, stiffness: 220, mass: 1 },
  press: {
    /** Apple HIG suggests 0.85-0.9 */
    opacity: 0.88,
    scale: 0.98,
  },
} as const;
