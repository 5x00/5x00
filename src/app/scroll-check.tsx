"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

/** Page-progress bar scrubbed by ScrollTrigger. If Lenis and ScrollTrigger
 * are in sync, the bar moves smoothly with the eased scroll, without lagging. */
export function ScrollCheck() {
  const bar = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    gsap.fromTo(
      bar.current,
      { scaleX: 0 },
      {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
        },
      },
    );
  });

  return (
    <div
      ref={bar}
      aria-hidden
      className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-current"
    />
  );
}
