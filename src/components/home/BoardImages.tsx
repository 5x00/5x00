import { Image } from "next-sanity/image";
import type { SanityImage } from "@/sanity/lib/types";

/**
 * The scattered images behind the lander and About (plan §4.1 + R1). One
 * layer spans both sections so images can sit across the boundary and the
 * two screens read as one background.
 *
 * Positions are fixed in code, not set in the CMS. Units: `svh` from the top
 * of the lander (About starts at 100svh), `%`/`vw` across. Two sets:
 *   - base (phones) and md (tablets): 4 lander images + portrait + 1 About image
 *   - lg: all 6 lander images + portrait + 2 About images
 * `data-board-image` gives the pop-in order for the loader (2.2) and marks
 * the images as colliders for the carrom physics (2.3).
 */

type Slot = { className: string; sizes: string };

// Lander images 1–6, in pop-in order. L4 and L6 straddle into About.
const LANDER: Slot[] = [
  {
    className:
      "top-[17svh] right-[6%] w-[34vw] md:top-[14svh] md:right-[8%] md:w-[22vw] lg:top-[13svh] lg:right-auto lg:left-[21%] lg:w-[15vw]",
    sizes: "(min-width: 1024px) 15vw, (min-width: 768px) 22vw, 34vw",
  },
  {
    className:
      "top-[66svh] left-[8%] w-[30vw] md:top-[80svh] md:left-[6%] md:w-[20vw] lg:top-[26svh] lg:right-[-3vw] lg:left-auto lg:w-[14vw]",
    sizes: "(min-width: 1024px) 14vw, (min-width: 768px) 20vw, 30vw",
  },
  {
    className:
      "top-[72svh] right-[-4vw] w-[36vw] md:top-[62svh] md:right-[-3vw] md:w-[24vw] lg:top-[74svh] lg:right-auto lg:left-[2%] lg:w-[15vw]",
    sizes: "(min-width: 1024px) 15vw, (min-width: 768px) 24vw, 36vw",
  },
  {
    className:
      "top-[90svh] left-[40%] w-[28vw] md:top-[90svh] md:left-[46%] md:w-[20vw] lg:top-[82svh] lg:left-[58%] lg:w-[15vw]",
    sizes: "(min-width: 1024px) 15vw, (min-width: 768px) 20vw, 28vw",
  },
  {
    className: "hidden lg:block lg:top-[58svh] lg:right-[5%] lg:w-[10vw]",
    sizes: "10vw",
  },
  {
    className: "hidden lg:block lg:top-[96svh] lg:left-[24%] lg:w-[11vw]",
    sizes: "11vw",
  },
];

// About: portrait first, then the extra images.
const PORTRAIT: Slot = {
  className:
    "top-[104svh] right-[6%] w-[30vw] md:top-[106svh] md:right-[8%] md:w-[22vw] lg:top-[128svh] lg:right-auto lg:left-[4%] lg:w-[16vw]",
  sizes: "(min-width: 1024px) 16vw, (min-width: 768px) 22vw, 30vw",
};
const ABOUT: Slot[] = [
  {
    className:
      "top-[100svh] left-[-4vw] w-[26vw] md:top-[102svh] md:left-[-3vw] md:w-[18vw] lg:top-[110svh] lg:right-[4%] lg:left-auto lg:w-[12vw]",
    sizes: "(min-width: 1024px) 12vw, (min-width: 768px) 18vw, 26vw",
  },
  {
    className: "hidden lg:block lg:top-[160svh] lg:right-[-2vw] lg:w-[14vw]",
    sizes: "14vw",
  },
];

export function BoardImages({
  lander,
  portrait,
  about = [],
}: {
  lander: SanityImage[];
  portrait?: SanityImage | null;
  about?: SanityImage[];
}) {
  const items = [
    ...lander.slice(0, LANDER.length).map((image, i) => ({
      image,
      slot: LANDER[i],
      preload: i < 4, // the 4 shown at every size
      pop: true,
    })),
    ...(portrait
      ? [{ image: portrait, slot: PORTRAIT, preload: false, pop: false }]
      : []),
    ...about.slice(0, ABOUT.length).map((image, i) => ({
      image,
      slot: ABOUT[i],
      preload: false,
      pop: false,
    })),
  ];

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-x-clip"
    >
      {items.map(({ image, slot, preload, pop }, i) =>
        image.asset ? (
          <div
            key={i}
            data-board-image={i}
            // Lander images pop in during the intro (2.2).
            data-pop={pop ? "" : undefined}
            className={`absolute aspect-square overflow-hidden bg-surface ${slot.className}`}
          >
            <Image
              src={image}
              alt=""
              fill
              sizes={slot.sizes}
              preload={preload}
              placeholder={image.asset.metadata?.lqip ? "blur" : "empty"}
              className="object-cover"
            />
          </div>
        ) : null,
      )}
    </div>
  );
}
