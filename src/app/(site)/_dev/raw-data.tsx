import { getHome, getWork } from "@/sanity/lib/content";

/** Dev-only (Phase 1.3 check): the home and first work query results. */
export async function RawData() {
  const home = await getHome();
  const firstSlug = home.works[0]?.slug;
  const work = firstSlug ? await getWork(firstSlug) : null;

  const summary = {
    selectedWorks: home.home?.selectedWorks.map(
      (w) =>
        `${w.title} · ${w.primaryType?.title} · ${w.imageCount} images / ${w.filmCount} films`,
    ),
    allWorks: home.works.map((w) => w.title),
    workTypesInUse: home.workTypes.map((t) => t.title),
    firstWork: work?.work?.title,
    firstWorkOthers: work?.others.map(
      (o) => `${o.title} (${o.types.map((t) => t.slug).join(", ")})`,
    ),
  };

  return (
    <section className="bg-board p-(--board-gutter) text-label text-ink">
      <h2 className="mb-4 font-display text-2xl">Sanity raw data (dev)</h2>
      <pre className="overflow-x-auto whitespace-pre-wrap">
        {JSON.stringify(summary, null, 2)}
      </pre>
      <details className="mt-4">
        <summary className="cursor-pointer">Full home query result</summary>
        <pre className="overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(home, null, 2)}
        </pre>
      </details>
    </section>
  );
}
