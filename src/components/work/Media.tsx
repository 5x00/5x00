"use client";

import MuxPlayer from "@mux/mux-player-react/lazy";
import { Image } from "next-sanity/image";
import { useEffect, useRef } from "react";
import { IMAGE_RADIUS } from "@/lib/board";
import { usePrefersReducedMotion } from "@/lib/reduced-motion";
import { imageUrl } from "@/sanity/lib/image";
import type { Media as MediaData, SanityImage } from "@/sanity/lib/types";

type Props = {
  media: MediaData;
  /** next/image sizes for the rendered width. */
  sizes: string;
  /** Force an aspect ratio (w / h); default: the image's own. */
  aspect?: number;
  priority?: boolean;
  className?: string;
};

const DEFAULT_ASPECT = 16 / 9;
const POSTER_WIDTH = 1600;

const aspectOf = (img?: SanityImage | null) =>
  img?.asset?.metadata?.dimensions?.aspectRatio;

/** Play the box's video while it is in view, pause it when it leaves. */
function usePlayInView(
  ref: React.RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const box = ref.current;
    if (!box || !enabled) return;
    const io = new IntersectionObserver(([entry]) => {
      const el = box.querySelector<HTMLMediaElement>("video, mux-player");
      if (!el) return;
      if (entry.isIntersecting) el.play()?.catch(() => {});
      else el.pause();
    });
    io.observe(box);
    return () => io.disconnect();
  }, [ref, enabled]);
}

/**
 * One piece of work media (plan §3.1 `media`, §5): an image, a short video
 * file, or a Mux video (open decision #6). Rounded like every board image.
 *
 * Videos marked "autoplay muted loop" play only while in view and have no
 * controls. Reduced motion: they don't autoplay; they show controls instead.
 * Other videos are normal players with controls. The box keeps its aspect
 * ratio before anything loads (no layout shift).
 */
export function Media({
  media,
  sizes,
  aspect,
  priority,
  className = "",
}: Props) {
  const reduced = usePrefersReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const loop = !!media.autoplayLoop && !reduced;
  const ratio =
    aspect ?? aspectOf(media.image) ?? aspectOf(media.poster) ?? DEFAULT_ASPECT;

  usePlayInView(box, loop && media.kind !== "image");

  const poster = media.poster?.asset
    ? imageUrl(media.poster, POSTER_WIDTH)
    : undefined;

  let content: React.ReactNode = null;
  if (media.kind === "image" && media.image?.asset) {
    content = (
      <Image
        src={media.image}
        alt={media.image.alt ?? ""}
        fill
        sizes={sizes}
        priority={priority}
        placeholder={media.image.asset.metadata?.lqip ? "blur" : "empty"}
        className="object-cover"
      />
    );
  } else if (media.kind === "file" && media.videoUrl) {
    content = (
      <video
        src={media.videoUrl}
        poster={poster}
        muted={loop}
        loop={loop}
        playsInline
        controls={!loop}
        preload={loop ? "metadata" : "none"}
        aria-label={media.poster?.alt}
        className="absolute inset-0 size-full object-cover"
      />
    );
  } else if (media.kind === "mux" && media.muxPlaybackId) {
    content = (
      <MuxPlayer
        playbackId={media.muxPlaybackId}
        poster={poster}
        muted={loop}
        loop={loop}
        playsInline
        loading="viewport"
        title={media.poster?.alt}
        className="absolute inset-0 size-full"
        style={{
          "--media-object-fit": "cover",
          ...(loop ? { "--controls": "none" } : {}),
        }}
      />
    );
  }

  return (
    <div
      ref={box}
      className={`relative overflow-hidden bg-surface ${className}`}
      style={{ aspectRatio: ratio, borderRadius: IMAGE_RADIUS }}
    >
      {content}
    </div>
  );
}
