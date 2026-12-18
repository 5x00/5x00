"use client";

import Link from "next/link";
import { useLenis } from "lenis/react";
import { Image } from "next-sanity/image";
import { useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { IMAGE_RADIUS } from "@/lib/board";
import { dur, ease, stagger } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import type { WorkListItem, WorkTypeRef } from "@/sanity/lib/types";

type Group = { type: WorkTypeRef | null; works: WorkListItem[] };

/** Scroll distance each category holds for, in svh. */
const STEP = 50;
/** Where a filter click lands inside its category's stretch (0 to 1). */
const LAND = 0.1;
/** Rise of the rows as a category comes in, in px. */
const RISE = 24;

/** Works by primary category. They arrive sorted by it (HOME_QUERY). */
function groupWorks(works: WorkListItem[]) {
  const groups: Group[] = [];
  for (const work of works) {
    const type = work.types?.[0] ?? null;
    const group = groups.find((g) => g.type?._id === type?._id);
    if (group) group.works.push(work);
    else groups.push({ type, works: [work] });
  }
  return groups;
}

/**
 * All Works list (plan §4.5, ref-list; revised R2, R9, R11).
 *
 * - A full-screen panel that stays still (CSS sticky, every screen size)
 *   while the page scrolls through one STEP per category. Only the current
 *   category's works show; scrolling or clicking a filter swaps them in
 *   place. The panel moves on after the last category.
 * - All groups are in the DOM, stacked in one grid cell, so the layout never
 *   shifts; the hidden ones are `visibility: hidden` (not focusable).
 * - A category taller than the panel slides up as you scroll through it.
 * - After each title, on its centre line: the kind of work in round brackets
 *   (by request, like the lander clock), with the year small at its top right.
 * - Hover (pointer devices) / focus-visible: the name and the rounded
 *   thumbnail scale up slightly; other rows dim (globals.css); the work's
 *   card image shows in the right column beside the row (lg+).
 */
export function AllWorks({ works }: { works: WorkListItem[] }) {
  const root = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const preview = useRef<{
    show: (id: string, row: HTMLElement) => void;
    hide: () => void;
  } | null>(null);
  const lenis = useLenis();
  const [current, setCurrent] = useState(0);
  const groups = groupWorks(works);

  // The current category follows the scroll.
  useGSAP(
    () => {
      const section = root.current;
      const area = wrap.current;
      const list = area?.querySelector<HTMLElement>("[data-works-list]");
      if (!section || !area || !list) return;
      const els = Array.from(list.children) as HTMLElement[];
      const sync = () => {
        const r = section.getBoundingClientRect();
        const run = r.height - section.firstElementChild!.clientHeight;
        const at = gsap.utils.clamp(0, 1, -r.top / run) * els.length;
        const i = Math.min(els.length - 1, Math.floor(at));
        const over = Math.max(0, els[i].offsetHeight - area.clientHeight);
        gsap.set(list, { y: -over * (at - i) });
        setCurrent(i);
      };
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onUpdate: sync,
        onRefresh: sync,
      });
    },
    { scope: root },
  );

  // A new category's rows rise in, from the side the scroll came from.
  const shown = useRef(0);
  useGSAP(
    () => {
      const from = shown.current;
      shown.current = current;
      if (from === current) return;
      preview.current?.hide();
      if (prefersReducedMotion()) return;
      const group =
        root.current?.querySelectorAll("[data-works-group]")[current];
      if (!group) return;
      gsap.fromTo(
        group.children,
        { opacity: 0, y: current > from ? RISE : -RISE },
        {
          opacity: 1,
          y: 0,
          duration: dur.base,
          ease: ease.out,
          stagger: {
            each: stagger.rows,
            from: current > from ? "start" : "end",
          },
          clearProps: "opacity,transform",
        },
      );
    },
    { scope: root, dependencies: [current], revertOnUpdate: true },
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

  // Hover preview: slides to the hovered row (clamped to the panel), crossfades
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
        show(id, row) {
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
          imgs.forEach((img) =>
            img.toggleAttribute(
              "data-on",
              img.getAttribute("data-preview-img") === id,
            ),
          );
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

  const goTo = (i: number) => (e: React.MouseEvent) => {
    const section = root.current;
    if (!section) return;
    e.preventDefault();
    const r = section.getBoundingClientRect();
    const run = r.height - section.firstElementChild!.clientHeight;
    const top = r.top + window.scrollY + (run * (i + LAND)) / groups.length;
    // Once the panel is still, the jump itself can't be seen, so go straight
    // there instead of flicking through the categories in between.
    const still = r.top <= 0 && -r.top <= run;
    if (!lenis) window.scrollTo({ top });
    else if (still || prefersReducedMotion())
      lenis.scrollTo(top, { immediate: true });
    else
      lenis.scrollTo(top, {
        duration: dur.slow,
        easing: gsap.parseEase(ease.out),
      });
  };

  return (
    <section
      ref={root}
      id="all-works"
      aria-labelledby="all-works-title"
      className="relative text-label text-ink"
      style={{ height: `${100 + groups.length * STEP}svh` }}
    >
      <div className="sticky top-0 flex h-svh flex-col overflow-clip">
        <h2 id="all-works-title" className="sr-only">
          All works
        </h2>
        <nav aria-label="Work categories" className="p-(--board-gutter)">
          <ul className="flex flex-wrap justify-center gap-x-2 font-medium md:gap-x-4">
            {groups.map(({ type }, i) => {
              if (!type) return null;
              const on = i === current;
              // The brackets always take up space, so the row never shifts.
              const bracket = `transition-opacity duration-(--motion-fast) ${on ? "" : "opacity-0"}`;
              return (
                <li key={type._id}>
                  <a
                    href={`#works-${type.slug}`}
                    onClick={goTo(i)}
                    aria-current={on ? "true" : undefined}
                    className={`inline-flex min-h-6 items-center gap-[0.3em] transition-colors duration-(--motion-fast) focus-visible:underline ${on ? "text-ink" : "text-ink-muted hover:text-ink"}`}
                  >
                    <span aria-hidden className={bracket}>
                      [
                    </span>
                    {type.title}
                    <span aria-hidden className={bracket}>
                      ]
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div
          ref={wrap}
          className="relative mb-(--board-gutter) flex min-h-0 flex-1 flex-col overflow-y-clip"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null))
              preview.current?.hide();
          }}
        >
          <div
            data-works-list
            // Auto margins centre it, and fall back to the top if it overflows.
            className="my-auto grid px-(--board-gutter) font-sans text-lead text-ink-strong"
            onPointerLeave={() => preview.current?.hide()}
          >
            {groups.map(({ type, works: items }, i) => (
              <ul
                key={type?._id ?? "none"}
                id={type ? `works-${type.slug}` : undefined}
                data-works-group
                aria-label={type?.title}
                className={`self-start [grid-area:1/1] ${i === current ? "" : "invisible"}`}
              >
                {items.map((work) => (
                  <li key={work._id} data-work-row>
                    <Link
                      href={`/work/${work.slug}`}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "touch")
                          preview.current?.show(work._id, e.currentTarget);
                      }}
                      onFocus={(e) =>
                        preview.current?.show(work._id, e.currentTarget)
                      }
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
                              work.thumbnail.asset.metadata?.lqip
                                ? "blur"
                                : "empty"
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
            ))}
          </div>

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
              const img = work.cardImage?.asset
                ? work.cardImage
                : work.thumbnail;
              return img?.asset ? (
                <Image
                  key={work._id}
                  data-preview-img={work._id}
                  src={img}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 30vw, 1px"
                  className="object-cover opacity-0 transition-opacity duration-(--motion-fast) data-on:opacity-100 motion-reduce:transition-none"
                />
              ) : (
                <span key={work._id} data-preview-img={work._id} />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
