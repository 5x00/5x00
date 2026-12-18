"use client";

import Link from "next/link";
import { Image } from "next-sanity/image";
import { useLenis } from "lenis/react";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { isSpec, SpecTag } from "@/components/ui/SpecTag";
import type { SelectedWork } from "@/sanity/lib/types";

const pad = (n: number) => String(n).padStart(2, "0");

function mediaCount({ imageCount, filmCount }: SelectedWork) {
  const parts = [];
  if (imageCount)
    parts.push(`${pad(imageCount)} ${imageCount === 1 ? "Image" : "Images"}`);
  if (filmCount)
    parts.push(`${pad(filmCount)} ${filmCount === 1 ? "Film" : "Films"}`);
  return parts.join(" · ");
}

/**
 * Selected Works (plan §4.4, ref-carousel). One row of portrait cards.
 *
 * - ≥768px with motion: the section pins and vertical scroll moves the
 *   track. Pin length = the track's overflow, so scroll maps 1:1.
 * - Under 768px or reduced motion: no pin; a native scroll-snap row.
 *
 * Both modes share one position model (`pos`/`setPos`): arrows and the
 * `04 / 09` readout come from the same card measurements. The readout counts
 * cards seen so far (fully in view or passed); each arrow press moves it by
 * one. In pin mode the arrows move the page scroll, never the track, so the
 * two can't drift apart.
 */
