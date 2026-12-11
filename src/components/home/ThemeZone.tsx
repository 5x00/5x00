"use client";

import { useRef, type ReactNode } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Theme flow (plan §2.3, open decision #2): while this zone covers the middle
 * of the viewport, <body> gets data-theme="dark" and the board colours swap
 * (CSS transition over --motion-theme, instant with reduced motion). Leaving
 * it in either direction returns to the light board.
 *
 * Home wraps Selected Works (and, from 3.2, the All Works list) in one zone.
 */
export function ThemeZone({
  theme = "dark",
  children,
  className,
}: {
  theme?: "dark";
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const body = document.body;
      const apply = (on: boolean) => {
        if (on) body.dataset.theme = theme;
        else if (body.dataset.theme === theme) delete body.dataset.theme;
      };
      // Created after any pins inside (child effects run first), so its
      // start/end include their pin spacing.
      ScrollTrigger.create({
        trigger: ref.current,
        start: "top 50%",
        end: "bottom 50%",
        onToggle: (self) => apply(self.isActive),
      });
      return () => apply(false);
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
