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
    /** Soft spring for panels that rise/ settle */
    spring: { dampling: 22, stiffness: 220, mass: 1},
    press: {
        /** Apple HIG suggests 0.85-0.9 */
        opacity: 0.88,
        scale: 0.98,
    },
} as const;
