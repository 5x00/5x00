import { Image } from "next-sanity/image";
import Link from "next/link";
import { IMAGE_RADIUS } from "@/lib/board";
import type { WorkListItem } from "@/sanity/lib/types";

/**
 * Square thumbnail with title and type under it, for Related and Other Works.
 * Put tiles in a `[data-other-works]` list so the others dim on hover.
 */
export function WorkTile({ work }: { work: WorkListItem }) {
  return (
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
            placeholder={work.thumbnail.asset.metadata?.lqip ? "blur" : "empty"}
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
  );
}
