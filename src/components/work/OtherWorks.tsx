import { Image } from "next-sanity/image";
import Link from "next/link";
import { IMAGE_RADIUS } from "@/lib/board";
import type { WorkListItem } from "@/sanity/lib/types";
import { Reveal } from "./Reveal";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Other Works (plan §5, open decision #5: every other work, same-type ones
 * first; the order comes from getWork). Square thumbnails, 4 columns on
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
              <Link
                href={`/work/${work.slug}`}
                className="group block transition-opacity duration-(--motion-base) ease-expo-out outline-none"
              >
                <span
                  className="relative block aspect-square overflow-hidden bg-surface"
                  style={{ borderRadius: IMAGE_RADIUS }}
                >
                  {work.thumbnail?.asset && (
                    <Image
                      src={work.thumbnail}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      placeholder={
                        work.thumbnail.asset.metadata?.lqip ? "blur" : "empty"
                      }
                      className="object-cover transition-transform duration-(--motion-base) ease-expo-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04] motion-reduce:transition-none"
                    />
                  )}
                </span>
                <span className="mt-2 block font-bold text-ink-strong group-focus-visible:underline">
                  {work.title}
                </span>
                <span className="block text-ink-muted uppercase">
                  {work.types?.map((t) => t.title).join(", ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
