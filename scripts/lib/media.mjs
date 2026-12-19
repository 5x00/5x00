/**
 * Web encodes for scripts/import-works.mjs, via ffmpeg (must be on PATH).
 *
 * Every helper returns a *spec* (a plain object). The import script collects
 * the specs, encodes each once into `.media-cache/out/` (cached by a hash of
 * the spec and the source file's size + mtime), then uploads the result.
 *
 *   image(src)            still, longest edge ≤ 2400, JPEG
 *   video(src, opts)      H.264 MP4, longest edge ≤ 1920; audio only if asked;
 *                         crop: "w:h:x:y" in source pixels (also on compose cells)
 *   compose(cells, opts)  muted loop of several clips tiled in a grid
 *   sheet(srcs, opts)     stills tiled in a grid on a flat background, JPEG
 *   frame(spec, at)       JPEG poster grabbed from an encoded video
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const CACHE = path.resolve(".media-cache");
const OUT = path.join(CACHE, "out");

export const image = (src, { max = 2400 } = {}) => ({ op: "image", src, max });

export const video = (
  src,
  { ss, t, max = 1920, audio = false, fps, crf, crop } = {},
) => ({ op: "video", src, ss, t, max, audio, fps, crf, crop });

/** cells: [{ src, ss, t?, speed?, crop? }]; every cell is cropped to cw×ch. */
export const compose = (cells, { t, cw, ch, cols = cells.length }) => ({
  op: "compose",
  cells,
  t,
  cw,
  ch,
  cols,
});

/** srcs: image paths; each is cropped to cw×ch, the grid centred on w×h. */
export const sheet = (srcs, { cols, cw, ch, gap, w, h, bg }) => ({
  op: "sheet",
  srcs,
  cols,
  cw,
  ch,
  gap,
  w,
  h,
  bg,
});

export const frame = (of, at = 0) => ({ op: "frame", of, at });

export const isSpec = (v) =>
  v && typeof v === "object" && typeof v.op === "string";
export const isVideo = (spec) => spec.op === "video" || spec.op === "compose";

function stamp(file) {
  const s = fs.statSync(file);
  return `${s.size}:${Math.round(s.mtimeMs)}`;
}

function sources(spec) {
  if (spec.op === "compose") return spec.cells.map((c) => c.src);
  if (spec.op === "sheet") return spec.srcs;
  if (spec.op === "frame") return [];
  return [spec.src];
}

export function specKey(spec) {
  const of = spec.op === "frame" ? specKey(spec.of) : undefined;
  const h = createHash("sha1")
    .update(
      JSON.stringify({ ...spec, of, stamps: sources(spec).map(stamp) }),
    )
    .digest("hex")
    .slice(0, 10);
  const base =
    spec.op === "frame"
      ? "poster"
      : spec.op === "compose" || spec.op === "sheet"
        ? "cover"
        : path.parse(spec.src).name;
  const name = base.replace(/[^a-z0-9]+/gi, "-").replace(/(^-|-$)/g, "");
  return `${name}-${h}.${isVideo(spec) ? "mp4" : "jpg"}`;
}

function run(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("ffmpeg", ["-hide_banner", "-v", "error", "-y", ...args]);
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`ffmpeg ${code}: ${err}\n${args.join(" ")}`)),
    );
  });
}

const fit = (max) =>
  `scale='min(${max},iw)':'min(${max},ih)':force_original_aspect_ratio=decrease:force_divisible_by=2`;

const X264 = (crf) => [
  "-c:v", "libx264", "-preset", "slow", "-profile:v", "high",
  "-crf", String(crf), "-pix_fmt", "yuv420p",
];

const inputs = (src, ss, t) => [
  ...(ss ? ["-ss", String(ss)] : []),
  ...(t ? ["-t", String(t)] : []),
  "-i", src,
];

