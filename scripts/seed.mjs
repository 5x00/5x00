/**
 * Seed placeholder content (plan §3.4): 5 work types, 12 works, the home
 * page and site settings, with photos from picsum.photos.
 *
 *   pnpm seed
 *
 * Safe to re-run:
 *   - works and work types use fixed `seed-*` ids and are replaced;
 *   - homePage / siteSettings are only created if missing, so Studio edits
 *     are never overwritten;
 *   - image uploads are de-duplicated by Sanity (same bytes, same asset).
 */
import { createClient } from "@sanity/client";

const {
  NEXT_PUBLIC_SANITY_PROJECT_ID,
  NEXT_PUBLIC_SANITY_DATASET,
  SANITY_API_WRITE_TOKEN,
} = process.env;
if (
  !NEXT_PUBLIC_SANITY_PROJECT_ID ||
  !NEXT_PUBLIC_SANITY_DATASET ||
  !SANITY_API_WRITE_TOKEN
) {
  console.error(
    "Missing Sanity env vars. Run with: node --env-file=.env.local scripts/seed.mjs",
  );
  process.exit(1);
}

const client = createClient({
  projectId: NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: NEXT_PUBLIC_SANITY_DATASET,
  token: SANITY_API_WRITE_TOKEN,
  apiVersion: "2025-02-19",
  useCdn: false,
});

let keyCounter = 0;
const key = () => `k${(++keyCounter).toString(36).padStart(5, "0")}`;

// ---------------------------------------------------------------- images
const POOL_SIZE = 20;

async function uploadPool() {
  const refs = [];
  for (let i = 1; i <= POOL_SIZE; i++) {
    const url = `https://picsum.photos/seed/5x00-${i}/1600/1600`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
    const buffer = Buffer.from(await res.arrayBuffer());
    const asset = await client.assets.upload("image", buffer, {
      filename: `seed-${String(i).padStart(2, "0")}.jpg`,
    });
    refs.push(asset._id);
    process.stdout.write(`\r  images ${i}/${POOL_SIZE}`);
  }
  process.stdout.write("\n");
  return refs;
}

const img = (assetId, alt, type = "altImage") => ({
  _type: type,
  alt,
  asset: { _type: "reference", _ref: assetId },
  hotspot: {
    _type: "sanity.imageHotspot",
    x: 0.5,
    y: 0.5,
    width: 1,
    height: 1,
  },
});
const member = (value) => ({ _key: key(), ...value });
const mediaImage = (assetId, alt) => ({
  _type: "media",
  kind: "image",
  image: img(assetId, alt),
});

// ---------------------------------------------------------------- content
const TYPES = [
  { slug: "cg-ai", title: "CG+AI Visualization" },
  { slug: "film", title: "Generative Film" },
  { slug: "campaign", title: "Campaign" },
  { slug: "pipeline", title: "Pipeline / Tools" },
  { slug: "web", title: "Web" },
];

const WORKS = [
  ["Low Tide Atlas", "Northwind", 2026, ["cg-ai", "campaign"]],
  ["Paper Moons", "Halcyon Records", 2025, ["film"]],
  ["Glass Orchard", "Verde & Co", 2025, ["cg-ai"]],
  ["Signal Garden", "Arc Labs", 2025, ["pipeline", "web"]],
  ["Monsoon Kit", "Kerala Tourism Board", 2024, ["campaign", "film"]],
  ["Slow Machines", "Fieldwork", 2024, ["film", "cg-ai"]],
  ["Index of Rooms", "Studio Pallas", 2024, ["web"]],
  ["Copper Weather", "Anvil Audio", 2023, ["campaign"]],
  ["Field Notes 03", "Self-initiated", 2023, ["cg-ai"]],
  ["Night Market", "Spice Route", 2022, ["film", "campaign"]],
  ["Render Farm Tools", "Internal", 2022, ["pipeline"]],
  ["Coastline Study", "Self-initiated", 2021, ["cg-ai", "film"]],
];

const ROLES = [
  "Creative direction, CG, AI pipeline",
  "Direction, edit",
  "Creative direction, art direction",
  "Pipeline design, tooling",
];

const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
const rank = (i) => `0|1000${(i * 8).toString(36).padStart(2, "0")}:`;

function textBlock(text) {
  return member({
    _type: "textBlock",
    body: [
      {
        _key: key(),
        _type: "block",
        style: "normal",
        markDefs: [],
        children: [{ _key: key(), _type: "span", marks: [], text }],
      },
    ],
  });
}

