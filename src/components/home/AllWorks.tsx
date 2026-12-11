"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Image } from "next-sanity/image";
import { useRef } from "react";
import { Flip, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { dur, ease } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import type { WorkListItem, WorkTypeRef } from "@/sanity/lib/types";

type Props = { works: WorkListItem[]; workTypes: WorkTypeRef[] };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * All Works with the filter read from `?type=`. useSearchParams makes this
 * client-rendered, so the page wraps it in <Suspense> with the unfiltered
 * <AllWorks> as fallback: the prerendered HTML is the full list.
 */
export function AllWorksFiltered(props: Props) {
  const type = useSearchParams().get("type");
  const active = props.workTypes.some((t) => t.slug === type) ? type : null;
  return <AllWorks {...props} active={active} />;
}

/**
 * All Works list (plan §4.5, ref-list; revised 3.2 review: names in the
 * Black weight, hover = subtle scale instead of the widen).
 *
 * - Filter bar: `[ All ]  CG+AI  Film …`, state in `?type=` (pushState, so
 *   links can be shared and Back steps through filters).
 * - Every row stays in the DOM; filtering toggles `display`, so GSAP Flip can
 *   fade leavers out, slide stayers, and fade new rows up (≤ dur.base).
 * - Hover (pointer devices) / focus-visible: the name and the rounded
 *   thumbnail scale up slightly; other rows dim (globals.css).
 */
export function AllWorks({
  works,
  workTypes,
  active = null,
}: Props & { active?: string | null }) {
  const root = useRef<HTMLElement>(null);
  const applied = useRef<string | null | undefined>(undefined);

  const visible = active
    ? works.filter((w) => w.types?.some((t) => t.slug === active))
    : works;

  useGSAP(
    () => {
      const section = root.current;
      if (!section) return;
      const rows = Array.from(
        section.querySelectorAll<HTMLElement>("[data-work-row]"),
      );
      const matches = (row: HTMLElement) =>
        !active || (row.dataset.types ?? "").split(" ").includes(active);
      const apply = () =>
        rows.forEach((row) => {
          row.style.display = matches(row) ? "" : "none";
        });

      const changed =
        applied.current !== undefined && applied.current !== active;
      applied.current = active;

      if (!changed || prefersReducedMotion()) {
        apply();
        if (changed) ScrollTrigger.refresh();
        return;
      }

      // absolute: true takes every row out of flow while it animates, which
      // would collapse the list to 0px and pull the footer up over the rows.
      // Hold the list at its old height and ease it to the new one instead.
      // Growing jumps straight to the new height (so entering rows are never
      // under the footer); shrinking eases once the leavers have faded.
      const list = section.querySelector<HTMLElement>("[data-works-list]");
      const from = list?.offsetHeight ?? 0;
      const state = Flip.getState(rows, { props: "opacity" });
      apply();
      const to = list?.offsetHeight ?? 0;
      if (list) {
        gsap.fromTo(
          list,
          { height: Math.max(from, to) },
          {
            height: to,
            duration: dur.base,
            ease: ease.out,
            onComplete: () => {
              gsap.set(list, { clearProps: "height" });
              // The page got shorter or taller: move every trigger below.
              ScrollTrigger.refresh();
            },
          },
        );
      }
      Flip.from(state, {
        duration: dur.base,
        ease: ease.out,
        absolute: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { opacity: 0, yPercent: 30 },
            { opacity: 1, yPercent: 0, duration: dur.base, ease: ease.out },
          ),
        onLeave: (els) =>
          gsap.to(els, { opacity: 0, duration: dur.fast, ease: ease.out }),
        // The list height tween above refreshes ScrollTrigger when done.
      });
    },
    { scope: root, dependencies: [active] },
  );

  // Re-measure triggers once the thumbnails are in (plan §10).
  useGSAP(
    () => {
      const imgs = Array.from(
        root.current?.querySelectorAll("img") ?? [],
      ).filter((i) => !i.complete);
      let pending = imgs.length;
      const onLoad = () => {
        if (--pending === 0) ScrollTrigger.refresh();
      };
      imgs.forEach((i) => i.addEventListener("load", onLoad, { once: true }));
      return () => imgs.forEach((i) => i.removeEventListener("load", onLoad));
    },
    { scope: root },
  );

  const select = (slug: string | null) => (e: React.MouseEvent) => {
    // Plain clicks only; let modified clicks open a new tab.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (slug === active) return;
    const url = slug
      ? `?type=${encodeURIComponent(slug)}`
      : window.location.pathname;
    // Integrates with the Next router: useSearchParams updates, no scroll.
    window.history.pushState(null, "", url);
  };

  const filters = [{ slug: null, title: "All" }, ...workTypes];

  return (
    <section
      ref={root}
      id="all-works"
      aria-labelledby="all-works-title"
      className="relative overflow-x-clip pt-[16svh] pb-[20svh] text-label text-ink"
    >
      {/* Label row on the board's columns: heading, then the filters. */}
      <div className="grid gap-y-2 lg:grid-cols-[30fr_70fr]">
        <h2 id="all-works-title" className="px-(--board-gutter) uppercase">
          All Works{" "}
          <span className="text-ink-muted tabular-nums">
            [ {pad(visible.length)} ]
          </span>
        </h2>
        <nav aria-label="Filter works by type" className="px-(--board-gutter)">
          <ul className="flex flex-wrap gap-x-5 uppercase">
            {filters.map(({ slug, title }) => {
              const on = slug === active;
              return (
                <li key={slug ?? "all"}>
                  <a
                    href={slug ? `?type=${slug}` : "?"}
                    onClick={select(slug)}
                    aria-current={on ? "true" : undefined}
                    className={`inline-flex min-h-6 items-center transition-colors duration-(--motion-fast) focus-visible:underline ${on ? "text-ink" : "text-ink-muted hover:text-ink"}`}
                  >
                    {on ? `[ ${title} ]` : title}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <ul
        data-works-list
        className="mt-[6svh] px-(--board-gutter) font-display text-list-sm font-black uppercase md:text-list"
      >
        {works.map((work) => (
          <li
            key={work._id}
            data-work-row
            data-types={(work.types ?? []).map((t) => t.slug).join(" ")}
          >
            <Link
              href={`/work/${work.slug}`}
              className="group flex items-center gap-[0.14em] py-[0.02em] transition-opacity duration-(--motion-base) ease-expo-out outline-none max-md:min-h-6"
            >
              <span className="relative size-[0.7em] shrink-0 overflow-hidden rounded-[0.12em] bg-surface transition-transform duration-(--motion-base) ease-expo-out group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none">
                {work.thumbnail?.asset && (
                  <Image
                    src={work.thumbnail}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 3vw, 5vw"
                    placeholder={
                      work.thumbnail.asset.metadata?.lqip ? "blur" : "empty"
                    }
                    className="object-cover"
                  />
                )}
              </span>
              <span className="min-w-0 origin-left transition-transform duration-(--motion-base) ease-expo-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03] group-focus-visible:underline motion-reduce:transition-none">
                {work.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