/** Encode a spec (and anything it depends on); returns the output path. */
export async function encode(spec) {
  fs.mkdirSync(OUT, { recursive: true });
  const out = path.join(OUT, specKey(spec));
  if (fs.existsSync(out)) return out;
  const tmp = out.replace(/(\.\w+)$/, ".part$1");

  switch (spec.op) {
    case "image":
      await run([
        "-i", spec.src, "-frames:v", "1",
        "-vf", `${fit(spec.max)},format=yuvj420p`,
        "-q:v", "3", tmp,
      ]);
      break;
    case "sheet": {
      const { srcs, cols, cw, ch, gap, w, h, bg } = spec;
      const rows = Math.ceil(srcs.length / cols);
      const x0 = Math.round((w - (cols * cw + (cols - 1) * gap)) / 2);
      const y0 = Math.round((h - (rows * ch + (rows - 1) * gap)) / 2);
      const cells = srcs.map(
        (_, i) =>
          `[${i}:v]scale=${cw}:${ch}:force_original_aspect_ratio=increase,crop=${cw}:${ch},setsar=1[c${i}]`,
      );
      const lay = srcs.map((_, i) => {
        const x = x0 + (i % cols) * (cw + gap);
        const y = y0 + Math.floor(i / cols) * (ch + gap);
        return `[b${i}][c${i}]overlay=${x}:${y}[b${i + 1}]`;
      });
      await run([
        ...srcs.flatMap((s) => ["-i", s]),
        "-filter_complex",
        [
          `color=${bg}:s=${w}x${h},format=rgb24[b0]`,
          ...cells,
          ...lay,
          `[b${srcs.length}]format=yuvj420p[out]`,
        ].join(";"),
        "-map", "[out]", "-frames:v", "1", "-q:v", "3", tmp,
      ]);
      break;
    }
    case "frame": {
      const of = await encode(spec.of);
      await run([
        "-ss", String(spec.at), "-i", of, "-frames:v", "1",
        "-q:v", "3", tmp,
      ]);
      break;
    }
    case "video": {
      const vf = [spec.crop && `crop=${spec.crop}`, fit(spec.max), spec.fps && `fps=${spec.fps}`]
        .filter(Boolean)
        .join(",");
      await run([
        ...inputs(spec.src, spec.ss, spec.t),
        "-vf", vf,
        ...X264(spec.crf ?? (spec.audio ? 22 : 23)),
        "-maxrate", spec.audio ? "8M" : "6M", "-bufsize", "12M",
        ...(spec.audio ? ["-c:a", "aac", "-b:a", "160k"] : ["-an"]),
        "-movflags", "+faststart", tmp,
      ]);
      break;
    }
    case "compose": {
      const { cells, cw, ch, cols, t } = spec;
      const args = cells.flatMap((c) =>
        inputs(c.src, c.ss, c.speed ? (c.t ?? t) * c.speed : (c.t ?? t)),
      );
      const chains = cells.map(
        (c, i) =>
          `[${i}:v]${c.speed ? `setpts=PTS/${c.speed},` : ""}` +
          (c.crop ? `crop=${c.crop},` : "") +
          `scale=${cw}:${ch}:force_original_aspect_ratio=increase,` +
          `crop=${cw}:${ch},setsar=1,fps=24[v${i}]`,
      );
      const layout = cells
        .map((_, i) => `${(i % cols) * cw}_${Math.floor(i / cols) * ch}`)
        .join("|");
      const pads = cells.map((_, i) => `[v${i}]`).join("");
      await run([
        ...args,
        "-filter_complex",
        `${chains.join(";")};${pads}xstack=inputs=${cells.length}:layout=${layout}[out]`,
        "-map", "[out]", "-t", String(t),
        ...X264(23), "-maxrate", "8M", "-bufsize", "16M",
        "-an", "-movflags", "+faststart", tmp,
      ]);
      break;
    }
    default:
      throw new Error(`Unknown op ${spec.op}`);
  }
  fs.renameSync(tmp, out);
  return out;
}
