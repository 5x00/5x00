"use client";

import { useLenis } from "lenis/react";
import { gsap } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";

/**
 * `Back to top [↑]` (plan §4.6). Smooth through Lenis with the motion tokens;
 * instant with reduced motion.
 */
export function BackToTop({ className = "" }: { className?: string }) {
  const lenis = useLenis();

  const toTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const reduced = prefersReducedMotion();
    if (lenis && !reduced) {
      lenis.scrollTo(0, {
        duration: dur.scroll,
        easing: gsap.parseEase(ease.inOut),
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <a href="#top" onClick={toTop} className={className}>
      Back to top [↑]
    </a>
  );
}
