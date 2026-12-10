"use client";

import { useEffect, useRef, useState } from "react";
import { INTRO_DONE_EVENT } from "@/components/home/IntroSequence";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { CarromWorld, PHYS } from "./world";

const RESIZE_DEBOUNCE_MS = 200;

/**
 * Carrom letters (plan §4.3). Rendered in an empty lander cell, where it
 * shows the "(↺) Reset" label once a letter has moved; the physics itself
 * runs on the headline's [data-char] spans inside #lander.
 *
 * Slingshot: press a letter, drag back, release. The aim line points the
 * opposite way to the drag; a pull under PHYS.cancelPx is just a click.
 * Matter.js is imported only after the intro finishes. Reduced motion: off.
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
        lander.querySelectorAll<HTMLElement>("[data-char]"),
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

      const onDown = (e: PointerEvent) => {
        const w = world.current;
        if (!w || w.isResetting || drag) return;
        const el = (e.target as Element | null)?.closest("[data-char]");
        const glyph = w.glyphFor(el ?? null);
        if (!el || !glyph) return;
        e.preventDefault();
        (el as HTMLElement).setPointerCapture(e.pointerId);
        w.grab(glyph);
        const box = lander.getBoundingClientRect();
        drag = {
          glyph,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originX: box.left + glyph.body.position.x,
          originY: box.top + glyph.body.position.y,
          pullX: 0,
          pullY: 0,
        };
        document.documentElement.dataset.carromDrag = "";
      };

      const onMove = (e: PointerEvent) => {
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

        const line = aim.current;
        if (!line) return;
        if (dist < PHYS.cancelPx) {
          hideAim();
          return;
        }
        const length = dist * 1.4;
        line.style.opacity = "1";
        line.style.left = `${drag.originX}px`;
        line.style.top = `${drag.originY}px`;
        line.style.width = `${length}px`;
        line.style.transform = `rotate(${Math.atan2(py, px)}rad)`;
        if (readout.current) {
          readout.current.textContent = `( ${Math.round(power * 100)}% )`;
          // Keep the label upright whatever the line's angle.
          readout.current.style.transform = `rotate(${-Math.atan2(py, px)}rad)`;
        }
      };

      const onUp = (e: PointerEvent) => {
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
      teardown.push(() => {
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
          (↺) Reset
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
