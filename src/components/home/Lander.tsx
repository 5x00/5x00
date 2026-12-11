import { BoardGrid } from "@/components/board/BoardGrid";
import { SocialLinks } from "@/components/ui/SocialLinks";
import type { HomeData } from "@/sanity/lib/types";
import { CarromLetters } from "./carrom/CarromLetters";
import { Headline } from "./Headline";

type Home = NonNullable<HomeData["home"]>;

/**
 * Lander (plan §4.1 + R1): full screen, invisible board, CTA cluster
 * top-right, headline offset left, tagline to the right of line 1, small
 * labels in the remaining cells. The images live in <BoardImages>, behind
 * this and the About section, so the board is transparent here.
 *
 * Stacking: images (behind) < headline letters < CTAs and labels, so the
 * CTAs stay clickable when letters are flicked under them in 2.3.
 */
export function Lander({
  home,
  settings,
}: {
  home: Home;
  settings: HomeData["settings"];
}) {
  const [labelA, labelB, labelEnd] = home.boardLabels ?? [];

  return (
    <BoardGrid
      as="section"
      id="lander"
      aria-label="Introduction"
      fill
      background={false}
      rows={{ base: 5, md: 5, lg: 4 }}
      slots={{
        A0: labelA,
        B0: labelB,
        C1: {
          content: <SocialLinks settings={settings} />,
          // Mobile/tablet: a row directly under the top row.
          className: "z-30 max-lg:col-span-full max-lg:row-start-2",
        },
        C2: home.tagline && {
          content: <p>[{home.tagline}]</p>,
          className:
            "z-30 flex items-end max-lg:col-span-full max-lg:row-start-4 lg:pb-[6svh]",
        },
        // Carrom (2.3): "[↺] Reset" appears here once a letter has moved.
        B4: {
          content: <CarromLetters />,
          className:
            "z-30 max-lg:col-span-full max-lg:row-start-6 max-lg:flex max-lg:items-end",
        },
        C4: labelEnd && {
          content: <p>{labelEnd}</p>,
          className:
            "pointer-events-none z-30 flex items-end justify-end max-lg:col-span-full max-lg:row-start-6",
        },
      }}
    >
      <Headline
        line1={home.heroLine1}
        line2={home.heroLine2}
        className={[
          "z-10 col-span-12 self-center px-(--board-gutter) font-display text-ink-strong",
          "row-start-3 row-end-5 text-hero-sm",
          "md:col-start-2 md:col-end-12 md:text-hero",
          "lg:col-start-2 lg:col-end-11",
        ].join(" ")}
      />
    </BoardGrid>
  );
}
