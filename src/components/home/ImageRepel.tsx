"use client";

import { useRef } from "react";
import { INTRO_DONE_EVENT } from "@/components/home/IntroSequence";
import { gsap, useGSAP } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";

/** Strength of the effect (R5). Distances in px, scale as a factor. */
const REPEL = {
  /** Cursor influence radius, as a share of the viewport's shorter side. */
  radius: 0.45,
  /** Max push away from the cursor. */
  push: 70,
  /** Max extra scale when the cursor is on the image. */
  grow: 0.14,
} as const;

/**
 * The lander's background images move away from the cursor and grow as it
 * approaches (R5). Pointer devices with motion only; starts after the intro
 * (which owns the images' transforms until then) and idles while the lander
 * is off-screen. Renders nothing.
 *
 * Image centres come from offsetLeft/Top (layout, unaffected by the effect's
 * own transforms) plus one layer rect per move, so it never reads its output.
 */
export function ImageRepel() {
  const anchor = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const media = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    if (!media.matches) return;
    const layer =
      anchor.current?.parentElement?.querySelector<HTMLElement>(
        "[data-board-layer]",
      );
    const lander = document.getElementById("lander");
    if (!layer || !lander) return;

    let teardown: (() => void) | undefined;

    const start = () => {
      const boxes = Array.from(
        layer.querySelectorAll<HTMLElement>("[data-board-image]"),
      ).filter((el) => el.getClientRects().length > 0);
      const movers = boxes.map((el) => ({
        el,
        x: gsap.quickTo(el, "x", { duration: dur.base, ease: ease.out }),
        y: gsap.quickTo(el, "y", { duration: dur.base, ease: ease.out }),
        // quickTo needs real properties, not the "scale" shorthand.
        sx: gsap.quickTo(el, "scaleX", { duration: dur.base, ease: ease.out }),
        sy: gsap.quickTo(el, "scaleY", { duration: dur.base, ease: ease.out }),
      }));

      let visible = true;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) relax();
      });
      io.observe(lander);

      const relax = () =>
        movers.forEach((m) => {
          m.x(0);
          m.y(0);
          m.sx(1);
          m.sy(1);
        });

      const onMove = (e: PointerEvent) => {
        if (!visible || e.pointerType !== "mouse") return;
        const origin = layer.getBoundingClientRect();
        const radius =
          Math.min(window.innerWidth, window.innerHeight) * REPEL.radius;
        for (const m of movers) {
          const cx = origin.left + m.el.offsetLeft + m.el.offsetWidth / 2;
          const cy = origin.top + m.el.offsetTop + m.el.offsetHeight / 2;
          const dx = cx - e.clientX;
          const dy = cy - e.clientY;
          const d = Math.hypot(dx, dy) || 1;
          const t = Math.max(0, 1 - d / radius);
          const k = t * t * (3 - 2 * t); // smoothstep
          m.x((dx / d) * REPEL.push * k);
          m.y((dy / d) * REPEL.push * k);
          m.sx(1 + REPEL.grow * k);
          m.sy(1 + REPEL.grow * k);
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", relax);
      teardown = () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", relax);
        io.disconnect();
        gsap.set(boxes, { clearProps: "x,y,scaleX,scaleY" });
      };
    };

    const introRoot = lander.closest<HTMLElement>("[data-intro]");
    if (introRoot?.dataset.intro === "done") start();
    else window.addEventListener(INTRO_DONE_EVENT, start, { once: true });

    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, start);
      teardown?.();
    };
  });

  return <span ref={anchor} hidden />;
}
