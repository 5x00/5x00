import type { WorkListItem } from "@/sanity/lib/types";
import { Reveal } from "./Reveal";
import { WorkTile } from "./WorkTile";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Other Works (plan §5, open decision #5: every other work, same-type ones
 * first, minus the related ones; the order comes from getWork). Square thumbnails, 4 columns on
 * desktop and 2 on mobile, title and type under each. Hover / focus: the
 * thumbnail scales slightly and the other tiles dim (globals.css).
 */
export function OtherWorks({ works }: { works: WorkListItem[] }) {
  if (works.length === 0) return null;
  return (
    <section
      aria-labelledby="other-works-title"
      className="mt-[16svh] px-(--board-gutter) pb-[16svh] text-label text-ink"
    >
      <h2 id="other-works-title" className="uppercase">
        Other Works{" "}
        <span className="text-ink-muted tabular-nums">
          [ {pad(works.length)} ]
        </span>
      </h2>
      <Reveal className="mt-[4svh]">
        <ul
          data-other-works
          className="grid grid-cols-2 gap-x-(--board-gutter) gap-y-8 lg:grid-cols-4"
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
