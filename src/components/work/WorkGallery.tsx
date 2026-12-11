import { PortableText, type PortableTextBlock } from "next-sanity";
import type { GalleryBlock } from "@/sanity/lib/types";
import { Media } from "./Media";
import { Reveal } from "./Reveal";

// Literal classes so Tailwind sees them. Below md every block is full width.
const SPAN = {
  full: { cls: "col-span-12", sizes: "100vw" },
  half: {
    cls: "col-span-12 md:col-span-6",
    sizes: "(min-width: 768px) 50vw, 100vw",
  },
  third: {
    cls: "col-span-12 md:col-span-4",
    sizes: "(min-width: 768px) 33vw, 100vw",
  },
} as const;

const span = (layout?: string) =>
  SPAN[(layout as keyof typeof SPAN) ?? "full"] ?? SPAN.full;

function Caption({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <figcaption className="mt-2 text-ink-muted uppercase">
      [ {text} ]
    </figcaption>
  );
}

/**
 * Gallery blocks in order on the 12-column grid (plan §5): full / half /
 * third snap to 12 / 6 / 4 columns; a pair is two halves; text sits in the
 * board's middle column. Each block fades up as it enters (<Reveal>).
 */
export function WorkGallery({ blocks }: { blocks: GalleryBlock[] }) {
  if (blocks.length === 0) return null;
  return (
    <Reveal className="mt-[10svh] grid grid-cols-12 gap-x-(--board-gutter) gap-y-[6svh] px-(--board-gutter) text-label text-ink">
      {blocks.map((block) => {
        switch (block._type) {
          case "imageBlock": {
            const { cls, sizes } = span(block.layout);
            return (
              <figure key={block._key} data-reveal className={cls}>
                <Media
                  media={{ kind: "image", image: block.image }}
                  sizes={sizes}
                />
                <Caption text={block.caption} />
              </figure>
            );
          }
          case "videoBlock": {
            const { cls, sizes } = span(block.layout);
            return (
              <figure key={block._key} data-reveal className={cls}>
                <Media media={block.video} sizes={sizes} />
                <Caption text={block.caption} />
              </figure>
            );
          }
          case "pairBlock":
            return (
              <figure
                key={block._key}
                data-reveal
                className="col-span-12 grid grid-cols-1 gap-(--board-gutter) md:grid-cols-2"
              >
                {(block.items ?? []).map((item, i) => (
                  <Media
                    key={i}
                    media={item}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    // Same height side by side: the first item's ratio wins.
                    aspect={
                      block.items[0]?.image?.asset?.metadata?.dimensions
                        ?.aspectRatio ?? undefined
                    }
                  />
                ))}
                <Caption text={block.caption} />
              </figure>
            );
          case "textBlock":
            return (
              <div
                key={block._key}
                data-reveal
                className="col-span-12 text-statement text-ink-strong md:col-span-8 lg:col-span-5 lg:col-start-5 [&_p+p]:mt-[1em]"
              >
                <PortableText value={block.body as PortableTextBlock[]} />
              </div>
            );
        }
      })}
    </Reveal>
  );
}
