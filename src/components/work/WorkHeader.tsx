"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { dur, ease, intro, stagger } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { isSpec, SpecTag } from "@/components/ui/SpecTag";
import type { WorkPageData } from "@/sanity/lib/types";
import { Media } from "./Media";

type Work = NonNullable<WorkPageData["work"]>;

/**
 * Work page header on the board's columns (plan §5):
 *
 *   label row   (fixed [←] Back sits here)
 *   title       large, across the page
 *   meta        [ Client ] [ Year ] | [ Type ] [ Role ] | summary   (A | B | C)
 *   cover       full width, rounded
 *
 * Entrance (shorter than the lander's): the title's letters rise in, then
 * the meta cells. The server renders data-work-intro="pending", which CSS
 * uses to hide those parts until this runs (4s fallback, as on home).
 * Reduced motion: one plain fade. The cover (the LCP element) opens with a
 * CSS clip animation from first paint instead (globals.css, 5.1).
 */
export function WorkHeader({ work }: { work: Work }) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const title = el.querySelector<HTMLElement>("[data-work-title]");
      const cells = el.querySelectorAll("[data-work-meta]");
      const done = () => (el.dataset.workIntro = "done");

      if (prefersReducedMotion()) {
        el.dataset.workIntro = "running";
        gsap.fromTo(
          [title, cells],
          { opacity: 0 },
          { opacity: 1, duration: intro.reduced, onComplete: done },
        );
        return;
      }

      // Word masks are padded in globals.css (descenders, overhangs); the
      // letters start past that padding, and the split is undone once they
      // land so nothing clips the title afterwards.
      const split = title
        ? SplitText.create(title, {
            type: "words,chars",
            mask: "words",
            wordsClass: "work-title-word",
          })
        : null;
      gsap.set(split?.chars ?? [], { yPercent: 140 });
      gsap.set(cells, { opacity: 0, y: 16 });
      el.dataset.workIntro = "running";

      gsap
        .timeline({
          onComplete: () => {
            split?.revert();
            done();
          },
        })
        .to(split?.chars ?? [], {
          yPercent: 0,
          duration: dur.base,
          ease: ease.out,
          stagger: stagger.chars,
        })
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
    {
      label: work.clientRole === "agency" ? "Agency" : "Client",
      // Spec ads were not commissioned: no client.
      value: work.clientRole === "spec" ? undefined : work.client,
    },
    { label: "Year", value: work.year?.toString() },
    { label: "Type", value: work.types?.map((t) => t.title).join(", ") },
    { label: "Role", value: work.role },
  ].filter((m) => m.value);

  // Product links only count while the work is marked as a product.
  const productLinks = work.isProduct ? (work.productLinks ?? []) : [];

  return (
    <header
      ref={root}
      data-work-intro="pending"
      className="px-(--board-gutter) pt-(--board-label-h) text-label text-ink"
    >
      {/* The spec tag sits top-right of the title, outside the h1 so the
          title's SplitText never splits it; it comes in with the meta. */}
      <div className="flex items-start gap-3 md:gap-5">
        <h1
          data-work-title
          className="min-w-0 font-display text-hero-sm text-ink-strong md:text-hero"
        >
          {work.title}
        </h1>
        {isSpec(work.clientRole) && (
          <span data-work-meta className="mt-[0.6em] shrink-0">
            <SpecTag />
          </span>
        )}
      </div>

      <div className="mt-[8svh] grid grid-cols-2 gap-x-(--board-gutter) gap-y-6 lg:grid-cols-[15fr_15fr_18.5fr_18.5fr_33fr]">
        {meta.map(({ label, value }) => (
          <dl key={label} data-work-meta>
            <dt className="text-ink-muted uppercase">[ {label} ]</dt>
            <dd className="mt-1 font-medium text-ink-strong">{value}</dd>
          </dl>
        ))}
        {(work.summary || work.externalLink || productLinks.length > 0) && (
          <div
            data-work-meta
            className="col-span-2 lg:col-span-1 lg:col-start-5"
          >
            {work.summary && (
              <p className="max-w-[42ch] text-base leading-snug text-ink-strong md:text-lg">
                {work.summary}
              </p>
            )}
            {(work.externalLink || productLinks.length > 0) && (
              <ul className="mt-3 flex flex-wrap gap-x-6 font-bold">
                {productLinks.map((link) => (
                  <li key={link._key}>
                    <ExternalLink href={link.url}>
                      {link.label || "View product"} [↗]
                    </ExternalLink>
                  </li>
                ))}
                {work.externalLink && (
                  <li>
                    <ExternalLink href={work.externalLink}>
                      Visit project [→]
                    </ExternalLink>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>

      {work.cover && (
        <div
          data-work-cover
          className="mt-[6svh]"
          // The CSS reveal plays once (globals.css).
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget)
              e.currentTarget.dataset.shown = "";
          }}
        >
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

function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-6 items-center underline-offset-4 hover:underline focus-visible:underline"
    >
      {children}
    </a>
  );
}
