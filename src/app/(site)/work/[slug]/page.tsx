import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactFooter } from "@/components/site/ContactFooter";
import { BackButton } from "@/components/work/BackButton";
import { OtherWorks } from "@/components/work/OtherWorks";
import { RelatedWorks } from "@/components/work/RelatedWorks";
import { WorkCredits } from "@/components/work/WorkCredits";
import { WorkGallery } from "@/components/work/WorkGallery";
import { WorkHeader } from "@/components/work/WorkHeader";
import { getWork, getWorkSlugs } from "@/sanity/lib/content";
import { imageUrl } from "@/sanity/lib/image";
import { jsonLd, PERSON_NAME, SITE_URL } from "@/lib/site";

const OG = { width: 1200, height: 630 } as const;

/** Every published work is prerendered; new slugs render on first visit. */
export async function generateStaticParams() {
  const slugs = await getWorkSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { work, settings } = await getWork(slug);
  if (!work) return {};
  const ogSource = work.cover?.image ?? work.cover?.poster;
  return {
    title: work.title,
    description: work.summary ?? settings?.seo?.description,
    alternates: { canonical: `/work/${work.slug}` },
    openGraph: {
      type: "article",
      url: `/work/${work.slug}`,
      title: work.title,
      description: work.summary ?? undefined,
      images: ogSource?.asset
        ? [{ url: imageUrl(ogSource, OG.width, OG.height), ...OG }]
        : undefined,
    },
  };
}

/**
 * Work page (plan §5): fixed [←] Back, grid header with cover, gallery
 * blocks, credits, related works (picked in Studio), other works (same type
 * first) and the shared footer.
 * Stays on the light board throughout.
 */
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const { work, others, settings } = await getWork(slug);
  if (!work) notFound();

  const cover = work.cover?.image ?? work.cover?.poster;
  // Structured data (plan §6): the work, credited to Subin.
  const creativeWork = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: work.title,
    url: `${SITE_URL}/work/${work.slug}`,
    description: work.summary,
    image: cover?.asset ? imageUrl(cover, OG.width, OG.height) : undefined,
    dateCreated: work.year ? String(work.year) : undefined,
    genre: work.types?.map((t) => t.title),
    creator: { "@type": "Person", name: PERSON_NAME, url: SITE_URL },
    ...(work.client && work.clientRole !== "spec"
      ? { sourceOrganization: { "@type": "Organization", name: work.client } }
      : {}),
  };

  return (
    <main className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(creativeWork)}
      />
      <BackButton />
      <WorkHeader work={work} />
      <WorkGallery blocks={work.gallery ?? []} />
      <WorkCredits credits={work.credits ?? []} />
      <RelatedWorks works={work.related ?? []} />
      <OtherWorks works={others} />
      <ContactFooter settings={settings} />
    </main>
  );
}
