"use client";

import { useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { dur, ease, stagger } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";

const OFFSET_Y = 40;

/**
 * Fades its `[data-reveal]` children up as they enter (plan §5,
 * ScrollTrigger.batch, so blocks arriving together stagger). Re-measures
 * once images load (plan §10). Reduced motion: no animation.
 */
export function Reveal({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el || prefersReducedMotion()) return;
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", el);
      gsap.set(items, { opacity: 0, y: OFFSET_Y });
      ScrollTrigger.batch(items, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: dur.slow,
            ease: ease.out,
            stagger: stagger.pop,
            overwrite: true,
          }),
      });

      const imgs = Array.from(el.querySelectorAll("img")).filter(
        (i) => !i.complete,
      );
      let pending = imgs.length;
      const onLoad = () => {
        if (--pending === 0) ScrollTrigger.refresh();
      };
      imgs.forEach((i) => i.addEventListener("load", onLoad, { once: true }));
      return () => imgs.forEach((i) => i.removeEventListener("load", onLoad));
    },
    { scope: root },
  );

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
