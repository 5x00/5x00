import type { WorkListItem } from "@/sanity/lib/types";
import { Reveal } from "./Reveal";
import { WorkTile } from "./WorkTile";

/**
 * Works picked in Studio (Related works), such as the pipeline behind a
 * campaign. Same columns as the credits: heading in A, tiles across B–C.
 */
export function RelatedWorks({ works }: { works: WorkListItem[] }) {
  if (works.length === 0) return null;
  return (
    <section
      aria-labelledby="related-works-title"
      className="mt-[16svh] grid gap-y-[4svh] px-(--board-gutter) text-label text-ink lg:grid-cols-[30fr_70fr]"
    >
      <h2 id="related-works-title" className="uppercase">
        Related {works.length === 1 ? "Work" : "Works"}
      </h2>
      <Reveal>
        <ul
          data-other-works
          className="grid grid-cols-2 gap-x-(--board-gutter) gap-y-8 md:grid-cols-3"
        >
          {works.map((work) => (
            <li key={work._id} data-reveal>
              <WorkTile work={work} />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
