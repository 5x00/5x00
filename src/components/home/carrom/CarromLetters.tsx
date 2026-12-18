"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_DONE_EVENT } from "@/components/home/IntroSequence";
import { dur } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { CarromWorld, PHYS } from "./world";

const RESIZE_DEBOUNCE_MS = 200;

/**
 * Hover nudge (R7): resting the mouse on the first sentence for delayMs
 * flicks one letter as if it were pulled and released at this power. Once
 * per hover; leave the sentence to arm it again.
 */
const NUDGE = { delayMs: 2000, power: 0.25 } as const;

/**
 * Touch and pen pick a letter up by press-and-hold, so a swipe over the
 * statement still scrolls the page: hold still (within slopPx) for holdMs.
 */
const HOLD = { holdMs: 350, slopPx: 10 } as const;

/**
 * Carrom letters (plan §4.3). Rendered in an empty lander cell, where it
 * shows the "[↺] Reset" label once a letter has moved; the physics itself
 * runs on the statement's [data-glyph] spans (the whole text) inside #lander.
 *
 * Slingshot: press a letter (mouse) or press and hold it (touch, HOLD), drag
 * back, release. The aim line points the opposite way to the drag; a pull
 * under PHYS.cancelPx is just a click. Hover the statement for 2s and one
 * letter gets a small flick (NUDGE). Matter.js is imported only after the
 * intro finishes. Reduced motion: off.
 */
