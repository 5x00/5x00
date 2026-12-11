import { LiveClock } from "@/components/ui/LiveClock";
import { SocialList, WorkList } from "@/components/ui/SocialLinks";
import type { HomeData } from "@/sanity/lib/types";
import { CarromLetters } from "./carrom/CarromLetters";
import { ImageTrail } from "./ImageTrail";
import { NamePortrait } from "./NamePortrait";
import { Statement } from "./Statement";

type Home = NonNullable<HomeData["home"]>;

/**
 * Lander (R4: the lander and About are one screen; R6: no cards, no fixed
 * images).
 *
 *   top-left      [tagline], medium (as the links)
 *   top-right     location (time IST), medium; round brackets by request (R6)
 *   left          the statement; its first sentence is the carrom letters,
 *                 with [↺] Reset under it
 *   bottom-left   two untitled lists: Instagram / LinkedIn, and
 *                 Portfolio / Showreel / email
 *   anywhere else <ImageTrail>: hovering the empty board (not text)
 *                 spawns images that fade out one by one (R7)
 *   bottom-right  <NamePortrait>: the portrait, only while the name in the
 *                 statement is hovered (lg+, hover devices)
 *   <lg           one column
 *
 * Stacking: trail images < statement letters < text and links. Every block
 * but the letters is a `data-slot`, which IntroSequence fades in after them.
 */
export function Lander({
  home,
  settings,
  trailImages,
}: {
  home: Home;
  settings: HomeData["settings"];
  trailImages: string[];
}) {
  return (
    <section
      id="lander"
      aria-label="Introduction"
      className="relative isolate grid min-h-svh grid-cols-1 content-between gap-y-10 p-(--board-gutter) text-label text-ink lg:grid-cols-[1fr_auto] lg:grid-rows-[auto_1fr_auto] lg:content-normal lg:gap-y-0"
    >
      <ImageTrail images={trailImages} />
      {home.portrait?.asset && <NamePortrait image={home.portrait} />}

      {/* Top row: tagline left, location + live time right. */}
      <div className="flex flex-col items-start gap-1 font-medium lg:contents">
        {home.tagline && (
          <p
            data-slot
            className="z-30 lg:col-start-1 lg:row-start-1 lg:justify-self-start"
          >
            [{home.tagline}]
          </p>
        )}
        {home.location && (
          <p
            data-slot
            className="z-30 lg:col-start-2 lg:row-start-1 lg:justify-self-end lg:text-right"
          >
            {home.location}{" "}
            <LiveClock timeZone={home.timeZone} format="round" />
          </p>
        )}
      </div>

      {/* Left: the statement (first sentence = carrom letters). */}
      <div className="z-10 flex flex-col gap-6 self-center max-lg:mt-[18svh] lg:col-span-2 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:max-w-[52vw] lg:pr-[4vw]">
        {/* The page heading; the visible statement follows. */}
        <h1 className="sr-only">
          {[home.heroLine1, home.heroLine2].filter(Boolean).join(" ")}
        </h1>
        <Statement
          text={home.aboutText}
          name={home.heroLine2}
          className="font-sans text-lead text-ink-strong"
        />
        <div data-slot className="z-30 min-h-[1.25em] self-start">
          <CarromLetters />
        </div>
      </div>

      {/* Bottom-left: links, two plain untitled lists. */}
      <nav
        data-slot
        aria-label="Links"
        className="z-30 flex gap-x-12 self-end justify-self-start font-medium lg:col-start-1 lg:row-start-3"
      >
        <SocialList settings={settings} />
        <WorkList settings={settings} />
      </nav>
    </section>
  );
}
