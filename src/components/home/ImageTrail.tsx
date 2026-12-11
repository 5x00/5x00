"use client";

import { useRef } from "react";
import { INTRO_DONE_EVENT } from "@/components/home/IntroSequence";
import { IMAGE_RADIUS } from "@/lib/board";
import { gsap, useGSAP } from "@/lib/gsap";
import { dur, ease, trail } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";

/** Trail tuning (R6). */
const TRAIL = {
  /** Cursor travel (px) between two spawned images. */
  spacing: 90,
  /** Most images on screen at once; the oldest goes first past this. */
  max: 12,
  /** Image size: share of the viewport's shorter side, clamped in px. */
  size: 0.2,
  minPx: 110,
  maxPx: 240,
  /** Random tilt either way, in degrees. */
  tilt: 6,
  /** Starting scale of the pop-in. */
  from: 0.6,
} as const;

/**
 * Hover trail on the lander's empty right side (R6; on phones the band above
 * the statement). Moving the mouse over the area drops the next image under
 * the cursor every TRAIL.spacing px; each pops in, holds and slowly fades
 * out, then is removed. Touch: one image per tap. Reduced motion: images
 * only fade (no scale, no tilt). Starts after the intro.
 *
 * Two layers: the hit area (where spawning is allowed) and a full-lander
 * paint layer (so images near the area's edge are not clipped). Both sit
 * under the text; the area is tested by rect on the lander's pointer
 * events, so text over it (the location) doesn't break the trail.
 */
export function ImageTrail({ images }: { images: string[] }) {
  const paint = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const layer = paint.current;
      const zone = area.current;
      const lander = document.getElementById("lander");
      if (!layer || !zone || !lander || images.length === 0) return;

      const reduced = prefersReducedMotion();
      const live: HTMLImageElement[] = [];
      let next = 0;
      let last: { x: number; y: number } | null = null;
      let teardown: (() => void) | undefined;

      const remove = (img: HTMLImageElement) => {
        gsap.killTweensOf(img);
        img.remove();
        const i = live.indexOf(img);
        if (i >= 0) live.splice(i, 1);
      };

      const spawn = (clientX: number, clientY: number) => {
        const box = layer.getBoundingClientRect();
        const size = Math.min(
          TRAIL.maxPx,
          Math.max(
            TRAIL.minPx,
            Math.min(window.innerWidth, window.innerHeight) * TRAIL.size,
          ),
        );
        const img = document.createElement("img");
        img.src = images[next];
        next = (next + 1) % images.length;
        img.alt = "";
        img.decoding = "async";
        img.draggable = false;
        Object.assign(img.style, {
          position: "absolute",
          left: `${clientX - box.left - size / 2}px`,
          top: `${clientY - box.top - size / 2}px`,
          width: `${size}px`,
          height: `${size}px`,
          objectFit: "cover",
          borderRadius: IMAGE_RADIUS,
          userSelect: "none",
        });
        layer.appendChild(img);
        live.push(img);
        if (live.length > TRAIL.max) remove(live[0]);

        const rotation = reduced
          ? 0
          : gsap.utils.random(-TRAIL.tilt, TRAIL.tilt);
        gsap
          .timeline({ onComplete: () => remove(img) })
          .fromTo(
            img,
            { opacity: 0, scale: reduced ? 1 : TRAIL.from, rotation },
            { opacity: 1, scale: 1, duration: dur.fast, ease: ease.out },
          )
          .to(img, {
            opacity: 0,
            duration: trail.fade,
            ease: ease.linear,
            delay: trail.hold,
          });
      };

      const inZone = (x: number, y: number) => {
        const r = zone.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        if (!inZone(e.clientX, e.clientY)) {
          last = null;
          return;
        }
        if (
          last &&
          Math.hypot(e.clientX - last.x, e.clientY - last.y) < TRAIL.spacing
        )
          return;
        last = { x: e.clientX, y: e.clientY };
        spawn(e.clientX, e.clientY);
      };

      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== "touch" || !inZone(e.clientX, e.clientY)) return;
        // Taps on links or letters keep their own meaning.
        if ((e.target as Element).closest("a, button, [data-char]")) return;
        spawn(e.clientX, e.clientY);
      };

      const onLeave = () => (last = null);

      const start = () => {
        // Warm the cache so the first images don't pop in empty.
        images.forEach((src) => {
          const pre = new Image();
          pre.decoding = "async";
          pre.src = src;
        });
        lander.addEventListener("pointermove", onMove, { passive: true });
        lander.addEventListener("pointerdown", onDown, { passive: true });
        lander.addEventListener("pointerleave", onLeave);
        teardown = () => {
          lander.removeEventListener("pointermove", onMove);
          lander.removeEventListener("pointerdown", onDown);
          lander.removeEventListener("pointerleave", onLeave);
          [...live].forEach(remove);
        };
      };

      const introRoot = lander.closest<HTMLElement>("[data-intro]");
      if (!introRoot || introRoot.dataset.intro === "done") start();
      else window.addEventListener(INTRO_DONE_EVENT, start, { once: true });

      return () => {
        window.removeEventListener(INTRO_DONE_EVENT, start);
        teardown?.();
      };
    },
    { dependencies: [images] },
  );

  return (
    <>
      <div
        ref={paint}
        aria-hidden
        data-trail
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      />
      <div
        ref={area}
        aria-hidden
        data-trail-area
        className="pointer-events-none absolute max-lg:inset-x-0 max-lg:top-0 max-lg:h-[30svh] lg:inset-y-0 lg:right-0 lg:w-[44vw]"
      />
    </>
  );
}
