import { Suspense } from "react";
import { ContactFooter } from "@/components/site/ContactFooter";
import { AllWorks, AllWorksFiltered } from "@/components/home/AllWorks";
import { IntroSequence } from "@/components/home/IntroSequence";
import { Lander } from "@/components/home/Lander";
import { SelectedWorks } from "@/components/home/SelectedWorks";
import { ThemeZone } from "@/components/home/ThemeZone";
import { getHome } from "@/sanity/lib/content";
import { squareImageUrl } from "@/sanity/lib/image";

/** Trail image edge in CDN px (about 2x its largest on-screen size). */
const TRAIL_PX = 480;

export default async function Home() {
  const { home, works, workTypes, settings } = await getHome();

  if (!home) {
    return (
      <main className="flex min-h-svh flex-1 items-center justify-center text-label">
        ( Home page content not published yet. Run pnpm seed or publish it in
        /studio. )
      </main>
    );
  }

  // R6: the lander has no fixed images; these feed the hover trail.
  const trailImages = [...(home.heroImages ?? []), home.portrait]
    .filter((img) => img?.asset)
    .map((img) => squareImageUrl(img, TRAIL_PX));

  return (
    <main className="flex-1">
      {/* R4: the lander is the only intro screen (About merged into it).
          IntroSequence (2.2) assembles the lander on first paint. */}
      <IntroSequence>
        <Lander home={home} settings={settings} trailImages={trailImages} />
      </IntroSequence>
      {/* Dark from Selected Works through the All Works list (3.2), back to
          light for the footer (3.3). */}
      <ThemeZone>
        <SelectedWorks works={home.selectedWorks ?? []} />
        {/* ?type= is read on the client; the prerendered HTML is the full list. */}
        <Suspense fallback={<AllWorks works={works} workTypes={workTypes} />}>
          <AllWorksFiltered works={works} workTypes={workTypes} />
        </Suspense>
      </ThemeZone>
      {/* Outside the ThemeZone: back to the light board (plan §2.3). */}
      <ContactFooter
        settings={settings}
        location={home.location}
        timeZone={home.timeZone}
      />
    </main>
  );
}
