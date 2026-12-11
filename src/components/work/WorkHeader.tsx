"use client";

import { useRef } from "react";
import { IMAGE_RADIUS } from "@/lib/board";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { dur, ease, intro, stagger } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import type { WorkPageData } from "@/sanity/lib/types";
import { Media } from "./Media";

type Work = NonNullable<WorkPageData["work"]>;

const CLIP_CLOSED = `inset(100% 0% 0% 0% round ${IMAGE_RADIUS})`;
const CLIP_OPEN = `inset(0% 0% 0% 0% round ${IMAGE_RADIUS})`;

/**
 * Work page header on the board's columns (plan §5):
 *
 *   label row   (fixed [←] Back sits here)
 *   title       large, across the page
 *   meta        [ Client ] [ Year ] | [ Type ] [ Role ] | summary   (A | B | C)
 *   cover       full width, rounded
 *
 * Entrance (shorter than the lander's): the title's letters rise in, then
 * the meta cells, while the cover opens with a clip-path. The server renders
 * data-work-intro="pending", which CSS uses to hide those parts until this
 * runs (4s fallback, as on home). Reduced motion: one plain fade.
 */
export function WorkHeader({ work }: { work: Work }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const title = el.querySelector<HTMLElement>("[data-work-title]");
      const cells = el.querySelectorAll("[data-work-meta]");
      const cover = el.querySelector("[data-work-cover]");
      const done = () => (el.dataset.workIntro = "done");

      if (prefersReducedMotion()) {
        el.dataset.workIntro = "running";
        gsap.fromTo(
          [title, cells, cover],
          { opacity: 0 },
          { opacity: 1, duration: intro.reduced, onComplete: done },
        );
        return;
      }

      const split = title
        ? SplitText.create(title, { type: "words,chars", mask: "words" })
        : null;
      gsap.set(split?.chars ?? [], { yPercent: 100 });
      gsap.set(cells, { opacity: 0, y: 16 });
      gsap.set(cover, { clipPath: CLIP_CLOSED });
      el.dataset.workIntro = "running";

      gsap
        .timeline({ onComplete: done })
        .to(split?.chars ?? [], {
          yPercent: 0,
          duration: dur.base,
          ease: ease.out,
          stagger: stagger.chars,
        })
        .to(
          cover,
          { clipPath: CLIP_OPEN, duration: dur.slow, ease: ease.out },
          dur.fast,
        )
        .to(
          cells,
          {
            opacity: 1,
            y: 0,
            duration: dur.base,
            ease: ease.out,
            stagger: stagger.rows,
          },
          dur.fast,
        );
    },
    { scope: root, dependencies: [work._id] },
  );

  const meta = [
    { label: "Client", value: work.client },
    { label: "Year", value: work.year?.toString() },
    { label: "Type", value: work.types?.map((t) => t.title).join(", ") },
    { label: "Role", value: work.role },
  ].filter((m) => m.value);

  return (
    <header
      ref={root}
      data-work-intro="pending"
      className="px-(--board-gutter) pt-(--board-label-h) text-label text-ink"
    >
      <h1
        data-work-title
        className="font-display text-hero-sm text-ink-strong md:text-hero"
      >
        {work.title}
      </h1>

      <div className="mt-[8svh] grid grid-cols-2 gap-x-(--board-gutter) gap-y-6 lg:grid-cols-[15fr_15fr_18.5fr_18.5fr_33fr]">
        {meta.map(({ label, value }) => (
          <dl key={label} data-work-meta>
            <dt className="uppercase opacity-60">[ {label} ]</dt>
            <dd className="mt-1 font-medium text-ink-strong">{value}</dd>
          </dl>
        ))}
        {(work.summary || work.externalLink) && (
          <div
            data-work-meta
            className="col-span-2 lg:col-span-1 lg:col-start-5"
          >
            {work.summary && (
              <p className="max-w-[42ch] text-base leading-snug text-ink-strong md:text-lg">
                {work.summary}
              </p>
            )}
            {work.externalLink && (
              <a
                href={work.externalLink}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block font-bold underline-offset-4 hover:underline focus-visible:underline"
              >
                Visit project [→]
              </a>
            )}
          </div>
        )}
      </div>

      {work.cover && (
        <div data-work-cover className="mt-[6svh]">
          <Media
            media={work.cover}
            sizes="100vw"
            aspect={16 / 9}
            priority
            className="max-md:aspect-[4/5]!"
          />
        </div>
      )}
    </header>
  );
}
