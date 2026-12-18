"use client";

import { useRef } from "react";
import { INTRO_DONE_EVENT } from "@/components/home/IntroSequence";
import { IMAGE_RADIUS } from "@/lib/board";
import { gsap, useGSAP } from "@/lib/gsap";
import { dur, ease, trail } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";

/** Trail tuning (R6, R7). */
const TRAIL = {
  /** Cursor travel (px) between two spawned images. */
  spacing: 90,
  /** Images waiting to fade; past this the oldest go at once (quickly). */
  max: 12,
  /** Base image size: share of the viewport's shorter side, clamped in px. */
  size: 0.2,
  minPx: 110,
  maxPx: 240,
  /**
   * Mouse speed grows the images (and their spacing): at `slow` px/ms or
   * less they are the base size, at `fast` or more `max` times it. Speed is
   * smoothed over pointer events (`smooth` = weight of each new sample).
   */
  speed: { slow: 0.3, fast: 2.5, max: 1.8, smooth: 0.25 },
  /** Random tilt either way, in degrees. */
  tilt: 6,
  /** Starting scale of the pop-in. */
  from: 0.75,
} as const;

/**
 * Text on the lander, where no images spawn (R7): short texts and controls
 * by element, the statement by its line boxes (so the space beside its last
 * line still counts as empty), padded by LINE_PAD px.
 */
const TEXT = "p:not([data-statement]), h1, a, button, li, [data-glyph]";
const LINE_PAD = 10;

/**
 * Right side only (R8): images spawn right of the lander's middle or of the
 * statement's widest line, whichever is further right, plus SIDE_GAP px,
 * and never reach left of it. Skipped when that leaves less than MIN_ROOM
 * base image sizes of room (phones, where the statement spans the screen).
 */
const SIDE_GAP = 32;
const MIN_ROOM = 1.5;

type Item = { img: HTMLImageElement; readyAt: number };

/**
 * Hover trail over the lander's empty space (R6; R7: the whole lander
 * except text). Moving the mouse drops the next image under the cursor every
 * TRAIL.spacing px; each eases in (trail.appear), holds, then the images fade
 * out one by one, oldest first, trail.gap apart. Faster mouse movement spawns
 * bigger images, further apart (TRAIL.speed). Right side only (MIN_ROOM's
 * comment). Touch: one image per tap.
 * Reduced motion: opacity only (no scale, no tilt). Starts after the intro.
 */
