"use client";

import { usePathname } from "next/navigation";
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

/** Last scroll position of each path in this tab (for Back / Forward). */
const saved = new Map<string, number>();
let popped = false;
let restoring = false;

/**
 * Scroll on route change (plan §5). With cacheComponents the page you leave
 * stays in the DOM, hidden, but the window scroll isn't restored on Back,
 * so this does it:
 *
 *   - every scroll is saved for the current URL path (not while a
 *     Back / Forward is being restored, so the old page can't overwrite it);
 *   - Back / Forward (popstate): Lenis stops at once (an unfinished smooth
 *     scroll would otherwise keep writing the old page's position); once
 *     the page is shown and its pins are rebuilt (two frames, then a
 *     ScrollTrigger refresh), jump to the saved position and restart it;
 *   - a normal navigation keeps Next's scroll (the top).
 *
 * Either way Lenis is snapped to the result, so it doesn't ease from the
 * old page's position.
 */
function RouteSync() {
  const lenis = useLenis();
  const pathname = usePathname();

  useEffect(() => {
    const onPop = () => {
      popped = true;
      restoring = true;
      lenis?.stop();
    };
    const onScroll = () => {
      if (!restoring) saved.set(window.location.pathname, window.scrollY);
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("scroll", onScroll);
    };
  }, [lenis]);

  useEffect(() => {
    if (!lenis) return;
    const target = popped ? saved.get(pathname) : undefined;
    popped = false;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => {
        lenis.resize();
        ScrollTrigger.refresh();
        const y = target ?? window.scrollY;
        window.scrollTo(0, y);
        lenis.scrollTo(y, { immediate: true, force: true });
        lenis.start();
        restoring = false;
      });
    });
    return () => cancelAnimationFrame(id);
  }, [lenis, pathname]);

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
      <RouteSync />
      {children}
    </ReactLenis>
  );
}
