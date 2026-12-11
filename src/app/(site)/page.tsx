import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactFooter } from "@/components/site/ContactFooter";
import { AllWorks, AllWorksFiltered } from "@/components/home/AllWorks";
import { IntroSequence } from "@/components/home/IntroSequence";
import { Lander } from "@/components/home/Lander";
import { SelectedWorks } from "@/components/home/SelectedWorks";
import { ThemeZone } from "@/components/home/ThemeZone";
import { getHome } from "@/sanity/lib/content";
import { imageUrl, squareImageUrl } from "@/sanity/lib/image";
import { jsonLd, PERSON_NAME, SITE_URL } from "@/lib/site";

const OG = { width: 1200, height: 630 } as const;

/** Site settings SEO (title, description, OG image), else the defaults. */
export async function generateMetadata(): Promise<Metadata> {
  const { home, settings } = await getHome();
  const seo = settings?.seo;
  const og = seo?.ogImage?.asset ? seo.ogImage : home?.portrait;
  return {
    title: seo?.title ? { absolute: seo.title } : undefined,
    description: seo?.description,
    alternates: { canonical: "/" },
    openGraph: {
      url: "/",
      title: seo?.title,
      description: seo?.description,
      images: og?.asset
        ? [{ url: imageUrl(og, OG.width, OG.height), ...OG }]
        : undefined,
    },
  };
}

/** Trail image edge in CDN px (about 2x its usual on-screen size; fast moves
 * grow images up to 1.8x, so the largest are close to 1x). */
const TRAIL_PX = 720;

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

  // R6: the lander has no fixed images; these feed the hover trail. The
  // portrait is not in it: it shows on hovering the name (NamePortrait).
  const trailImages = (home.heroImages ?? [])
    .filter((img) => img?.asset)
    .map((img) => squareImageUrl(img, TRAIL_PX));

  // Structured data (plan §6): who the site is about.
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: home.heroLine2 || PERSON_NAME,
    url: SITE_URL,
    jobTitle: home.tagline,
    description: settings?.seo?.description,
    image: home.portrait?.asset ? imageUrl(home.portrait, 800) : undefined,
    email: settings?.email ? `mailto:${settings.email}` : undefined,
    homeLocation: home.location
      ? { "@type": "Place", name: home.location }
      : undefined,
    sameAs: [
      settings?.instagramUrl,
      settings?.linkedinUrl,
      settings?.portfolioUrl,
    ].filter(Boolean),
  };

  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(person)}
      />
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