export function ImageTrail({ images }: { images: string[] }) {
  const paint = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const layer = paint.current;
      const lander = document.getElementById("lander");
      if (!layer || !lander || images.length === 0) return;

      const reduced = prefersReducedMotion();
      const now = () => performance.now() / 1000;
      const queue: Item[] = []; // shown, waiting for their turn to fade
      const all = new Set<HTMLImageElement>();
      let next = 0;
      let last: { x: number; y: number } | null = null;
      let lastFadeAt = -Infinity;
      let timer: gsap.core.Tween | undefined;
      let teardown: (() => void) | undefined;

      const remove = (img: HTMLImageElement) => {
        gsap.killTweensOf(img);
        img.remove();
        all.delete(img);
      };

      const fade = (img: HTMLImageElement, duration: number) =>
        gsap.to(img, {
          opacity: 0,
          duration,
          ease: ease.linear,
          overwrite: true,
          onComplete: () => remove(img),
        });

      // Fade the queue head when it has held long enough and the previous
      // fade started trail.gap ago; over the cap, clear the backlog quickly.
      const pump = () => {
        timer?.kill();
        timer = undefined;
        while (queue.length > TRAIL.max) fade(queue.shift()!.img, dur.fast);
        const head = queue[0];
        if (!head) return;
        const wait = Math.max(head.readyAt, lastFadeAt + trail.gap) - now();
        if (wait > 0) {
          timer = gsap.delayedCall(wait, pump);
          return;
        }
        queue.shift();
        lastFadeAt = now();
        fade(head.img, trail.fade);
        pump();
      };

      // Smoothed pointer speed (px/ms) → size multiplier, 1 … TRAIL.speed.max.
      let speed = 0;
      let sample: { x: number; y: number; t: number } | null = null;
      const track = (e: PointerEvent) => {
        if (sample) {
          const dt = Math.max(1, e.timeStamp - sample.t);
          const v = Math.hypot(e.clientX - sample.x, e.clientY - sample.y) / dt;
          speed += (v - speed) * TRAIL.speed.smooth;
        }
        sample = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      };
      const growth = () => {
        const { slow, fast, max } = TRAIL.speed;
        return 1 + (max - 1) * gsap.utils.clamp(0, 1, (speed - slow) / (fast - slow));
      };

      const baseSize = () =>
        Math.min(
          TRAIL.maxPx,
          Math.max(
            TRAIL.minPx,
            Math.min(window.innerWidth, window.innerHeight) * TRAIL.size,
          ),
        );

      const lines = lander.querySelector("[data-statement] [data-text]");

      // Left bound of the spawn area (viewport px), or -Infinity for none.
      const leftBound = () => {
        const l = lander.getBoundingClientRect();
        let edge = l.left + l.width / 2;
        if (lines)
          for (const r of lines.getClientRects())
            edge = Math.max(edge, r.right);
        edge += SIDE_GAP;
        return l.right - edge >= baseSize() * MIN_ROOM ? edge : -Infinity;
      };

      const spawn = (
        clientX: number,
        clientY: number,
        scale = 1,
        bound = -Infinity,
      ) => {
        const box = layer.getBoundingClientRect();
        const size = baseSize() * scale;
        const x = Math.max(clientX - size / 2, bound);
        const img = document.createElement("img");
        img.src = images[next];
        next = (next + 1) % images.length;
        img.alt = "";
        img.decoding = "async";
        img.draggable = false;
        Object.assign(img.style, {
          position: "absolute",
          left: `${x - box.left}px`,
          top: `${clientY - box.top - size / 2}px`,
          width: `${size}px`,
          height: `${size}px`,
          objectFit: "cover",
          borderRadius: IMAGE_RADIUS,
          userSelect: "none",
        });
        layer.appendChild(img);
        all.add(img);

        const rotation = reduced
          ? 0
          : gsap.utils.random(-TRAIL.tilt, TRAIL.tilt);
        gsap.fromTo(
          img,
          { opacity: 0, scale: reduced ? 1 : TRAIL.from, rotation },
          { opacity: 1, scale: 1, duration: trail.appear, ease: ease.soft },
        );
        queue.push({ img, readyAt: now() + trail.appear + trail.hold });
        pump();
      };

      const onText = (e: PointerEvent) => {
        if (e.target !== lander && (e.target as Element).closest?.(TEXT))
          return true;
        if (!lines) return false;
        for (const r of lines.getClientRects()) {
          if (
            e.clientX >= r.left - LINE_PAD &&
            e.clientX <= r.right + LINE_PAD &&
            e.clientY >= r.top - LINE_PAD &&
            e.clientY <= r.bottom + LINE_PAD
          )
            return true;
        }
        return false;
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        track(e);
        if ("carromDrag" in document.documentElement.dataset) return;
        if (onText(e)) return;
        const bound = leftBound();
        if (e.clientX < bound) return;
        const scale = growth();
        if (
          last &&
          Math.hypot(e.clientX - last.x, e.clientY - last.y) <
            TRAIL.spacing * scale
        )
          return;
        last = { x: e.clientX, y: e.clientY };
        spawn(e.clientX, e.clientY, scale, bound);
      };

      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== "touch" || onText(e)) return;
        const bound = leftBound();
        if (e.clientX < bound) return;
        spawn(e.clientX, e.clientY, 1, bound);
      };

      const onLeave = () => {
        last = null;
        sample = null;
        speed = 0;
      };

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
          timer?.kill();
          queue.length = 0;
          [...all].forEach(remove);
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
    <div
      ref={paint}
      aria-hidden
      data-trail
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    />
  );
}
