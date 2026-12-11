import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";
import type { SanityImage } from "@/sanity/lib/types";

const builder = createImageUrlBuilder({ projectId, dataset });

/**
 * Square, cropped CDN URL for an image (respects hotspot/crop), for places
 * that render a plain <img> outside next/image, e.g. the lander image trail.
 */
export function squareImageUrl(image: SanityImage, size: number) {
  return builder
    .image(image)
    .width(size)
    .height(size)
    .fit("crop")
    .auto("format")
    .quality(80)
    .url();
}

/** CDN URL at a given width (height optional, cropped to the hotspot). */
export function imageUrl(image: SanityImage, width: number, height?: number) {
  let b = builder.image(image).width(width).auto("format").quality(80);
  if (height) b = b.height(height).fit("crop");
  return b.url();
}
