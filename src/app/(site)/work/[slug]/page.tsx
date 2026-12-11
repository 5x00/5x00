import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactFooter } from "@/components/site/ContactFooter";
import { BackButton } from "@/components/work/BackButton";
import { OtherWorks } from "@/components/work/OtherWorks";
import { WorkCredits } from "@/components/work/WorkCredits";
import { WorkGallery } from "@/components/work/WorkGallery";
import { WorkHeader } from "@/components/work/WorkHeader";
import { getWork, getWorkSlugs } from "@/sanity/lib/content";
import { imageUrl } from "@/sanity/lib/image";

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
    title: `${work.title} — 5x00`,
    description: work.summary ?? settings?.seo?.description,
    openGraph: {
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
 * blocks, credits, other works (same type first) and the shared footer.
 * Stays on the light board throughout.
 */
export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const { work, others, settings } = await getWork(slug);
  if (!work) notFound();

  return (
    <main className="flex-1">
      <BackButton />
      <WorkHeader work={work} />
      <WorkGallery blocks={work.gallery ?? []} />
      <WorkCredits credits={work.credits ?? []} />
      <OtherWorks works={others} />
      <ContactFooter settings={settings} />
    </main>
  );
}
