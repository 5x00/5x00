"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Image } from "next-sanity/image";
import { useRef } from "react";
import { Flip, gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { IMAGE_RADIUS } from "@/lib/board";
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
 * - Filter bar: `[ All ]  Commercial  Spec …`, state in `?type=` (pushState, so
 *   links can be shared and Back steps through filters).
 * - Every row stays in the DOM; filtering toggles `display`, so GSAP Flip can
 *   fade leavers out, slide stayers, and fade new rows up (≤ dur.base).
 * - After each title, on its centre line: the kind of work in round brackets
 *   (by request, like the lander clock), with the year small at its top right.
 * - Hover (pointer devices) / focus-visible: the name and the rounded
 *   thumbnail scale up slightly; other rows dim (globals.css); the work's
 *   card image shows in the right column beside the row (lg+).
 */
export function AllWorks({
  works,
  workTypes,
  active = null,
}: Props & { active?: string | null }) {
  const root = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const preview = useRef<{
    show: (index: number, row: HTMLElement) => void;
    hide: () => void;
  } | null>(null);
  const applied = useRef<string | null | undefined>(undefined);

  const visible = active
    ? works.filter((w) => w.types?.some((t) => t.slug === active))
    : works;

  useGSAP(
    (context) => {
      const section = root.current;
      if (!section || !context) return;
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

      // Not recorded in the context: reverting it (on hide, when you open a
      // work, and on the next filter change) would revert every tween inside
      // the finished Flip, which puts the rows back to Flip's absolute
      // starting positions. The list then collapses under the footer. The
      // cleanup below finishes them instead.
      let height: gsap.core.Tween | undefined;
      let flip: gsap.core.Timeline | undefined;
      context.ignore(() => {
        if (list) {
          height = gsap.fromTo(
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
        // onEnter / onLeave tweens are returned, so Flip nests them in its
        // timeline and finishing the timeline finishes them too.
        flip = Flip.from(state, {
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
      });

      return () => {
        // Jump to the end state (Flip clears its inline styles there).
        flip?.progress(1);
        height?.kill();
        if (list) list.style.height = "";
      };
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

  // Hover preview: slides to the hovered row (clamped to the list), crossfades
  // to its work's image; fades out when the pointer leaves the list.
  useGSAP(
    () => {
      const w = wrap.current;
      const box = w?.querySelector<HTMLElement>("[data-preview]");
      if (!w || !box) return;
      const imgs = Array.from(box.querySelectorAll("[data-preview-img]"));
      const reduced = prefersReducedMotion();
      const toY = reduced
        ? null
        : gsap.quickTo(box, "y", { duration: dur.base, ease: ease.out });
      let on = false;
      const fade = (show: boolean) =>
        gsap.to(box, {
          autoAlpha: show ? 1 : 0,
          duration: dur.fast,
          ease: ease.out,
          overwrite: "auto",
        });

      preview.current = {
        show(i, row) {
          if (!box.offsetParent) return; // hidden below lg
          const r = row.getBoundingClientRect();
          const top = w.getBoundingClientRect().top;
          const y = gsap.utils.clamp(
            0,
            Math.max(0, w.offsetHeight - box.offsetHeight),
            r.top - top + r.height / 2 - box.offsetHeight / 2,
          );
          if (on && toY) toY(y);
          else gsap.set(box, { y });
          imgs.forEach((img, j) => img.toggleAttribute("data-on", j === i));
          if (!on) fade(true);
          on = true;
        },
        hide() {
          if (!on) return;
          on = false;
          fade(false);
        },
      };
      return () => {
        preview.current = null;
      };
    },
    { scope: wrap },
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
      // min-h-svh: a filter with one or two works must not shorten the
      // page so far that the footer reaches the viewport middle, which ends
      // the ThemeZone (dark) and flips the page light. While the filters are
      // on screen the section's top is above 16svh, so one screen of height
      // always covers the middle.
      className="relative min-h-svh overflow-x-clip pt-[16svh] pb-[20svh] text-label text-ink"
    >
      {/* Label row: heading left, filters right (md+), same gutter each side. */}
      <div className="grid gap-y-2 md:grid-cols-[auto_1fr] md:items-baseline">
        <h2 id="all-works-title" className="px-(--board-gutter) font-bold">
          All works{" "}
          <span className="text-ink-muted tabular-nums">
            [ {pad(visible.length)} ]
          </span>
        </h2>
        <nav aria-label="Filter works by type" className="px-(--board-gutter)">
          <ul className="flex flex-wrap gap-x-5 font-medium md:justify-end">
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

      <div
        ref={wrap}
        className="relative mt-[6svh]"
        onPointerLeave={() => preview.current?.hide()}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            preview.current?.hide();
        }}
      >
      <ul
        data-works-list
        className="px-(--board-gutter) font-sans text-lead text-ink-strong"
      >
        {works.map((work, i) => (
          <li
            key={work._id}
            data-work-row
            data-types={(work.types ?? []).map((t) => t.slug).join(" ")}
          >
            <Link
              href={`/work/${work.slug}`}
              onPointerEnter={(e) => {
                if (e.pointerType !== "touch")
                  preview.current?.show(i, e.currentTarget);
              }}
              onFocus={(e) => preview.current?.show(i, e.currentTarget)}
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
              {/* Title and subtitles scale together. The subtitles drop under
                  the title only when the row is too narrow. */}
              <span className="flex min-w-0 origin-left flex-wrap items-center gap-x-[0.35em] transition-transform duration-(--motion-base) ease-expo-out group-hover:scale-[1.03] group-focus-visible:scale-[1.03] motion-reduce:transition-none">
                <span className="min-w-0 group-focus-visible:underline">
                  {work.title}
                </span>{" "}
                {(work.kind || work.year) && (
                  <span className="flex items-start gap-x-[0.2em] text-[max(0.875rem,0.45em)] font-medium tracking-normal text-ink-muted">
                    {work.kind && <span>({work.kind})</span>}{" "}
                    {work.year && (
                      <span className="text-[max(0.6875rem,0.7em)] tabular-nums">
                        {work.year}
                      </span>
                    )}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Hover / focus preview, right column (lg+; sized to clear the
          longest title with its subtitles). One image per work,
          stacked; the active one is shown (data-on). Decorative. */}
      <div
        data-preview
        aria-hidden
        className="pointer-events-none invisible absolute top-0 right-(--board-gutter) hidden aspect-[3/4] w-[22vw] overflow-hidden bg-surface opacity-0 lg:block xl:right-[calc(var(--board-gutter)+2vw)] xl:w-[28vw] 2xl:right-[calc(var(--board-gutter)+4vw)] 2xl:w-[min(30vw,460px)]"
        style={{ borderRadius: IMAGE_RADIUS }}
      >
        {works.map((work) => {
          const img = work.cardImage?.asset ? work.cardImage : work.thumbnail;
          return img?.asset ? (
            <Image
              key={work._id}
              data-preview-img
              src={img}
              alt=""
              fill
              sizes="(min-width: 1024px) 30vw, 1px"
              className="object-cover opacity-0 transition-opacity duration-(--motion-fast) data-on:opacity-100 motion-reduce:transition-none"
            />
          ) : (
            <span key={work._id} data-preview-img />
          );
        })}
      </div>
      </div>
    </section>
  );
}
