/**
 * Motion tokens (plan §2.5). Every GSAP tween uses these, never raw strings
 * or numbers. CSS mirrors live in globals.css (--motion-*).
 */
export const ease = {
  out: "expo.out",
  inOut: "expo.inOut",
  /** Image pops: scale with a slight overshoot. */
  pop: "back.out(1.6)",
  linear: "none",
} as const;

/** Durations in seconds (GSAP units). */
export const dur = {
  fast: 0.35,
  base: 0.6,
  slow: 0.9,
  /** Hairline draw-in on first paint. */
  lines: 0.6,
  /** Carrom reset and other long settles. */
  settle: 0.8,
} as const;

/** Stagger gaps in seconds. */
export const stagger = {
  chars: 0.02,
  pop: 0.12,
  rows: 0.04,
} as const;
