"use client";

import { useEffect, type ReactNode } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "@/lib/reduced-motion";

/**
 * Drives Lenis from GSAP's ticker so ScrollTrigger and Lenis share one frame
 * loop. Lenis is rebuilt when its options change, so this re-binds to the
 * current instance each time.
 */
function TickerSync() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;

    const update = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    ScrollTrigger.refresh();

    return () => {
      lenis.off("scroll", ScrollTrigger.update);
      gsap.ticker.remove(update);
    };
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();

  return (
    <ReactLenis
      root
      options={{
        autoRaf: false,
        // Reduced motion: keep Lenis (for stop/start scroll locking) but
        // scroll natively, with no easing.
        smoothWheel: !reduced,
        lerp: 0.1,
      }}
    >
      <TickerSync />
      {children}
    </ReactLenis>
  );
}