export function CarromLetters() {
  const [moved, setMoved] = useState(false);
  const world = useRef<CarromWorld | null>(null);
  const aim = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lander = document.getElementById("lander");
    const introRoot = lander?.closest<HTMLElement>("[data-intro]");
    if (!lander) return;

    let disposed = false;
    const teardown: Array<() => void> = [];

    const build = async () => {
      // Matter.js stays out of the initial bundle.
      const { default: Matter } = await import("matter-js");
      if (disposed) return;
      const chars = Array.from(
        lander.querySelectorAll<HTMLElement>("[data-glyph]"),
      );
      // Lander images that are actually shown at this breakpoint.
      const images = Array.from(
        document.querySelectorAll<HTMLElement>("[data-pop]"),
      ).filter((el) => el.getClientRects().length > 0);
      world.current = new CarromWorld(Matter, lander, chars, images);
    };

    const start = async () => {
      await build();
      if (disposed || !world.current) return;
      lander.dataset.carrom = "on";
      let size = { w: world.current.width, h: world.current.height };

      // ---- Slingshot input ---------------------------------------------
      let drag: {
        glyph: NonNullable<ReturnType<CarromWorld["glyphFor"]>>;
        pointerId: number;
        startX: number;
        startY: number;
        originX: number; // letter centre, client coords
        originY: number;
        pullX: number;
        pullY: number;
      } | null = null;

      const hideAim = () => {
        if (aim.current) aim.current.style.opacity = "0";
      };

      /** Aim line from the letter centre along the pull, with its power. */
      const showAim = (
        originX: number,
        originY: number,
        px: number,
        py: number,
        dist: number,
        power: number,
      ) => {
        const line = aim.current;
        if (!line) return;
        const angle = Math.atan2(py, px);
        line.style.opacity = "1";
        line.style.left = `${originX}px`;
        line.style.top = `${originY}px`;
        line.style.width = `${dist * 1.4}px`;
        line.style.transform = `rotate(${angle}rad)`;
        if (readout.current) {
          readout.current.textContent = `[ ${Math.round(power * 100)}% ]`;
          // Keep the label upright whatever the line's angle.
          readout.current.style.transform = `rotate(${-angle}rad)`;
        }
      };

      const begin = (
        w: CarromWorld,
        el: HTMLElement,
        glyph: NonNullable<ReturnType<CarromWorld["glyphFor"]>>,
        pointerId: number,
        x: number,
        y: number,
      ) => {
        cancelNudge();
        try {
          el.setPointerCapture(pointerId);
        } catch {
          // The pointer is already gone: nothing to drag.
          return;
        }
        w.grab(glyph);
        const box = lander.getBoundingClientRect();
        drag = {
          glyph,
          pointerId,
          startX: x,
          startY: y,
          originX: box.left + glyph.body.position.x,
          originY: box.top + glyph.body.position.y,
          pullX: 0,
          pullY: 0,
        };
        document.documentElement.dataset.carromDrag = "";
      };

      // Touch / pen press waiting for HOLD.holdMs before it picks a letter up.
      let hold: {
        pointerId: number;
        x0: number;
        y0: number;
        x: number;
        y: number;
        timer: ReturnType<typeof setTimeout>;
      } | null = null;

      const cancelHold = () => {
        if (hold) clearTimeout(hold.timer);
        hold = null;
      };

      const onDown = (e: PointerEvent) => {
        const w = world.current;
        if (!w || w.isResetting || drag || hold || e.button !== 0) return;
        const el = (e.target as Element | null)?.closest<HTMLElement>(
          "[data-glyph]",
        );
        const glyph = w.glyphFor(el ?? null);
        if (!el || !glyph) return;

        if (e.pointerType === "mouse") {
          e.preventDefault();
          begin(w, el, glyph, e.pointerId, e.clientX, e.clientY);
          return;
        }

        // Touch: leave the press alone (it may become a scroll) until held.
        const { pointerId } = e;
        hold = {
          pointerId,
          x0: e.clientX,
          y0: e.clientY,
          x: e.clientX,
          y: e.clientY,
          timer: setTimeout(() => {
            const h = hold;
            hold = null;
            const now = world.current;
            if (!h || !now || now !== w || now.isResetting || drag) return;
            begin(now, el, glyph, pointerId, h.x, h.y);
          }, HOLD.holdMs),
        };
      };

      // Once a touch has picked a letter up, its moves drag the letter
      // instead of scrolling the page (touch-action is left on auto).
      const onTouchMove = (e: TouchEvent) => {
        if (drag && e.cancelable) e.preventDefault();
      };

      // Long-press menus / selection callouts while holding or dragging.
      const onContextMenu = (e: Event) => {
        if (hold || drag) e.preventDefault();
      };

      const onMove = (e: PointerEvent) => {
        if (hold && e.pointerId === hold.pointerId) {
          hold.x = e.clientX;
          hold.y = e.clientY;
          if (Math.hypot(e.clientX - hold.x0, e.clientY - hold.y0) > HOLD.slopPx)
            cancelHold(); // a swipe: let it scroll
          return;
        }
        const w = world.current;
        if (!drag || !w || e.pointerId !== drag.pointerId) return;
        // Pull = opposite of the drag, clamped.
        let px = drag.startX - e.clientX;
        let py = drag.startY - e.clientY;
        const len = Math.hypot(px, py);
        const max = w.maxPull;
        if (len > max) {
          px = (px / len) * max;
          py = (py / len) * max;
        }
        drag.pullX = px;
        drag.pullY = py;
        const dist = Math.min(len, max);
        const power = dist / max;

        if (dist < PHYS.cancelPx) {
          hideAim();
          return;
        }
        showAim(drag.originX, drag.originY, px, py, dist, power);
      };

      // ---- Hover nudge (R7) ---------------------------------------------
      let hoverTimer: ReturnType<typeof setTimeout> | undefined;
      let releaseTimer: ReturnType<typeof setTimeout> | undefined;
      let nudged = false;
      let cursor = { x: 0, y: 0 };

      const cancelNudge = () => {
        clearTimeout(hoverTimer);
        hoverTimer = undefined;
      };

      const nudge = () => {
        hoverTimer = undefined;
        const w = world.current;
        if (!w || w.isResetting || drag) return;
        nudged = true;
        // The letter under the cursor, else the nearest one.
        const box = lander.getBoundingClientRect();
        const under = document
          .elementFromPoint(cursor.x, cursor.y)
          ?.closest("[data-glyph]");
        const glyph =
          w.glyphFor(under ?? null) ??
          w.nearestGlyph(cursor.x - box.left, cursor.y - box.top);
        if (!glyph) return;
        const cx = box.left + glyph.body.position.x;
        const cy = box.top + glyph.body.position.y;
        // Push away from the cursor; straight under it, any direction.
        let dx = cx - cursor.x;
        let dy = cy - cursor.y;
        if (Math.hypot(dx, dy) < 4) {
          const a = Math.random() * Math.PI * 2;
          dx = Math.cos(a);
          dy = Math.sin(a);
        }
        const len = Math.hypot(dx, dy);
        const dist = w.maxPull * NUDGE.power;
        // Emulate the slingshot: grab, show the pull, release.
        w.grab(glyph);
        showAim(
          cx,
          cy,
          (dx / len) * dist,
          (dy / len) * dist,
          dist,
          NUDGE.power,
        );
        releaseTimer = setTimeout(() => {
          hideAim();
          if (drag || world.current !== w) return;
          w.release(glyph);
          w.shoot(glyph, dx, dy, NUDGE.power);
          setMoved(true);
        }, dur.fast * 1000);
      };

      const onHover = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || drag) return;
        cursor = { x: e.clientX, y: e.clientY };
        const over = !!(e.target as Element | null)?.closest?.(
          "[data-statement] [data-text]",
        );
        if (!over) {
          cancelNudge();
          nudged = false;
          return;
        }
        if (!nudged && !hoverTimer)
          hoverTimer = setTimeout(nudge, NUDGE.delayMs);
      };

      const onLeave = () => {
        cancelNudge();
        nudged = false;
      };

      const onUp = (e: PointerEvent) => {
        if (hold && e.pointerId === hold.pointerId) {
          cancelHold(); // a tap or a scroll, not a hold
          return;
        }
        const w = world.current;
        if (!drag || !w || e.pointerId !== drag.pointerId) return;
        const { glyph, pullX, pullY } = drag;
        drag = null;
        delete document.documentElement.dataset.carromDrag;
        hideAim();
        w.release(glyph);
        const dist = Math.hypot(pullX, pullY);
        if (e.type === "pointercancel" || dist < PHYS.cancelPx) return;
        w.shoot(glyph, pullX, pullY, dist / w.maxPull);
        setMoved(true);
      };

      lander.addEventListener("pointerdown", onDown);
      lander.addEventListener("pointermove", onMove);
      lander.addEventListener("pointerup", onUp);
      lander.addEventListener("pointercancel", onUp);
      lander.addEventListener("pointermove", onHover, { passive: true });
      lander.addEventListener("pointerleave", onLeave);
      lander.addEventListener("touchmove", onTouchMove, { passive: false });
      lander.addEventListener("contextmenu", onContextMenu);
      teardown.push(() => {
        lander.removeEventListener("pointermove", onHover);
        lander.removeEventListener("pointerleave", onLeave);
        lander.removeEventListener("touchmove", onTouchMove);
        lander.removeEventListener("contextmenu", onContextMenu);
        cancelHold();
        cancelNudge();
        clearTimeout(releaseTimer);
        lander.removeEventListener("pointerdown", onDown);
        lander.removeEventListener("pointermove", onMove);
        lander.removeEventListener("pointerup", onUp);
        lander.removeEventListener("pointercancel", onUp);
      });

      // ---- Pause off-screen ---------------------------------------------
      const io = new IntersectionObserver(([entry]) =>
        world.current?.setVisible(entry.isIntersecting),
      );
      io.observe(lander);
      teardown.push(() => io.disconnect());

      // ---- Rebuild when the lander actually changes size ------------------
      let timer: ReturnType<typeof setTimeout> | undefined;
      const ro = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          const r = lander.getBoundingClientRect();
          if (Math.abs(r.width - size.w) < 1 && Math.abs(r.height - size.h) < 1)
            return;
          world.current?.destroy(); // instant reset to the laid-out text
          world.current = null;
          setMoved(false);
          await build();
          // TS narrowed world.current to null above; re-read it after the await.
          const rebuilt = world.current as CarromWorld | null;
          if (rebuilt) size = { w: rebuilt.width, h: rebuilt.height };
        }, RESIZE_DEBOUNCE_MS);
      });
      ro.observe(lander);
      teardown.push(() => {
        ro.disconnect();
        clearTimeout(timer);
      });
    };

    const onIntroDone = () => void start();
    if (introRoot?.dataset.intro === "done") void start();
    else window.addEventListener(INTRO_DONE_EVENT, onIntroDone, { once: true });

    return () => {
      disposed = true;
      window.removeEventListener(INTRO_DONE_EVENT, onIntroDone);
      teardown.forEach((fn) => fn());
      world.current?.destroy();
      world.current = null;
      delete lander.dataset.carrom;
      delete document.documentElement.dataset.carromDrag;
    };
  }, []);

  const reset = () => {
    world.current?.resetAnimated(() => setMoved(false));
  };

  return (
    <>
      {moved && (
        <button
          type="button"
          onClick={reset}
          className="cursor-pointer underline-offset-4 hover:underline focus-visible:underline"
        >
          [↺] Reset
        </button>
      )}
      {/* Aim line: fixed to the viewport while dragging (the page can't
          scroll mid-drag). Rotates around its left end, the letter centre. */}
      <div
        ref={aim}
        aria-hidden
        className="pointer-events-none fixed z-40 h-px origin-left bg-ink opacity-0"
      >
        <span
          ref={readout}
          className="absolute top-2 right-0 translate-x-1/2 text-label whitespace-nowrap"
        />
      </div>
    </>
  );
}
