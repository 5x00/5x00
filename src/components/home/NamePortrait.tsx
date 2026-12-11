"use client";

import { Image } from "next-sanity/image";
import { useRef } from "react";
import { IMAGE_RADIUS } from "@/lib/board";
import { gsap, useGSAP } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import type { SanityImage } from "@/sanity/lib/types";

/** Hidden state: a little lower and smaller than shown. */
const HIDDEN = { yPercent: 6, scale: 0.96 } as const;

/**
 * The portrait in the lander's bottom-right corner, shown only while the
 * pointer is over the name in the statement (the `[data-name]` words that
 * Statement marks). Pointer devices at lg and up; the image is display:none
 * below lg, so it doesn't load there. Decorative (aria-hidden): the portrait
 * is not information the page otherwise lacks.
 *
 * Shows with a short rise and scale (dur.base, ease.out), hides faster
 * (dur.fast). Reduced motion: opacity only.
 */
export function NamePortrait({ image }: { image: SanityImage }) {
  const box = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const el = box.current;
    const lander = document.getElementById("lander");
    if (!el || !lander) return;
    if (!window.matchMedia("(hover: hover)").matches) return;

    const reduced = prefersReducedMotion();
    gsap.set(el, reduced ? { autoAlpha: 0 } : { autoAlpha: 0, ...HIDDEN });

    let shown = false;
    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      gsap.to(el, {
        autoAlpha: on ? 1 : 0,
        ...(reduced ? {} : on ? { yPercent: 0, scale: 1 } : HIDDEN),
        duration: on ? dur.base : dur.fast,
        ease: ease.out,
        overwrite: true,
      });
    };

    // pointerover fires on every element entered, so moving off the name
    // onto anything else (or between its letters) updates the state.
    const onOver = (e: PointerEvent) =>
      show(
        e.pointerType !== "touch" &&
          !!(e.target as Element).closest?.("[data-name]"),
      );
    const onLeave = () => show(false);
    lander.addEventListener("pointerover", onOver);
    lander.addEventListener("pointerleave", onLeave);
    return () => {
      lander.removeEventListener("pointerover", onOver);
      lander.removeEventListener("pointerleave", onLeave);
    };
  });

  return (
    <div
      ref={box}
      aria-hidden
      className="pointer-events-none invisible absolute right-(--board-gutter) bottom-(--board-gutter) z-20 hidden aspect-[3/4] w-[min(18vw,300px)] origin-bottom-right overflow-hidden bg-surface opacity-0 lg:block"
      style={{ borderRadius: IMAGE_RADIUS }}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 1024px) 18vw, 1px"
        className="object-cover"
      />
    </div>
  );
}
