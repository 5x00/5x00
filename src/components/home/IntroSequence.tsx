"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLenis } from "lenis/react";
import type Lenis from "lenis";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { dur, ease, intro, stagger } from "@/lib/motion";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { IMAGE_RADIUS } from "@/lib/board";

// Clip-path reveal that keeps the images' rounded corners while it runs.
const CLIP_CLOSED = `inset(50% 50% 50% 50% round ${IMAGE_RADIUS})`;
const CLIP_OPEN = `inset(0% 0% 0% 0% round ${IMAGE_RADIUS})`;

const SEEN_KEY = "5x00:intro-seen";
/** Fired on window when the intro has finished (the carrom physics waits for it). */
export const INTRO_DONE_EVENT = "5x00:intro-done";

/**
 * The loader is the lander assembling itself (plan §4.2, R1: no hairlines).
 *
 *   1. First paint: background only (CSS hides [data-pop], [data-char] and
 *      the lander's [data-slot] cells while data-intro="pending").
 *   2–3. Each visible lander image pops in, in order, as soon as it has
 *      actually loaded, at least `stagger.pop` apart.
 *   4. Fonts ready → the statement's first-sentence glyphs fade up, then
 *      the rest of the statement, socials, tagline and cards (R4).
 *   5. Min `intro.min`, hard cap `intro.cap`.
 *   6. Repeat visit this session → a short `intro.short` version.
 *   7. Scroll locked (Lenis stop) until the headline is in.
 *   8. Reduced motion → one `intro.reduced` fade, no lock.
 *
 * With cacheComponents, leaving the page hides it (Activity) and re-runs
 * this effect on return; data-intro="done" then skips the sequence.
 */