function buildWork([title, clientName, year, typeSlugs], i, pool) {
  const at = (n) => pool[(i * 3 + n) % pool.length];
  const alt = `${title}, placeholder image`;
  return {
    _id: `seed-work-${String(i + 1).padStart(2, "0")}`,
    _type: "work",
    orderRank: rank(i),
    title,
    slug: { _type: "slug", current: slugify(title) },
    client: clientName,
    year,
    workTypes: typeSlugs.map((s) =>
      member({ _type: "reference", _ref: `seed-workType-${s}` }),
    ),
    role: ROLES[i % ROLES.length],
    summary: `Placeholder summary for ${title}. A short line about the brief, the idea and what was made.`,
    thumbnail: img(at(0), alt),
    cardImage: img(at(1), alt),
    cover: mediaImage(at(2), alt),
    gallery: [
      member({ _type: "imageBlock", layout: "full", image: img(at(3), alt) }),
      textBlock("Placeholder text block. Replace with notes on the process."),
      member({
        _type: "pairBlock",
        items: [member(mediaImage(at(4), alt)), member(mediaImage(at(5), alt))],
      }),
      member({ _type: "imageBlock", layout: "half", image: img(at(6), alt) }),
      member({ _type: "imageBlock", layout: "half", image: img(at(7), alt) }),
      ...(i % 3 === 0
        ? [
            member({
              _type: "imageBlock",
              layout: "third",
              image: img(at(8), alt),
              caption: "Detail",
            }),
          ]
        : []),
    ],
    credits: [
      member({ _type: "labelValue", label: "Client", value: clientName }),
      member({
        _type: "labelValue",
        label: "Creative direction",
        value: "Subin Krishna",
      }),
    ],
  };
}

// ---------------------------------------------------------------- run
async function main() {
  console.log(
    `Seeding ${NEXT_PUBLIC_SANITY_PROJECT_ID}/${NEXT_PUBLIC_SANITY_DATASET}`,
  );
  const pool = await uploadPool();

  const tx = client.transaction();
  TYPES.forEach((t, order) =>
    tx.createOrReplace({
      _id: `seed-workType-${t.slug}`,
      _type: "workType",
      title: t.title,
      slug: { _type: "slug", current: t.slug },
      order,
    }),
  );
  const works = WORKS.map((w, i) => buildWork(w, i, pool));
  works.forEach((w) => tx.createOrReplace(w));

  tx.createIfNotExists({
    _id: "homePage",
    _type: "homePage",
    heroLine1: "Hello I'm",
    heroLine2: "Subin Krishna",
    tagline: "CREATIVE DIRECTION & PRODUCTION",
    heroImages: pool
      .slice(0, 6)
      .map((id, n) => member(img(id, `Lander image ${n + 1}`))),
    boardLabels: ["Kozhikode, IN", "Est. 2014", "01–09."],
    aboutLabel: "About me",
    aboutText:
      "Hello, I'm Subin Krishna. Placeholder about text: a creative director and producer working across CG, AI and film. Replace this in Studio.",
    portrait: img(pool[6], "Portrait of Subin Krishna (placeholder)"),
    aboutImages: [
      member(img(pool[7], "About image 1")),
      member(img(pool[8], "About image 2")),
    ],
    profileFacts: [
      member({
        _type: "labelValue",
        label: "Position",
        value: "Creative Director",
      }),
      member({ _type: "labelValue", label: "Experience", value: "10+ years" }),
      member({
        _type: "labelValue",
        label: "Current company",
        value: "day-dream",
      }),
      member({ _type: "labelValue", label: "Focus", value: "CG, AI, film" }),
    ],
    location: "Kozhikode, Kerala, IN",
    timeZone: "Asia/Kolkata",
    selectedWorks: works
      .slice(0, 6)
      .map((w) => member({ _type: "reference", _ref: w._id })),
  });

  tx.createIfNotExists({
    _id: "siteSettings",
    _type: "siteSettings",
    email: "design.subink@gmail.com",
    instagramUrl: "https://www.instagram.com/",
    linkedinUrl: "https://www.linkedin.com/",
    showreelUrl: "https://youtu.be/fgxBCmNcXcw",
    footerHeadline: "Let's make something [→]",
    seo: {
      title: "5x00 — Subin Krishna",
      description: "Creative direction & production.",
    },
  });

  const result = await tx.commit();
  console.log(`Done: ${result.results.length} documents written.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
