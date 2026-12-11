import { Image } from "next-sanity/image";
import { IMAGE_RADIUS } from "@/lib/board";
import type { SanityImage } from "@/sanity/lib/types";

/**
 * The rounded images behind the lander (plan §4.1, R4: lander + About are
 * one screen, so this layer covers the lander only).
 *
 * Positions are fixed in code, not set in the CMS. Units: `svh` from the top
 * of the lander, `%`/`vw` across. Two sets:
 *   - base / md: portrait + 3 lander images in the band the lander keeps
 *     free between the socials and the statement
 *   - lg: portrait + all 6 lander images, in the gaps around the statement
 *     (left) and the socials / cards (right column)
 * Every image pops in during the loader (2.2, `data-pop`, in DOM order) and
 * is a static collider for the carrom letters (2.3). <ImageRepel> moves
 * and scales them away from the cursor (R5).
 */

type Slot = { className: string; sizes: string };

// Lander images 1–6, in pop-in order (after the portrait).
const LANDER: Slot[] = [
  {
    className:
      "top-[11svh] right-[6%] w-[28vw] md:top-[12svh] md:right-[10%] md:w-[20vw] lg:top-[8svh] lg:right-auto lg:left-[22%] lg:w-[12vw]",
    sizes: "(min-width: 1024px) 12vw, (min-width: 768px) 20vw, 28vw",
  },
  {
    className:
      "top-[25svh] left-[42%] w-[22vw] md:top-[24svh] md:left-[44%] md:w-[15vw] lg:top-[5svh] lg:left-[46%] lg:w-[10vw]",
    sizes: "(min-width: 1024px) 10vw, (min-width: 768px) 15vw, 22vw",
  },
  {
    className:
      "top-[22svh] right-[-6vw] w-[20vw] md:top-[22svh] md:right-[-3vw] md:w-[14vw] lg:top-[78svh] lg:right-auto lg:left-[3%] lg:w-[11vw]",
    sizes: "(min-width: 1024px) 11vw, (min-width: 768px) 14vw, 20vw",
  },
  {
    className: "hidden lg:block lg:top-[76svh] lg:left-[36%] lg:w-[12vw]",
    sizes: "12vw",
  },
  {
    className: "hidden lg:block lg:top-[33svh] lg:right-[-2vw] lg:w-[11vw]",
    sizes: "11vw",
  },
  {
    className: "hidden lg:block lg:top-[82svh] lg:left-[56%] lg:w-[8vw]",
    sizes: "8vw",
  },
];

const PORTRAIT: Slot = {
  className:
    "top-[12svh] left-[4%] w-[32vw] md:top-[11svh] md:left-[6%] md:w-[22vw] lg:top-[5svh] lg:right-[2%] lg:left-auto lg:w-[11vw]",
  sizes: "(min-width: 1024px) 11vw, (min-width: 768px) 22vw, 32vw",
};

export function BoardImages({
  lander,
  portrait,
}: {
  lander: SanityImage[];
  portrait?: SanityImage | null;
}) {
  const items = [
    ...(portrait ? [{ image: portrait, slot: PORTRAIT }] : []),
    ...lander
      .slice(0, LANDER.length)
      .map((image, i) => ({ image, slot: LANDER[i] })),
  ];

  return (
    <div
      aria-hidden
      data-board-layer
      className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-x-clip"
    >
      {items.map(({ image, slot }, i) =>
        image.asset ? (
          <div
            key={i}
            data-board-image={i}
            data-pop=""
            style={{ borderRadius: IMAGE_RADIUS }}
            className={`absolute aspect-square overflow-hidden bg-surface ${slot.className}`}
          >
            <Image
              src={image}
              alt=""
              fill
              sizes={slot.sizes}
              // Portrait + the 3 shown at every size are above the fold.
              preload={i < 4}
              placeholder={image.asset.metadata?.lqip ? "blur" : "empty"}
              className="object-cover"
            />
          </div>
        ) : null,
      )}
    </div>
  );
}
