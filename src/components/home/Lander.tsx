import { SocialLinks } from "@/components/ui/SocialLinks";
import type { HomeData } from "@/sanity/lib/types";
import { CarromLetters } from "./carrom/CarromLetters";
import { ContactCard, ProfileCard } from "./ProfileCards";
import { Statement } from "./Statement";

type Home = NonNullable<HomeData["home"]>;

/**
 * Lander (R4: the lander and About are one screen). On the board's columns:
 *
 *   lg   left (A–B): the statement, slightly larger; its first sentence is
 *        the carrom letters, with [↺] Reset under it.
 *        right (C): socials at the top, the tagline, then the profile and
 *        contact cards at the bottom.
 *   <lg  one column: socials, tagline, statement, cards.
 *
 * The rounded images are in <BoardImages>, behind this (transparent) section.
 * Stacking: images < statement letters < socials, tagline and cards, so the
 * links stay clickable when letters are flicked under them. Every block but
 * the letters is a `data-slot`, which IntroSequence fades in after them.
 */
export function Lander({
  home,
  settings,
}: {
  home: Home;
  settings: HomeData["settings"];
}) {
  return (
    <section
      id="lander"
      aria-label="Introduction"
      className="relative isolate grid min-h-svh grid-cols-1 gap-y-10 p-(--board-gutter) text-label text-ink lg:grid-cols-[30fr_37fr_33fr] lg:grid-rows-[auto_1fr_auto] lg:gap-y-0"
    >
      {/* Right column, top: socials, then the tagline. */}
      <div
        data-slot
        className="z-30 flex flex-col gap-6 lg:col-start-3 lg:row-start-1 lg:pt-[9svh] lg:pl-(--board-gutter)"
      >
        <SocialLinks settings={settings} />
        {home.tagline && <p>[{home.tagline}]</p>}
      </div>

      {/* Left: the statement (first sentence = carrom letters). */}
      <div className="z-10 flex flex-col gap-6 self-center max-lg:mt-[22svh] lg:col-span-2 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:max-w-[52vw] lg:pr-[4vw]">
        {/* The page heading; the visible statement follows. */}
        <h1 className="sr-only">
          {[home.heroLine1, home.heroLine2].filter(Boolean).join(" ")}
        </h1>
        <Statement
          text={home.aboutText}
          className="font-sans text-lead text-ink-strong"
        />
        <div data-slot className="z-30 min-h-[1.25em]">
          <CarromLetters />
        </div>
      </div>

      {/* Right column, bottom: the cards. */}
      <div
        data-slot
        className="z-30 grid gap-4 self-end md:grid-cols-[3fr_2fr] lg:col-start-3 lg:row-start-3 lg:grid-cols-1 lg:pl-(--board-gutter)"
      >
        <ProfileCard facts={home.profileFacts ?? []} />
        <ContactCard
          email={settings?.email}
          location={home.location}
          timeZone={home.timeZone}
        />
      </div>
    </section>
  );
}
