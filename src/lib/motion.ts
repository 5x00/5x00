/**
 * Motion tokens (plan §2.5). Every GSAP tween uses these, never raw strings
 * or numbers. CSS mirrors live in globals.css (--motion-*).
 */
export const ease = {
  out: "expo.out",
  inOut: "expo.inOut",
  /** Image pops: scale with a slight overshoot. */
  pop: "back.out(1.6)",
  /** Gentle settle, for slower reveals (image trail). */
  soft: "power3.out",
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
  /** Long programmatic page scrolls (Back to top). */
  scroll: 1.6,
} as const;

/** Stagger gaps in seconds. */
export const stagger = {
  chars: 0.02,
  pop: 0.12,
  rows: 0.04,
} as const;

/**
 * Lander image trail (R6, R7): each image eases in, holds, then the images
 * fade out one by one, oldest first.
 */
export const trail = {
  appear: 0.9,
  hold: 0.6,
  fade: 0.9,
  /** Time between two images starting to fade. */
  gap: 0.18,
} as const;

/** Footer face (FaceMark): eyelid close/open, and the random gap between blinks. */
export const blink = {
  close: 0.07,
  open: 0.16,
  minGap: 2.5,
  maxGap: 6,
} as const;

/** Intro loader timing (plan §4.2), in seconds. */
export const intro = {
  /** Shortest full sequence, so it never flashes. */
  min: 1.2,
  /** Hard cap: past this, show whatever is ready and move on. */
  cap: 4,
  /** Spread of the headline character stagger (≈0.9s total with dur.base). */
  headlineStagger: 0.3,
  /** Repeat visit in the same session. */
  short: 0.5,
  /** prefers-reduced-motion: one plain fade. */
  reduced: 0.3,
} as const;
