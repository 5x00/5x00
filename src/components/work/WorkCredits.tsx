import type { LabelValue } from "@/sanity/lib/types";

/** Credits in board-label style (plan §5): heading in A, pairs across B–C. */
export function WorkCredits({ credits }: { credits: LabelValue[] }) {
  if (credits.length === 0) return null;
  return (
    <section
      aria-labelledby="credits-title"
      className="mt-[16svh] grid gap-y-4 px-(--board-gutter) text-label text-ink lg:grid-cols-[30fr_70fr]"
    >
      <h2 id="credits-title" className="uppercase">
        Credits
      </h2>
      <dl className="grid grid-cols-2 gap-x-(--board-gutter) gap-y-4 md:grid-cols-3">
        {credits.map(({ label, value }, i) => (
          <div key={i}>
            <dt className="text-ink-muted uppercase">[ {label} ]</dt>
            <dd className="mt-1 font-medium text-ink-strong">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
