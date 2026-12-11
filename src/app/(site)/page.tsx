import { Suspense } from "react";
import { About } from "@/components/home/About";
import { ContactFooter } from "@/components/site/ContactFooter";
import { AllWorks, AllWorksFiltered } from "@/components/home/AllWorks";
import { BoardImages } from "@/components/home/BoardImages";
import { IntroSequence } from "@/components/home/IntroSequence";
import { Lander } from "@/components/home/Lander";
import { SelectedWorks } from "@/components/home/SelectedWorks";
import { ThemeZone } from "@/components/home/ThemeZone";
import { getHome } from "@/sanity/lib/content";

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

  return (
    <main className="flex-1">
      {/* Lander + About share one image layer (R1), so it sits behind both.
          IntroSequence (2.2) assembles the lander on first paint. */}
      <IntroSequence>
        <BoardImages
          lander={home.heroImages ?? []}
          portrait={home.portrait}
          about={home.aboutImages ?? []}
        />
        <Lander home={home} settings={settings} />
        <About home={home} settings={settings} />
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