export function IntroSequence({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  const lenisRef = useRef<Lenis | undefined>(undefined);
  const locked = useRef(false);

  // Lenis is created after this component mounts; apply the lock state
  // whenever the instance appears or changes.
  useEffect(() => {
    lenisRef.current = lenis;
    if (lenis) {
      if (locked.current) lenis.stop();
      else lenis.start();
    }
  }, [lenis]);

  useGSAP(
    (_context, contextSafe) => {
      const el = root.current;
      if (!el || !contextSafe || el.dataset.intro === "done") return;

      const setLock = (on: boolean) => {
        const wasLocked = locked.current;
        locked.current = on;
        if (on) lenisRef.current?.stop();
        else lenisRef.current?.start();
        // The lock hides the scrollbar, so pins measured during the intro
        // are a scrollbar too wide. Re-measure once it's back.
        if (wasLocked && !on) ScrollTrigger.refresh();
      };

      // Only images that are actually displayed at this breakpoint.
      const pops = gsap.utils
        .toArray<HTMLElement>("[data-pop]", el)
        .filter((node) => node.getClientRects().length > 0);
      const chars = gsap.utils.toArray<HTMLElement>("[data-char]", el);
      const fades = gsap.utils.toArray<HTMLElement>("#lander [data-slot]", el);
      const all = [...pops, ...chars, ...fades];

      let aborted = false;

      const finish = contextSafe(() => {
        el.dataset.intro = "done";
        writeSeen();
        gsap.set(all, { clearProps: "opacity,transform,clipPath,scale" });
        setLock(false);
        window.dispatchEvent(new Event(INTRO_DONE_EVENT));
      });

      // 5. JS arrived after the cap: the CSS fallback has already shown the
      // lander. Don't hide it again to replay the sequence.
      if (performance.now() > intro.cap * 1000) {
        finish();
        return;
      }

      // 8. Reduced motion: one plain fade of everything.
      if (prefersReducedMotion()) {
        gsap.set(all, { opacity: 0 });
        el.dataset.intro = "running";
        gsap.to(all, {
          opacity: 1,
          duration: intro.reduced,
          ease: ease.linear,
          onComplete: finish,
        });
        return () => {
          aborted = true;
        };
      }

      // 6. Repeat visit (or a reload part-way down the page): short version.
      // "Seen" is written in finish(), not here: React (Strict Mode in dev,
      // Activity on return) can run this effect twice, and the second run
      // must not mistake the first, aborted one for a completed visit.
      const short = readSeen() || window.scrollY > 0;

      // Initial hidden state, inline from here on.
      gsap.set(pops, {
        opacity: 0,
        scale: 0.6,
        clipPath: CLIP_CLOSED,
      });
      gsap.set(chars, { opacity: 0, yPercent: 20 });
      gsap.set(fades, { opacity: 0 });
      el.dataset.intro = "running";
      if (window.scrollY === 0) setLock(true);

      if (short) {
        const tl = gsap.timeline({ onComplete: finish });
        tl.to(pops, {
          opacity: 1,
          scale: 1,
          clipPath: CLIP_OPEN,
          duration: dur.fast,
          ease: ease.out,
          stagger: 0.03,
        })
          .to(
            chars,
            {
              opacity: 1,
              yPercent: 0,
              duration: dur.fast,
              ease: ease.out,
              stagger: { amount: 0.1 },
            },
            0.05,
          )
          .to(fades, { opacity: 1, duration: dur.fast, ease: ease.out }, 0.15);
        // Keep the whole thing at ~intro.short.
        tl.duration(intro.short);
        return () => {
          aborted = true;
        };
      }

      // 2–3. Pops, in order, each when its image has loaded.
      const popIn = contextSafe((box: HTMLElement) => {
        gsap
          .timeline()
          .to(box, { opacity: 1, duration: dur.fast, ease: ease.out }, 0)
          .to(box, { scale: 1, duration: dur.base, ease: ease.pop }, 0)
          .to(
            box,
            {
              clipPath: CLIP_OPEN,
              duration: dur.base,
              ease: ease.out,
            },
            0,
          );
      });

      // 4. First-sentence glyphs, then everything else on the lander.
      const reveal = contextSafe(() => {
        const headlineEnd = dur.base + intro.headlineStagger;
        gsap
          .timeline({ onComplete: finish })
          .to(chars, {
            opacity: 1,
            yPercent: 0,
            duration: dur.base,
            ease: ease.out,
            stagger: { amount: intro.headlineStagger },
          })
          .call(() => setLock(false), [], headlineEnd)
          .to(
            fades,
            { opacity: 1, duration: dur.base, ease: ease.out },
            headlineEnd - dur.fast,
          );
      });

      const run = async () => {
        const t0 = performance.now();
        // The cap counts from navigation start (performance.now()'s origin),
        // matching the CSS fallback in globals.css.
        const deadline = intro.cap * 1000;
        const cap = sleep(Math.max(0, deadline - t0));
        let lastPop = -Infinity;

        for (const box of pops) {
          if (performance.now() < deadline) {
            await Promise.race([imageLoaded(box), cap]);
          }
          if (aborted) return;
          // Past the cap, pop everything left at once.
          if (performance.now() < deadline) {
            const wait = lastPop + stagger.pop * 1000 - performance.now();
            if (wait > 0) await sleep(wait);
            if (aborted) return;
          }
          popIn(box);
          lastPop = performance.now();
        }

        // Final glyph metrics matter for the headline (and for 2.3 physics).
        await Promise.race([document.fonts.ready, cap]);
        if (aborted) return;

        // 5. Minimum length, so a fully cached page doesn't flash.
        const earliest =
          t0 + (intro.min - dur.base - intro.headlineStagger) * 1000;
        const wait = earliest - performance.now();
        if (wait > 0) await sleep(wait);
        if (aborted) return;

        reveal();
      };
      void run();

      return () => {
        aborted = true;
        setLock(false);
      };
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      data-intro="pending"
      className="relative"
      // The statement's CSS rise (5.1, globals.css) plays once.
      onAnimationEnd={(e) => {
        const t = e.target as HTMLElement;
        if (t.hasAttribute("data-statement")) t.dataset.shown = "";
      }}
    >
      {/* Without JS the sequence never runs: show everything. */}
      <noscript>
        <style>{`[data-intro="pending"] :is([data-pop],[data-char],#lander [data-slot]){opacity:1!important}`}</style>
      </noscript>
      {children}
    </div>
  );
}

function imageLoaded(box: HTMLElement): Promise<void> {
  const img = box.querySelector("img");
  if (!img || (img.complete && img.naturalWidth > 0)) return Promise.resolve();
  return new Promise((resolve) => {
    img.addEventListener("load", () => resolve(), { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  });
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

function readSeen(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false; // Storage blocked: play the full sequence.
  }
}

function writeSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Ignore: next visit plays the full sequence again.
  }
}