export function SelectedWorks({ works }: { works: SelectedWork[] }) {
  const root = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const lenisRef = useRef(lenis);
  const go = useRef<(dir: 1 | -1) => void>(() => {});

  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const q = <T extends HTMLElement>(s: string) =>
        section.querySelector<T>(s)!;
      const pinEl = q("[data-sw-pin]");
      const viewport = q("[data-sw-viewport]");
      const track = q("[data-sw-track]");
      const label = q("[data-sw-progress]");
      const prev = q<HTMLButtonElement>("[data-sw-prev]");
      const next = q<HTMLButtonElement>("[data-sw-next]");
      const cards = Array.from(track.children) as HTMLElement[];
      if (!cards.length) return;

      let st: ScrollTrigger | null = null;

      const pinMax = () =>
        Math.max(0, track.offsetWidth - viewport.clientWidth);
      const max = () =>
        st ? pinMax() : viewport.scrollWidth - viewport.clientWidth;
      const pos = () =>
        st ? -(gsap.getProperty(track, "x") as number) : viewport.scrollLeft;
      const gutter = () =>
        parseFloat(getComputedStyle(track).paddingRight) || 0;
      const right = (c: HTMLElement) => c.offsetLeft + c.offsetWidth;
      const seen = (x: number) => {
        const vw = viewport.clientWidth;
        const n = cards.filter((c) => right(c) - x <= vw + 1).length;
        return Math.max(n, 1);
      };

      const update = () => {
        const x = pos();
        const m = max();
        const n = x >= m - 1 ? cards.length : seen(x);
        label.textContent = `${pad(n)} / ${pad(cards.length)}`;
        prev.disabled = x <= 1;
        next.disabled = x >= m - 1;
      };

      const setPos = (target: number) => {
        const x = Math.min(Math.max(target, 0), max());
        if (st) {
          // Pin mode: move the page, the scrub moves the track.
          const y = st.start + x;
          const l = lenisRef.current;
          if (l)
            l.scrollTo(y, {
              duration: dur.slow,
              easing: gsap.parseEase(ease.out),
            });
          else window.scrollTo({ top: y });
        } else {
          viewport.scrollTo({
            left: x,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        }
      };

      // Bring a card fully into view with the gutter as margin.
      const reveal = (c: HTMLElement) => {
        const x = pos();
        const vw = viewport.clientWidth;
        const g = gutter();
        if (c.offsetLeft - g < x) setPos(c.offsetLeft - g);
        else if (right(c) + g > x + vw) setPos(right(c) - vw + g);
      };

      go.current = (dir) => {
        const x = pos();
        const n = seen(x);
        const vw = viewport.clientWidth;
        const g = gutter();
        if (dir > 0) {
          const c = cards[Math.min(n, cards.length - 1)];
          setPos(right(c) - vw + g);
        } else {
          setPos(n >= 2 ? right(cards[n - 2]) - vw + g : 0);
        }
      };

      // Keyboard: focusing an off-screen card scrolls it into view the same
      // way. In pin mode the viewport must never scroll on its own.
      const onFocus = (e: FocusEvent) => {
        const card = cards.find((c) => c.contains(e.target as Node));
        if (!card) return;
        if (st) viewport.scrollLeft = 0;
        reveal(card);
      };

      const mm = gsap.matchMedia();
      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          section.dataset.mode = "pin";
          viewport.scrollLeft = 0;
          const tween = gsap.to(track, {
            x: () => -pinMax(),
            ease: ease.linear,
            scrollTrigger: {
              trigger: pinEl,
              start: "top top",
              end: () => `+=${pinMax()}`,
              pin: true,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: update,
              onRefresh: update,
            },
          });
          st = tween.scrollTrigger ?? null;
          return () => {
            st = null;
            delete section.dataset.mode;
            update();
          };
        },
      );

      // Card frames have a fixed ratio, but re-measure once the images are in
      // (plan §10): anything above may have shifted.
      const imgs = Array.from(track.querySelectorAll("img"));
      let pending = imgs.filter((i) => !i.complete).length;
      const onImg = () => {
        if (--pending === 0) ScrollTrigger.refresh();
      };
      imgs.forEach((i) => {
        if (!i.complete) i.addEventListener("load", onImg, { once: true });
      });

      viewport.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      section.addEventListener("focusin", onFocus);
      update();

      return () => {
        mm.revert();
        imgs.forEach((i) => i.removeEventListener("load", onImg));
        viewport.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
        section.removeEventListener("focusin", onFocus);
        go.current = () => {};
      };
    },
    { scope: root },
  );

  const count = pad(works.length);

  return (
    <section
      ref={root}
      id="selected-works"
      aria-labelledby="selected-works-title"
      className="group/sw relative text-label text-ink"
    >
      <div
        data-sw-pin
        className="flex flex-col pt-[4svh] md:h-svh md:pt-[7svh]"
      >
        {/* Label row, on the board's columns. */}
        <div className="grid min-h-(--board-label-h) grid-cols-2 lg:grid-cols-[30fr_37fr_33fr]">
          <h2
            id="selected-works-title"
            className="p-(--board-gutter) font-bold"
          >
            Selected works <span className="text-ink-muted">[ {count} ]</span>
          </h2>
          <p
            aria-hidden
            data-sw-progress
            className="p-(--board-gutter) tabular-nums lg:col-start-3"
          >
            01 / {count}
          </p>
        </div>

        {/* Native row by default; pin mode turns off its own scrolling. */}
        <div
          data-sw-viewport
          className="min-h-0 flex-1 snap-x snap-mandatory scroll-px-(--board-gutter) [scrollbar-width:none] overflow-x-auto overscroll-x-contain group-data-[mode=pin]/sw:snap-none group-data-[mode=pin]/sw:overflow-hidden md:snap-proximity [&::-webkit-scrollbar]:hidden"
        >
          <ul
            data-sw-track
            className="relative flex h-full w-max items-center gap-(--board-gutter) px-(--board-gutter) [--card-w:78vw] md:[--card-w:min(38vw,calc((93svh-var(--board-label-h)-10rem)*0.75))] lg:[--card-w:min(22vw,calc((93svh-var(--board-label-h)-10rem)*0.75))]"
          >
            {works.map((work) => (
              <li key={work._id} className="w-(--card-w) shrink-0 snap-start">
                <Link
                  href={`/work/${work.slug}`}
                  className="group block outline-offset-4 focus-visible:outline focus-visible:outline-current"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-surface">
                    {work.cardImage?.asset && (
                      <Image
                        src={work.cardImage}
                        alt={work.cardImage.alt ?? ""}
                        fill
                        sizes="(min-width: 1024px) 22vw, (min-width: 768px) 38vw, 78vw"
                        placeholder={
                          work.cardImage.asset.metadata?.lqip ? "blur" : "empty"
                        }
                        className="object-cover transition-transform duration-(--motion-base) ease-expo-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none"
                      />
                    )}
                  </div>
                  <div className="flex flex-col items-center gap-1 pt-3 text-center transition-transform duration-(--motion-base) ease-expo-out group-hover:-translate-y-1 group-focus-visible:-translate-y-1 motion-reduce:transition-none">
                    <h3 className="font-medium">{work.title}</h3>
                    {/* The tag shares the meta line, so every card keeps
                        the same height and the images stay aligned. */}
                    <p className="text-ink-muted">
                      {isSpec(work.clientRole) && (
                        <SpecTag className="mr-[0.6em]" />
                      )}
                      {[mediaCount(work), work.primaryType?.title]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Arrows, bottom right (ref-carousel). */}
        <div className="flex justify-end gap-2 p-(--board-gutter)">
          <ArrowButton dir={-1} onClick={() => go.current(-1)} />
          <ArrowButton dir={1} onClick={() => go.current(1)} />
        </div>
      </div>
    </section>
  );
}

function ArrowButton({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...(dir > 0 ? { "data-sw-next": "" } : { "data-sw-prev": "" })}
      aria-label={dir > 0 ? "Next works" : "Previous works"}
      aria-controls="selected-works"
      className="grid size-11 cursor-pointer place-items-center rounded-full border border-current/40 transition-opacity duration-(--motion-fast) hover:border-current focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-default disabled:opacity-30"
    >
      <span aria-hidden>{dir > 0 ? "→" : "←"}</span>
    </button>
  );
}
