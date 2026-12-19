/**
 * Import the real works into Sanity (replaces the `seed-work-*` placeholders).
 *
 *   node --env-file=.env.local scripts/import-works.mjs            encode + upload + write
 *   node --env-file=.env.local scripts/import-works.mjs --encode   encode only (no Sanity)
 *   … --only a,b    just these works (by id, e.g. puravankara); leaves types,
 *                   the home page and settings alone
 *   … --fields a,b  with --only: set just these fields on the existing works
 *                   (e.g. cover,gallery), keeping every other Studio edit
 *   … --overwrite   also replace existing works / types and reset the home
 *                   page fields (discards Studio edits to them)
 *
 * Sources are the original project files on disk (paths below) plus the
 * images embedded in Portfolio-2026-Motion.pdf, pre-extracted to
 * `.media-cache/pdf/pNN_i.jpg` (page, index). Encodes are cached in
 * `.media-cache/out/`, uploads in `.media-cache/uploads.json`, so re-runs only
 * do what changed. Work documents use fixed `work-<slug>` ids. Without
 * --overwrite a re-run only creates works (and fields) that don't exist yet,
 * so edits made in Studio are kept.
 */
import { createClient } from "@sanity/client";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  CACHE,
  compose,
  encode,
  frame,
  image,
  isSpec,
  isVideo,
  sheet,
  specKey,
  video,
} from "./lib/media.mjs";

const ENCODE_ONLY = process.argv.includes("--encode");
const OVERWRITE = process.argv.includes("--overwrite");
const onlyAt = process.argv.indexOf("--only");
const ONLY = onlyAt > 0 ? process.argv[onlyAt + 1].split(",") : null;
const fieldsAt = process.argv.indexOf("--fields");
const FIELDS = fieldsAt > 0 ? process.argv[fieldsAt + 1].split(",") : null;
if (FIELDS && !ONLY) throw new Error("--fields needs --only");

// ---------------------------------------------------------------- sources
const EXP = "E:/Work/day-dream.studio/Explorations";
const AGODA = `${EXP}/17 Agoda Migratory Birds`;
const AT = `${EXP}/16 American Tourister Haul`;
const OMEGA = `${EXP}/14 Omega Speedmaster`;
const CLIENT = "E:/Work/Client Projects";
const HILUX = `${CLIENT}/Arjun Menon/Toyota Hilux`;
const GLANZA = `${CLIENT}/Arjun Menon/Toyota Glanza/Showcase`;
const SLAVIA = `${CLIENT}/Skoda Slavia Statics/Production/Monte Carlo/KV7`;
const KLUDI = `${CLIENT}/Kludi/Showcase`;
const COSTA = "C:/Users/subin/Downloads/Telegram Desktop";
const SHORTS = "E:/Work/5x00.art/Explorations/2026";
const PERSONAL = "E:/Work/_Personal";
const PONY = "E:/Work/Pony";
const BLOBIT = `${EXP}/11 Blobit Promotions`;
const BLOBIT_GRAPH = "C:/Users/subin/Videos/Desktop/Desktop 2026.03.23 - 11.53.51.02.mp4";
const LANDER = "E:/Work/day-dream.studio/website/assets/lander-new";
const pv = (n) => `${CLIENT}/Puravankara/pass-2/v2/${n}.png`;
const CAROUSELS = `${EXP}/#Carousels/carousel-studio`;
const slide = (post, n) => `${CAROUSELS}/output/${post}/png/0${n}.png`;
/** Advanced Motion scenes made from the studio's own carousels. */
const scene = (name) => `${CAROUSELS}/scenes/${name}-9x16/video.mp4`;
/** Advanced Motion examples made from famous brands' public websites (in the git-ignored cache). */
const brandScene = (name) =>
  path.join(CACHE, "motion-examples", "scenes", `2026-12-19-${name}-9x16`, "video.mp4");
/** Lab: personal realtime / AR work, 2022-23. LAB holds the graphics made from their files. */
const LAB = path.join(CACHE, "labs");
const HOUSE = `${PERSONAL}/2023/VR Stuff/House Scan/showcase/fin/showcase_YT.mp4`;
const META = `${PERSONAL}/2022/Metaverse Prototype/showcase`;
const OUTLAW = `${PERSONAL}/2022/The Outlaw Projekt`;
const AR = `${OUTLAW}/nft-viewer/showcase`;
const otlw = (file) =>
  `${OUTLAW}/outlaws/otlw-#001 (nsx)/test-renders/environment-tests/edit/${file}`;
// The rooms' wall signs show a wallet address. LAB's meta-*.mp4 clips have it
// painted out; in the rest, 1280 wide keeps it unreadable.
const META_MAX = 1280;
/** Portrait for the About / trail; copied in by hand (not in the repo). */
const PORTRAIT = path.join(CACHE, "src", "portrait.jpg");
const pdf = (id) => path.join(CACHE, "pdf", `${id}.jpg`);

const FILMS = {
  agoda: (m) => `${AGODA}/Exports/Final/Agoda Birds - ${m}.mp4`,
  at: (m) => `${AT}/Exports/Final/${m}.mp4`,
  costa: `${COSTA}/Costa Coffee - Final-1080p.mp4`,
  costaCG: `${COSTA}/Scene-10000-0192.mp4`,
  luttappi: `${SHORTS}/Luttappi Mayhem/Luttappi Final.mp4`,
  cook: `${SHORTS}/Let Us Cook/TimeToCook_v2.mp4`,
  swagger: `${SHORTS}/Vallyangadi Swagger/Comp Upscaled_1.mp4`,
  invis: (n) => `${SHORTS}/Invisible Humans/Invis ${n} 4K.mp4`,
  rock: `${PERSONAL}/2023/C4D Exploration/Rock Cloth Sim/renders/renders_s.mp4`,
  fluid: `${PERSONAL}/2026/AI/Fluid RnD/scene-full-AST-2-creativity-medium-sharpness-medium-HD-fps-60.mp4`,
  truck: `${PERSONAL}/2026/Houdini/IceCream Truck/renders/IceCreamTruck-f.mp4`,
  omnipunk: `${PERSONAL}/2021/Omnipunk/HipEdit/Render/Final_tagged.mp4`,
};

// ---------------------------------------------------------------- builders
let keyCounter = 0;
const key = () => `i${(++keyCounter).toString(36).padStart(5, "0")}`;
const member = (v) => ({ _key: key(), ...v });

const altImage = (spec, alt, hx = 0.5, hy = 0.5) => ({
  _type: "altImage",
  alt,
  asset: spec,
  hotspot: { _type: "sanity.imageHotspot", x: hx, y: hy, width: 1, height: 1 },
});

/** Image media. */
const still = (src, alt, hx, hy) => ({
  _type: "media",
  kind: "image",
  image: altImage(isSpec(src) ? src : image(src), alt, hx, hy),
});

/** Video media from an encode spec; poster grabbed at `at` s of the encode. */
const clip = (spec, alt, { at = 1, loop } = {}) => ({
  _type: "media",
  kind: "file",
  videoFile: { _type: "file", asset: spec },
  poster: altImage(frame(spec, at), alt),
  autoplayLoop: loop ?? !spec.audio,
});
/** A film with sound: click to play, with controls. */
const film = (src, alt, { at, ...opts } = {}) =>
  clip(video(src, { audio: true, ...opts }), alt, { at, loop: false });
/** A muted autoplay loop. */
const loop = (src, alt, { at, ...opts } = {}) =>
  clip(video(src, opts), alt, { at, loop: true });

const text = (...paras) =>
  member({
    _type: "textBlock",
    body: paras.map((p) => ({
      _key: key(),
      _type: "block",
      style: "normal",
      markDefs: [],
      children: [{ _key: key(), _type: "span", marks: [], text: p }],
    })),
  });
const img = (src, alt, layout = "full", caption) =>
  member({
    _type: "imageBlock",
    image: altImage(isSpec(src) ? src : image(src), alt),
    layout,
    ...(caption && { caption }),
  });
const vid = (media, layout = "full", caption) =>
  member({ _type: "videoBlock", video: media, layout, ...(caption && { caption }) });
const pair = (a, b, caption) =>
  member({
    _type: "pairBlock",
    items: [member(a), member(b)],
    ...(caption && { caption }),
  });
const credits = (obj) =>
  Object.entries(obj).map(([label, value]) =>
    member({ _type: "labelValue", label, value }),
  );

// 9:16 clips three across ≈ 16:9, the cover's ratio.
const VERT3 = { cw: 640, ch: 1138 };

// ---------------------------------------------------------------- works
/**
 * Work types, in filter order. `id` is the document id suffix
 * (seed-workType-<id>) that works reference in `types`; it predates the
 * renamed titles and slugs, so it is kept to avoid re-pointing every work.
 */
const TYPES = [
  { id: "film", slug: "motion", title: "Motion" },
  { id: "image", slug: "image", title: "Image" },
  { id: "cg-ai", slug: "agents-pipelines", title: "Agents / Pipelines" },
  { id: "pipeline", slug: "pipeline", title: "Tools / Systems" },
  { id: "exploration", slug: "lab", title: "Lab" },
];

const MARKETS = [
  ["India", "India · Delhi", "a black-necked crane in Delhi"],
  ["Thai", "Thailand · Bangkok", "a migratory bird in Bangkok"],
  ["Korea", "South Korea · Seoul", "a migratory bird in Seoul"],
  ["Japan", "Japan · Tokyo", "a migratory bird in Tokyo"],
];

const WORKS = [
  {
    slug: "agoda-migratory-birds",
    title: "Agoda — Migratory Birds",
    clientRole: "spec",
    client: "Agoda (spec ad)",
    year: 2026,
    types: ["film", "exploration"],
    role: "Concept, CG blockout, AI generation, edit",
    summary:
      "The goal was to explore how one ad concept could be localised for four markets by intelligently swapping the subject, the environment and every secondary character. Each version follows a migratory bird from its own city who discovers the Agoda app, and just how cheap it is to migrate, then travels comfortably by flight without breaking the bank.",
    cover: clip(
      compose(
        MARKETS.map(([m]) => ({ src: FILMS.agoda(m), ss: 0.5 })),
        { t: 10, cw: 960, ch: 540, cols: 2 },
      ),
      "The four market versions of the Agoda film playing in a two-by-two grid",
      { at: 1 },
    ),
    card: [frame(video(FILMS.agoda("India"), { audio: true }), 1), "A cartoon bird in thick glasses checks the Agoda app on a phone in a busy Delhi market"],
    gallery: [
      text(
        "One film, four markets. The concept stays the same; the bird, its city, the app screens, the prices and the people around it change for each market.",
      ),
      ...MARKETS.map(([m, label, who]) =>
        vid(
          film(FILMS.agoda(m), `Agoda spec ad, ${label} version: ${who} books a cheap flight on the app`, { at: m === "India" ? 1 : 3 }),
          "half",
          label,
        ),
      ),
      text(
        "Directed with CG. Every shot was blocked out in Blender first, locking camera, timing and staging, then generated to match.",
      ),
      vid(
        loop(`${AGODA}/Blockouts/Blockout 1.mp4`, "Grey CG blockout of the Agoda film: the bird with its phone, flying, and seated in the plane cabin", { at: 4 }),
        "full",
        "CG blockout · Blender",
      ),
    ],
    credits: credits({
      Type: "Spec ad, not commissioned by Agoda",
      Tools: "Blender, Seedance, Claude, Topaz Labs, After Effects",
    }),
  },
  {
    slug: "american-tourister-haul",
    title: "American Tourister — Haul",
    clientRole: "spec",
    client: "American Tourister (spec ad)",
    year: 2026,
    types: ["film", "exploration"],
    role: "Concept, CG blockout, AI generation, edit",
    summary:
      "A spec ad made to explore how CG blockouts can direct a full AI film, and how one quirky setting can be localised into three versions for India, Japan and Thailand by changing the lead character, the setting and the social context around them.",
    cover: clip(
      compose(
        [
          { src: FILMS.at("India"), ss: 8.9 },
          { src: FILMS.at("Japan"), ss: 8.9 },
          { src: FILMS.at("Thai"), ss: 8.9 },
          { src: `${AT}/Blockout Anim/Blockout Template.mp4`, ss: 8 },
        ],
        { t: 6.2, cw: 960, ch: 540, cols: 2 },
      ),
      "The India, Japan and Thailand versions of the American Tourister film beside the CG blockout",
      { at: 1 },
    ),
    card: [frame(video(FILMS.at("India"), { audio: true }), 13), "An open American Tourister suitcase packed with gifts and pickles on an airport floor", 0.45],
    gallery: [
      text(
        "One film, three markets. A traveller tries to fit a whole family's gifts into one suitcase at check-in; each version recasts the lead, the airport and the haul for India, Japan and Thailand.",
      ),
      vid(film(FILMS.at("India"), "American Tourister spec ad, India version: a young woman wheels an overloaded trolley through an airport", { at: 4 }), "full", "India"),
      vid(film(FILMS.at("Japan"), "American Tourister spec ad, Japan version at an airport check-in counter", { at: 10 }), "half", "Japan"),
      vid(film(FILMS.at("Thai"), "American Tourister spec ad, Thailand version at an airport check-in counter", { at: 10 }), "half", "Thailand"),
      text(
        "Directed with CG. The whole film was animated as a simple Blender blockout first, so every AI shot follows a planned camera, layout and timing.",
      ),
      vid(
        loop(`${AT}/Blockout Anim/Blockout Template.mp4`, "Colourful CG blockout of the airport scene: a figure pushes a trolley stacked with boxes", { at: 7 }),
        "full",
        "CG blockout · Blender",
      ),
    ],
    credits: credits({
      Type: "Spec ad, not commissioned by American Tourister",
      Tools: "Blender, Seedance, Topaz Labs, Claude, After Effects",
    }),
  },
  {
    slug: "costa-coffee-ksa",
    title: "Costa Coffee KSA",
    clientRole: "agency",
    client: "Art Leaves A Mark",
    year: 2026,
    types: ["film"],
    role: "Shot planning, CG blockout, AI generation, edit, sound, grade",
    summary:
      "A TVC-style campaign film for Costa Coffee in Saudi Arabia, taken from a rough concept through shot planning, generation, editing, sound design and colour grading. Key shots were blocked out in CG first, then generated to match, with Arabic kinetic type, product motion and packshots finished in After Effects.",
    cover: clip(
      compose(
        [
          { src: FILMS.costaCG, ss: 0, speed: 1.305 },
          { src: FILMS.costa, ss: 0 },
          { src: FILMS.costa, ss: 34.5 },
        ],
        { t: 5.25, ...VERT3 },
      ),
      "Costa Coffee KSA: the CG blockout, the final shot and a product shot side by side",
      { at: 2 },
    ),
    card: [frame(video(FILMS.costa, { audio: true }), 10), "Milk pours into an iced Costa Coffee glass"],
    gallery: [
      text("Vertical TVC for Costa Coffee in Saudi Arabia."),
      vid(film(FILMS.costa, "Costa Coffee KSA vertical advert", { at: 2 }), "third", "Final film"),
      vid(loop(FILMS.costaCG, "Grey CG blockout of the opening café shot", { at: 2 }), "third", "CG blockout · Blender"),
      vid(loop(FILMS.costa, "Friends walk into a Costa café, the final shot generated from the blockout", { t: 5.25, at: 2 }), "third", "Final render"),
      text("Motion graphics and packshots, finished in After Effects."),
      vid(loop(FILMS.costa, "Arabic kinetic type over a woman surrounded by coffee and fruit", { ss: 19.5, t: 4.75, at: 1.5 }), "third", "Arabic kinetic type"),
      vid(loop(FILMS.costa, "A Costa Sparkling Ruby Espresso can with coffee beans", { ss: 34.5, t: 4.75, at: 1.5 }), "third", "Product motion"),
      vid(loop(FILMS.costa, "Costa packshot with the canned coffee range", { ss: 40, t: 5, at: 1.5 }), "third", "Packshots"),
    ],
    credits: credits({
      Tools: "Blender, Seedance, Minimax, Claude, Topaz Labs, After Effects",
    }),
  },
  {
    slug: "puravankara",
    title: "Puravankara",
    client: "Puravankara",
    year: 2026,
    types: ["image"],
    role: "AI Image Production, ComfyUI Workflows, Upscaling",
    summary:
      "Campaign visuals for Puravankara, the Indian real estate developer. Couples and residents unwind on terraces, by the pool and in living rooms above a green city skyline. The images were generated and refined with AI over several rounds, then upscaled to 6K.",
    cover: still(pv("01"), "A couple dance barefoot on a terrace at sunset, seen from inside the living room", 0.52, 0.55),
    card: [pv("08"), "A couple embrace on a balcony over the city at sunset", 0.57, 0.6],
    gallery: [
      img(pv("04"), "A couple dance on a long balcony under a pink evening sky"),
      img(pv("02"), "A man with a drink in an infinity pool facing the city skyline", "half"),
      img(pv("05 v2"), "A woman rests on the edge of a pool, framed by leaves", "half"),
      img(pv("03"), "A couple share wine on a curved red sofa, seen from above"),
      img(pv("06"), "A woman relaxes on a sofa by floor-to-ceiling windows", "half"),
      img(pv("09"), "A man reads in an armchair with his dog beside a balcony", "half"),
      img(pv("07"), "A woman plays a grand piano at night with the city lit up behind her"),
      img(pv("10"), "A couple cook together at a kitchen island", "half"),
      img(pv("11"), "A woman sings and dances in pyjamas in the living room", "half"),
      img(pv("08"), "A couple embrace on a balcony over the city at sunset"),
    ],
    credits: credits({ Tools: "ComfyUI, FLUX, Topaz Labs" }),
  },
  {
    slug: "narrative-driven-exploration",
    title: "Narrative Driven Exploration",
    client: "Personal",
    year: 2026,
    types: ["film", "exploration"],
    role: "Writing, direction, CG, AI generation, edit",
    summary:
      "Personal short-form films built around character and story: Luttappi Mayhem, Time To Cook, Vallyangadi Swagger and Invisible Humans.",
    cover: clip(
      compose(
        [
          { src: FILMS.luttappi, ss: 1.5 },
          { src: FILMS.cook, ss: 5 },
          { src: FILMS.swagger, ss: 10 },
        ],
        { t: 6, ...VERT3 },
      ),
      "Stills from Luttappi Mayhem, Time To Cook and Vallyangadi Swagger side by side",
      { at: 1.5 },
    ),
    card: [frame(video(FILMS.invis(1)), 2), "Invisible Humans: empty clothes ride a skateboard down a street"],
    gallery: [
      text("Three vertical shorts."),
      vid(film(FILMS.luttappi, "Luttappi Mayhem: a red devil character is caught by the police", { at: 3 }), "third", "Luttappi Mayhem"),
      vid(film(FILMS.cook, "Time To Cook: an RV parked in the desert", { at: 6 }), "third", "Time To Cook"),
      vid(film(FILMS.swagger, "Vallyangadi Swagger: delivery scooters under a market canopy", { at: 11 }), "third", "Vallyangadi Swagger"),
      text("Invisible Humans: clothes going about city life with nobody inside them."),
      vid(loop(FILMS.invis(1), "Invisible Humans: empty clothes ride a skateboard", { at: 2 }), "third"),
      vid(loop(FILMS.invis(3), "Invisible Humans: an empty outfit crosses a New York street", { at: 2 }), "third"),
      vid(loop(FILMS.invis(4), "Invisible Humans: an empty outfit leans on a stop sign", { at: 2 }), "third"),
    ],
    credits: credits({
      Tools: "Blender, Seedance, Minimax, Topaz Labs, After Effects",
    }),
  },
  {
    slug: "omega-speedmaster",
    title: "Omega Speedmaster",
    client: "Omega (exploration)",
    year: 2026,
    types: ["film", "exploration"],
    role: "Direction, CG, AI generation, edit",
    summary:
      "A personal product film exploration for the Omega Speedmaster. The goal was to see how well fine detail holds up in a hybrid CG+AI render technique. CG was used only to direct the motion and the overall lighting and colour; the material detail, backgrounds and lighting effects all came from AI.",
    cover: clip(
      compose(
        [
          { src: `${OMEGA}/CG 1.mp4`, ss: 0 },
          { src: `${OMEGA}/Omega Speedster v3.mp4`, ss: 0 },
          { src: `${OMEGA}/CG 2.mp4`, ss: 0 },
        ],
        { t: 3.84, cw: 720, ch: 960 },
      ),
      "The Omega Speedmaster film between two CG-render versus final-render comparisons",
      { at: 1.5 },
    ),
    card: [frame(video(`${OMEGA}/Omega Speedster v3.mp4`, { audio: true }), 12.5), "The Omega Speedmaster Professional on a soft blue-grey backdrop"],
    gallery: [
      text("CG drove only the motion, lighting and colour. Each comparison shows the CG render on top and the final CG+AI render below."),
      vid(film(`${OMEGA}/Omega Speedster v3.mp4`, "Omega Speedmaster product film: a driver's wrist, a vintage car and the watch dial", { at: 2.5 }), "half", "Film"),
      vid(loop(`${OMEGA}/CG 1.mp4`, "CG render of a vintage sports car above the final silver render", { at: 1.5 }), "half", "Car · CG render / final render"),
      vid(loop(`${OMEGA}/CG 2.mp4`, "CG render of the Speedmaster dial above the final render", { at: 1.5 }), "half", "Dial · CG render / final render"),
      vid(loop(`${OMEGA}/CG 3.mp4`, "Close CG render of the dial above the final render", { at: 1.5 }), "half", "Dial detail · CG render / final render"),
    ],
    credits: credits({
      Type: "Personal exploration, not commissioned by Omega",
      Tools: "Blender, Claude, Seedance, Minimax, Topaz Labs, After Effects",
    }),
  },
  {
    slug: "cg-motion-explorations",
    title: "CG Motion Explorations",
    client: "Personal",
    year: 2026,
    types: ["exploration"],
    role: "CG, simulation, R&D",
    summary:
      "Personal simulations and R&D: cloth and rigid-body sims in Cinema 4D, AI-assisted fluid studies, a Houdini ice-cream truck, and the Omnipunk car film in Unreal Engine.",
    cover: clip(
      compose(
        [
          { src: FILMS.rock, ss: 2.2 },
          { src: FILMS.fluid, ss: 0.5 },
          { src: FILMS.truck, ss: 1 },
        ],
        { t: 6, ...VERT3 },
      ),
      "Rock cloth sim, fluid study and ice-cream truck renders side by side",
      { at: 2 },
    ),
    card: [frame(video(FILMS.truck, { fps: 30 }), 4), "Houdini render of an ice-cream truck being filled at a toy-like factory"],
    gallery: [
      vid(loop(FILMS.rock, "A rock wrapped in purple cloth falls onto grass", { at: 5 }), "third", "Rock Cloth Sim · Cinema 4D"),
      vid(loop(FILMS.fluid, "A gold liquid crown on a white egg-like form", { fps: 30, at: 6 }), "third", "Fluid R&D · CG + AI"),
      vid(loop(FILMS.truck, "A truck being loaded with green ice cream in a miniature factory", { fps: 30, at: 4 }), "third", "Ice Cream Truck · Houdini"),
      vid(film(FILMS.omnipunk, "Omnipunk: a stylised race car on a sunlit road", { at: 19 }), "third", "Omnipunk · Unreal Engine"),
    ],
    credits: credits({
      Tools: "Blender, Cinema 4D, Houdini, Unreal Engine, Seedance, Minimax, Topaz Labs, After Effects",
    }),
  },
  {
    slug: "toyota-hilux",
    title: "Toyota Hilux",
    clientRole: "agency",
    client: "Art Leaves A Mark",
    year: 2025,
    types: ["cg-ai"],
    role: "CG+AI pipeline, ComfyUI workflows, upscale",
    summary:
      "A hybrid CG/AI pipeline for large-format print backplates behind studio shots of the vehicle. Custom ComfyUI workflows use CG scenes to control lighting and composition while FLUX.1-dev renders the photoreal output. Finals were upscaled to 12K with a tiled FLUX.1-dev pass, holding detail for billboards and banners.",
    cover: still(`${HILUX}/Production/river-scene/RiverScene_Final 4K.jpg`, "A black Toyota Hilux climbs out of a mountain river onto rocks", 0.6, 0.55),
    card: [`${HILUX}/Production/river-scene/RiverScene_Final 4K.jpg`, "A black Toyota Hilux climbs out of a mountain river onto rocks", 0.62],
    gallery: [
      text("Launch campaign backplates, 12K for print. Studio shot, CG scene, then the CG+AI output with the car composited in."),
      img(`${HILUX}/Production/grid-images/Grid_Shot_2.jpg`, "Studio shoot: the Hilux on a ramp in a shallow water set", "third", "01 · Studio shot"),
      img(`${HILUX}/Production/river-scene/river-clay.png`, "Clay render of the CG scene", "third", "02 · CG scene, clay render"),
      img(`${HILUX}/RiverScene_Final.jpg`, "The final key visual with the car composited into the river", "third", "03 · CG+AI output"),
      img(`${HILUX}/RiverShot - 12K.png`, "The empty river backplate before clean-up, mountains behind", "half", "Backplate, before clean-up and upscale"),
      img(`${HILUX}/Production/river-scene/details.jpg`, "Crops of the upscaled backplate: trees, rocks and water", "half", "Details after the 12K upscale"),
      img(`${HILUX}/Linkedin-1.jpg`, "The base CG scene above the final AI and CG render of the river", "third", "Base CG scene / final render"),
      img(pdf("p17_2"), "Hilux Black Edition campaign key visual with riders on a rocky trail", "third", "Campaign KV · Hilux Black Edition"),
      img(`${HILUX}/557071561_18523368934045658_1575129691087845105_n.jpg`, "The Hilux on a snowy mountain ledge beside a hiker", "third", "Campaign KV"),
    ],
    credits: credits({
      Tools: "Blender, ComfyUI, FLUX.1-dev",
    }),
  },
  {
    slug: "toyota-glanza",
    title: "Toyota Glanza",
    clientRole: "agency",
    client: "Art Leaves A Mark",
    year: 2025,
    types: ["cg-ai"],
    role: "CG+AI pipeline, ComfyUI workflows",
    summary:
      "The same pipeline applied to the Glanza launch. A CG scene sets the light, lens and layout; the AI pass renders a photoreal backplate that the studio car is composited into. The stand-in car and figures in the CG scene exist only to generate believable shadows and reflections.",
    cover: still(`${GLANZA}/(croped)new_KV6_Non-Urban KV4.jpg`, "A red Toyota Glanza on a sunflower-lined farm road with a family around it", 0.35),
    card: [`${GLANZA}/(croped)new_KV6_Non-Urban KV4.jpg`, "A red Toyota Glanza on a sunflower-lined farm road with a family around it", 0.3],
    gallery: [
      text("From studio to backplate. The car and people in the CG scene are only there to cast shadows and reflections for compositing."),
      img(pdf("p19_0"), "The red Glanza photographed in a white studio", "third", "01 · Studio shot"),
      img(`${GLANZA}/Glanza - Clay.png`, "Clay render of the farmhouse road scene with a stand-in car", "third", "02 · CG scene, clay render"),
      img(pdf("p19_2"), "The Glanza composited into the sunflower farm backplate", "third", "03 · CG+AI output"),
      pair(
        still(`${GLANZA}/Glanza - Clay.png`, "Clay render of the farm road"),
        still(`${GLANZA}/Glanza - 6K.jpg`, "The empty 6K farm road backplate with sunflowers"),
        "CG scene and the 6K backplate",
      ),
      img(`${GLANZA}/KV_01_Wip_06.jpg`, "Glanza key visual: a smiling woman in sunglasses and a jumping friend in an orange tunnel", "full", "Urban key visual"),
      pair(
        still(`${GLANZA}/Stadium - Clay.png`, "Clay render of the curved tunnel"),
        still(`${GLANZA}/Stadium - 4K.png`, "The orange tunnel backplate with an oval skylight"),
        "CG scene and backplate",
      ),
      img(`${GLANZA}/KV_02_Wip_07.jpg`, "Glanza key visual: friends take a selfie on the bonnet beside a pool", "full"),
      img(`${GLANZA}/SHOT4_1926_sRGB_Dutch Angle.jpg`, "The red Glanza drives past bright yellow walls, shot at a Dutch angle", "full"),
    ],
    credits: credits({
      Tools: "Blender, ComfyUI, FLUX.1-dev",
    }),
  },
  {
    slug: "skoda-visuals",
    title: "Skoda Slavia, Superb & Kodiaq",
    clientRole: "agency",
    client: "Gaurav Mishra Photography",
    year: 2026,
    types: ["cg-ai"],
    role: "CG, ComfyUI workflows, retouch",
    summary:
      "CG and AI key visuals across the Skoda range. Vehicles are set up as accurate CG renders, then carried into photoreal environments through ComfyUI and Flux.1-dev, keeping every panel line, badge and wheel true to the car.",
    cover: still(`${SLAVIA}/Skoda-Slavia-Monte-Carlo-KV.jpg_75cd50d1.jpeg`, "A black Skoda Slavia Monte Carlo on a mountain road at sunset"),
    card: [`${CLIENT}/Skoda Superb/Superb_4K.png`, "A beige Skoda Superb parked on a golf course by a lake", 0.5, 0.6],
    gallery: [
      pair(
        still(`${SLAVIA}/Viewport.jpg`, "Grey CG render of the Skoda Slavia"),
        still(`${SLAVIA}/Skoda-Slavia-Monte-Carlo-KV.jpg_75cd50d1.jpeg`, "The final Slavia Monte Carlo key visual on a mountain road"),
        "Slavia Monte Carlo · CG render / final render",
      ),
      img(`${CLIENT}/Skoda Superb/Superb_4K.png`, "A beige Skoda Superb parked on a golf course by a lake", "half", "Superb · key visual"),
      img(`${CLIENT}/Skoda Range Monsoon/Skoda Monsoon 4K.jpg`, "A red Kylaq, blue Kodiaq and white Kushaq on a wet mountain road", "half", "Kylaq · Kodiaq · Kushaq · monsoon range visual"),
    ],
    credits: credits({
      Tools: "Blender, ComfyUI, Flux.1-dev, Topaz Labs, Photoshop",
    }),
  },
  {
    slug: "kludi-concepts",
    title: "Kludi Concepts",
    clientRole: "agency",
    client: "Dentsu",
    year: 2025,
    types: ["cg-ai"],
    role: "Key visual concepts",
    summary:
      "Key visual concepts for Kludi's launch campaign, made with Dentsu: Kludi taps, basins and tubs set into sculpted stone, sand and water landscapes.",
    cover: still(`${KLUDI}/KV4.png`, "An oversized gold Kludi tap pours a waterfall into a rocky valley", 0.6),
    card: [`${KLUDI}/KV4.png`, "An oversized gold Kludi tap pours a waterfall into a rocky valley", 0.6],
    gallery: [
      img(`${KLUDI}/KV1.png`, "A cave bathroom with a freestanding tub under a falling stream of water", "full"),
      img(`${KLUDI}/KV2.png`, "A stone basin carved into swirling sandstone beside the sea", "half"),
      img(`${KLUDI}/KV3.png`, "A white bath set between sandstone cliffs above calm water", "half"),
      img(`${KLUDI}/KV5.png`, "A stone vanity with a brass tap overlooking a misty beach", "half"),
      img(`${KLUDI}/KV6.png`, "A brass bath filler against a wall of flowing sand-coloured layers", "half"),
    ],
    credits: credits({}),
  },
  {
    slug: "pony-brand-visual-systems",
    title: "Brand Visual Systems for Web3",
    client: "Pony.",
    year: 2024,
    types: ["film"],
    role: "Direction and production of brand visuals, motion and 3D",
    summary:
      "At Pony., a London branding agency, I met with Web3 and tech clients to understand their vision and translate it into visual systems. Working alongside the brand team to keep everything on brand, I then directed and produced the brand visuals, motion design, 3D icon systems and launch films for websites, launches and marketing.",
    cover: loop(`${PONY}/f256418768.mp4`, "The Trustless Data Layer launch film: a glowing ribbon behind the title", { t: 8.5, at: 4 }),
    card: [pdf("p23_2"), "Avalanche launch visual: a glowing logo between faceted purple shapes"],
    gallery: [
      text("Launch films and motion for Web3 clients."),
      vid(loop(`${PONY}/f340088648.mp4`, "Avalanche launch motion: the logo between faceted shapes", { max: 1440, at: 3 }), "third", "Avalanche · launch"),
      vid(loop(`${PONY}/f376136112.mp4`, "Seda data feed motion: a glass ribbon and sphere", { max: 1440, at: 3 }), "third", "Data Feed · motion"),
      vid(loop(`${PONY}/f1735623720.mp4`, "Passion motion: football footage framed by kinetic type", { max: 1440, at: 4 }), "third", "Passion · motion"),
      text("Elixir. Market making, decentralised: website hero, glass 3D forms and campaign motion."),
      vid(loop(`${PONY}/elixir/f256434120.mp4`, "Elixir website hero: a glass sphere of iridescent liquid on dark rocks", { at: 3 }), "full", "Website hero"),
      img(pdf("p24_1"), "Iridescent glass potion bottle", "third", "Potion"),
      img(pdf("p24_2"), "Interlocking iridescent glass rings", "third", "Glass forms"),
      img(pdf("p24_3"), "Iridescent glass cube", "third", "Prism"),
      img(pdf("p24_4"), "Glass sphere half filled with iridescent liquid", "half", "Liquidity"),
      img(pdf("p24_6"), "Stacked iridescent glass discs", "half", "Discs"),
      vid(loop(`${PONY}/f256463520.mp4`, "Elixir website scroll with the glass sphere", { at: 3 }), "half", "Elixir site"),
      vid(loop(`${PONY}/f261076696.mp4`, "Ready To Try Our Potion? campaign title", { at: 2 }), "half", "Potion campaign"),
      text("Districts. A brand illustration system of stylised city blocks."),
      img(pdf("p23_0"), "Districts key illustration: stylised towers and a looping building by blue water", "full", "Key illustration"),
      img(pdf("p25_2"), "A tower with a yellow construction block on blue", "third", "Construct"),
      img(pdf("p25_3"), "An arch of building facades framed by New York coordinates", "third", "Coordinates"),
      img(pdf("p25_4"), "An arch of building facades on a blue panel", "third", "Arch"),
      text("POPG. Tickets, tokens and kinetic type."),
      img(pdf("p26_0"), "A green glass ticket reading POPG TKT-001", "half", "Ticket"),
      vid(loop(`${PONY}/f1735490392.mp4`, "POPG kinetic type: SPORTS and POPG wrapping around a green dot", { max: 1440, at: 3 }), "half", "POP · motion"),
      img(pdf("p26_1"), "A green glass POPG token", "third", "Token"),
      img(pdf("p26_2"), "The POPG logo mark in green glass", "third", "Logo mark"),
      img(pdf("p26_6"), "A green and purple glass ring", "third", "Ring"),
      text("LMX. A 3D icon system."),
      ...[0, 1, 2, 3, 4, 5].map((n) => img(pdf(`p27_${n}`), "LMX 3D icon in orange, lime and chrome", "third")),
      text("Crypto cards and Seda. Product and brand renders."),
      img(pdf("p28_1"), "A blue payment card among silver crypto coins", "half", "Card"),
      img(pdf("p28_3"), "A coin spinning over concentric blue rings", "half", "Signal"),
      img(pdf("p28_4"), "Seda brand render: an iridescent glass ribbon around a coin", "half", "Seda"),
      img(pdf("p28_5"), "Seda brand render: two iridescent glass shapes", "half", "Seda"),
    ],
    credits: credits({
      Agency: "Pony.",
      Clients: "Elixir, Districts, POPG, LMX, Seda, Avalanche",
      Tools: "Blender, Cinema 4D, Photoshop, After Effects, Premiere Pro",
      Years: "2022 — 2024",
    }),
  },
  {
    slug: "blobit",
    title: "Blobit",
    client: "Own product",
    year: 2026,
    types: ["pipeline"],
    role: "Product design and development",
    externalLink: "https://blobit.art/",
    summary:
      "A hobbyist-grade VFX app for Windows and macOS that simplifies audio-reactive, code-generated VFX. Its Litegraph node interface ships 150+ nodes covering 50+ effects, from blob and pose tracking to datamosh, plus SAM2 segmentation and inpainting. It reached 300+ users within two weeks of launch.",
    cover: loop(`${BLOBIT}/Lander/Lander-v2.mp4`, "Blobit demo reel: blob tracking, SAM2 segmentation and object detection", { at: 1.5 }),
    card: [frame(video(`${BLOBIT}/v6/output_image 2_2.mp4`, { max: 1440 }), 1), "A Bharatanatyam dancer traced with code-generated VFX lines"],
    gallery: [
      text("Code-gen VFX, simplified. Effects are built by wiring nodes, with live previews at every step."),
      vid(loop(BLOBIT_GRAPH, "Screen recording of the Blobit node graph with a live image preview", { ss: 9.71, t: 6.75, at: 2 }), "full", "Node graph · screen recording"),
      img(pdf("p34_0"), "The Blobit Litegraph node interface with wired effect nodes", "half", "Node interface · Litegraph"),
      img(pdf("p34_1"), "The Blobit desktop app home screen with effect templates", "half", "App · desktop"),
      vid(loop(`${BLOBIT}/Lander/Lander-v2.mp4`, "Blob tracking boxes following a jellyfish", { ss: 0.3, t: 3.9, at: 2 }), "third", "Tracking · blob tracking"),
      vid(loop(`${BLOBIT}/Lander/Lander-v2.mp4`, "SAM2 segmentation masking butterflies on a hand", { ss: 5.1, t: 3.75, at: 2 }), "third", "Segmentation · SAM2"),
      vid(loop(`${BLOBIT}/Lander/Lander-v2.mp4`, "Object detection boxes on a city street", { ss: 10.1, t: 3.65, at: 2 }), "third", "Detection · object tracking"),
      vid(loop(`${BLOBIT}/v6/output_image 2_2.mp4`, "A Bharatanatyam dancer traced with code-generated VFX lines", { max: 1440, at: 1 }), "third", "Output · code-gen VFX"),
      img(pdf("p35_4"), "Butterflies on a hand after SAM2 masking and inpainting", "third", "Inpaint · SAM2 + inpainting"),
      img(pdf("p35_5"), "Blue point-cloud effect on white", "third", "Point cloud · effect"),
    ],
    credits: credits({
      Type: "Own product · live",
      Stack: "Python, Flutter, React, Litegraph, Tailwind, Supabase, R2",
    }),
  },
  {
    slug: "bananafarm",
    title: "Bananafarm",
    client: "Own product (open source)",
    year: 2026,
    types: ["pipeline"],
    role: "Product design and development",
    externalLink: "https://bananafarm.app/",
    summary:
      "An open-source render farm for Blender that uses shared cloud GPUs to render at a fraction of the cost of traditional farms, made for hobbyists and personal projects and designed around user interviews. Supabase edge functions orchestrate jobs on GPUs sourced from Vast and Runpod.",
    cover: still(pdf("p36_0"), "Bananafarm dashboard showing balance, spend and completed jobs"),
    card: [pdf("p36_0"), "Bananafarm dashboard showing balance, spend and completed jobs", 0.3],
    gallery: [
      img(pdf("p36_1"), "Bananafarm list of completed render jobs with GPU and cost", "half", "Jobs · completed renders"),
      img(pdf("p36_2"), "Bananafarm job details with the Blender render configuration", "half", "Job details · render configuration"),
    ],
    credits: credits({
      Type: "Own product · live, open source",
      Stack: "Flutter, Python, Supabase, R2, Upstash Redis",
    }),
  },
  {
    slug: "carousel-studio",
    title: "Carousel Studio",
    client: "Published Product",
    year: 2026,
    types: ["cg-ai"],
    orderRank: "0|200034:",
    role: "Product Design & Development",
    productLinks: [["GitHub", "https://github.com/from-day-dream/Carousel-Studio-Claude-Skill"]],
    summary:
      "An open-source Claude Code skill that turns a topic into a branded carousel for Instagram or LinkedIn. It learns your brand once, then writes the strategy and copy, designs every slide as HTML, renders it with your real fonts, and checks overflow, hierarchy and contrast before you see it.",
    cover: {
      _type: "media",
      kind: "image",
      image: altImage(
        sheet(
          [
            slide("2026-10-26-creative-vision-beats-ai", 1),
            slide("2026-10-27-creative-vision-beats-ai-v2", 2),
            slide("2026-10-27-bananafarm-cloud-rendering-v3", 1),
            slide("2026-10-27-bananafarm-cloud-rendering-v3", 2),
            slide("2026-10-27-founders-carousels-claude-skill-v2", 4),
            slide("2026-10-27-bananafarm-cloud-rendering-v3", 3),
            slide("2026-10-27-creative-vision-beats-ai-v2", 3),
            slide("2026-10-27-founders-carousels-claude-skill-v2", 3),
          ],
          { cols: 4, cw: 480, ch: 600, gap: 30, w: 2400, h: 1350, bg: "0xd4d7d6" },
        ),
        "Eight carousel slides made with Carousel Studio, in a grid",
      ),
    },
    card: [slide("2026-10-26-creative-vision-beats-ai", 1), "Carousel slide reading Creative vision beats AI every single time over a rider on a red sky"],
    gallery: [
      text("One topic in, a finished carousel out: slides, caption and hashtags. It runs inside Claude Code, with no hosted app."),
      img(slide("2026-10-27-founders-carousels-claude-skill-v2", 1), "Slide: The last thing founders should worry about? Carousels.", "third", "Hook"),
      img(slide("2026-10-27-founders-carousels-claude-skill-v2", 3), "Slide: Meet Carousel Studio, a free Claude skill", "third", "One topic in, five slides out"),
      img(slide("2026-10-27-founders-carousels-claude-skill-v2", 4), "Slide: Set up once. Then just ask.", "third", "Brand setup, once"),
      img(path.join(CACHE, "src", "carousel-studio-gallery.png"), "The Carousel Studio local gallery listing finished carousels", "full", "Local gallery"),
      text("Every slide is type, layout and image in the brand's own fonts and colours."),
      img(slide("2026-10-27-creative-vision-beats-ai-v2", 1), "Slide: Creative vision beats AI every single time", "third"),
      img(slide("2026-10-27-creative-vision-beats-ai-v2", 2), "Slide: On its own, AI makes average", "third"),
      img(slide("2026-10-27-creative-vision-beats-ai-v2", 4), "Slide: Directing AI is still a craft", "third"),
      img(slide("2026-10-27-bananafarm-cloud-rendering-v3", 1), "Slide: Go Bananas in Blender", "third"),
      img(slide("2026-10-27-bananafarm-cloud-rendering-v3", 3), "Slide: 17 times cheaper than a traditional render farm", "third"),
      img(slide("2026-10-27-bananafarm-cloud-rendering-v3", 4), "Slide: Rendering should be open", "third"),
    ],
    credits: credits({
      Type: "Own product · open source, MIT",
      Stack: "Claude Code, Node.js, Playwright, HTML",
    }),
  },
  {
    slug: "advanced-motion",
    title: "Advanced Motion",
    client: "Published Product",
    year: 2026,
    types: ["cg-ai"],
    orderRank: "0|20003c:",
    role: "Product Design & Development",
    productLinks: [["GitHub", "https://github.com/from-day-dream/Advanced-Motion-Claude-Skill"]],
    summary:
      "An open-source Claude Code skill that turns any topic, URL, document or set of images into a branded 3D motion scene. Claude designs the cards and picks the choreography, a Three.js runtime renders it frame by frame, and the skill checks its own work before handing over the video.",
    cover: clip(
      compose(
        [
          { src: scene("2026-12-19-founders-carousels-claude-skill-v2") },
          { src: scene("2026-12-19-creative-vision-beats-ai") },
          { src: scene("2026-12-19-creative-vision-beats-ai-v2") },
        ],
        { t: 10, ...VERT3 },
      ),
      "Three 3D card scenes side by side, each made from a day-dream carousel",
      { at: 1 },
    ),
    card: [
      frame(video(scene("2026-12-19-founders-carousels-claude-skill")), 3),
      "Five carousel slides fanned out on blue under the line Five slides. One topic.",
    ],
    gallery: [
      text("Cards arranged and animated in real depth, with one line of large type. Rendered locally, in the brand's fonts, colours and timing."),
      vid(loop(scene("2026-10-29-bananafarm-cloud-rendering-v3"), "A cover-flow scene paging through the Bananafarm carousel", { at: 1 }), "third", "Cover flow"),
      vid(loop(scene("2026-12-19-founders-carousels-claude-skill"), "Five carousel slides fan open on a blue ground", { at: 3 }), "third", "Fan spread"),
      vid(loop(scene("2026-12-19-bananafarm-cloud-rendering"), "The slides of a Bananafarm carousel travel past on a curved ribbon", { at: 5 }), "third", "Ribbon feed"),
      text(
        "From a website to a scene. Six public websites went in, and each came out in a different template, with cards built from the page's own products, names and photos.",
        "Unofficial examples. These brands didn't commission them; names and images belong to their owners.",
      ),
      vid(loop(brandScene("nike"), "Nike basketball shoes on bright posters curving around the camera, with the line Pick a pair", { at: 1 }), "third", "nike.com · Poster ring"),
      vid(loop(brandScene("nasa"), "NASA photos orbiting the word Explore on a black ground", { at: 8 }), "third", "nasa.gov · Orbit sphere"),
      vid(loop(brandScene("ikea"), "A tilted wall of IKEA armchairs scrolling behind the line Take a seat", { at: 2 }), "third", "ikea.com · Tilted wall"),
      vid(loop(brandScene("porsche"), "A stack of Porsche model cards; the front one lifts away to show the next", { at: 1 }), "third", "porsche.com · Peel stack"),
      vid(loop(brandScene("nintendo"), "Nintendo game cards passing in a row under the line Ready to play", { at: 6 }), "third", "nintendo.com · Depth corridor"),
      vid(loop(brandScene("apple"), "A photo of the iPhone 18 Pro splits into tiles and comes back together", { at: 1.2 }), "third", "apple.com · Exploded mosaic"),
    ],
    credits: credits({
      Type: "Own product · open source, MIT",
      Stack: "Claude Code, Three.js, GSAP, Playwright, FFmpeg",
    }),
  },
  {
    slug: "mixed-reality-home",
    title: "Mixed Reality Home",
    client: "Personal",
    year: 2023,
    types: ["exploration"],
    order: 0,
    role: "3D scan, environment design, realtime development",
    summary:
      "A 3D scan of my house, rebuilt at 1:1 scale as a piece of architecture in a surreal world. Built in Unity and rendered in real time on an Oculus Quest, so walking through the real rooms walks you through the imagined ones.",
    cover: clip(
      video(HOUSE, { ss: 160.2, t: 12 }),
      "The reimagined house on a rocky shore beneath a purple tree, then its terracotta rooms",
      { at: 5 },
    ),
    card: [frame(video(HOUSE, { ss: 160.2, t: 12 }), 5), "A white house with a round window on a rocky shore beneath a purple tree"],
    gallery: [
      text("One walk, two houses. The inset is the real room, filmed from the headset; the rest is what the Quest renders in the same place at the same moment."),
      vid(loop(HOUSE, "Walking through a terracotta room with an iridescent sofa by the water; an inset shows the real room", { ss: 94, t: 16, at: 8 }), "full", "Living room · real and reimagined"),
      vid(loop(HOUSE, "Virtual hands reach for a turntable on a desk overlooking the sea", { ss: 12, t: 10, at: 5 }), "half", "Desk · hand tracking"),
      vid(loop(HOUSE, "A stone table beside a pit of red balls, standing where the real dining table is", { ss: 72, t: 14, at: 3 }), "half", "Dining table"),
      text("Furniture and walls line up with the real ones. The world around them, the sea, the dunes and the purple trees, is made up."),
      vid(loop(HOUSE, "Shaping the island and water in the Unity editor", { ss: 136.9, t: 7.8, at: 4 }), "half", "World building · Unity"),
      vid(loop(HOUSE, "Modelling and texturing the house in Blender", { ss: 144.9, t: 8.4, at: 2 }), "half", "Modelling and texturing · Blender"),
    ],
    credits: credits({ Type: "Personal project", Tools: "Unity, Blender, Oculus Quest" }),
  },
  {
    slug: "metaverse-prototype",
    title: "Metaverse Prototype",
    client: "Personal",
    year: 2022,
    types: ["exploration"],
    order: 1,
    role: "Concept, Unity and smart contract development",
    summary:
      "A real-time multiplayer gallery where the art is on the blockchain. Visitors walk 3D spaces together, import NFTs they own or mint new ones from inside the room, and everything appears live for everyone in the session.",
    cover: clip(
      video(path.join(LAB, "meta-walk.mp4")),
      "Two robot avatars walk through a gallery at sunset, past a floating artwork and a 3D car",
      { at: 7 },
    ),
    card: [
      frame(video(path.join(LAB, "meta-walk.mp4")), 7),
      "Two robot avatars beside a floating artwork of a purple car",
    ],
    gallery: [
      text("Every room is a token. Five spaces, five NFTs: the orange outline is the area you own, the metadata says what it is, and the contract underneath mints it."),
      vid(loop(path.join(LAB, "tokens.mp4"), "The Lobby, The Hall and Rooms A to C as NFT cards, their metadata typing out beside the contract code", { at: 2 }), "full", "AreaAsset · ERC-721 · tokens 0 to 4"),
      text("Two players, one session. Each half is a different person's screen, kept in sync over Photon."),
      vid(loop(`${META}/Showcase - Areas.mp4`, "Split screen of two players walking the same lobby", { ss: 17.2, t: 4.6, crop: "1920:1000:0:48", max: META_MAX, at: 2 }), "full", "Player 1 / Player 2"),
      text("Pick a file, mint it, place it. A flat image hangs in the room; a 3D model parks in it."),
      vid(loop(path.join(LAB, "meta-mint.mp4"), "A newly minted artwork is turned upright and placed in the lobby", { at: 6 }), "half", "Mint · image"),
      vid(loop(`${META}/Showcase - Minting.mp4`, "A 3D sports car is positioned inside the hall", { ss: 208.5, t: 9, crop: "1500:844:418:146", max: META_MAX, at: 4 }), "half", "Mint · 3D model"),
      vid(loop(`${META}/Showcase - Import Images.mp4`, "An NFT already in the visitor's wallet stands in the lobby at wall height", { ss: 74, t: 12, crop: "720:380:246:74", max: 720, at: 4 }), "full", "Import · an NFT from a connected wallet"),
    ],
    credits: credits({
      Type: "Personal project, prototype on a test network",
      Stack: "Unity, Photon PUN, Solidity (ERC-721), IPFS, Firebase",
    }),
  },
  {
    slug: "interactive-ar-nfts",
    title: "Interactive AR NFTs",
    client: "Personal",
    year: 2022,
    types: ["exploration"],
    order: 2,
    related: ["otlw"],
    role: "3D, web viewer and smart contract development",
    summary:
      "An NFT collection on OpenSea you can park in your driveway. Built on the OTLW cars, each NFT carries an AR button: tap it and the model opens at full size in the phone's own AR viewer, on Android and iOS, with no app to install.",
    cover: clip(
      compose(
        [
          { src: `${AR}/Screen_Recording_20220217-132525_Google.mp4`, ss: 20, crop: "480:800:0:60" },
          { src: `${AR}/Screen_Recording_20220217-133539_Google.mp4`, ss: 33, crop: "480:760:0:60" },
          { src: `${AR}/showcase.mp4`, ss: 17.2 },
        ],
        { t: 5.6, ...VERT3 },
      ),
      "Three phone screens: browsing the collection on OpenSea, the car placed in a courtyard, and walking around it",
      { at: 2 },
    ),
    card: [`${AR}/export/1.jpg`, "A black Honda NSX racer standing in a courtyard in augmented reality", 0.5, 0.55],
    gallery: [
      text("One viewer, every token. The NFT points to a small web page stored on IPFS. It reads the token's number from the URL, loads that car, and hands it to the AR viewer already built into the phone."),
      img(path.join(LAB, "ar-viewer.png"), "Diagram: the tokenId in the URL selects the image, the GLB model for Android and the USDZ model for iOS", "full", "How a token becomes a car"),
      text("OTLW #004, parked in a courtyard. Captured on a phone."),
      ...[
        [1, "The black car standing between a fence and a wall, its footprint outlined on the paving"],
        [2, "The car's nose and pop-up headlights up close"],
        [6, "The car seen head-on in a covered driveway"],
        [3, "A white front wheel against the paving"],
        [7, "The exposed rear engine bay with red intakes"],
        [8, "The rear wheel, exhaust pipes and wing struts"],
      ].map(([n, alt]) => img(`${AR}/export/${n}.jpg`, alt, "third")),
    ],
    credits: credits({
      Type: "Personal project",
      Stack: "Blender, JavaScript, Solidity (ERC-721), IPFS, OpenSea, Scene Viewer, AR Quick Look",
    }),
  },
  {
    slug: "otlw",
    title: "OTLW",
    client: "Personal",
    year: 2022,
    types: ["image"],
    related: ["interactive-ar-nfts"],
    role: "Concept, modelling, texturing, rendering",
    summary:
      "An NFT collection of Honda NSXs reimagined as outlaw racers from the future. One car, rebuilt again and again with new bodywork, liveries and worlds. Modelled and rendered in Blender, textured in Substance Painter.",
    cover: clip(
      video(path.join(LAB, "otlw-loop.mp4")),
      "The same NSX racer changes livery, bodywork and setting",
      { at: 0.1 },
    ),
    card: [otlw("f-24.jpg"), "A white NSX racer in front of a glowing red sun", 0.5, 0.6],
    gallery: [
      img(otlw("f-7.png"), "A red NSX with a roof box under a concrete flyover", "half"),
      img(otlw("f-7-clay.png"), "The same scene as an untextured clay render", "half"),
      text("The base car stays the same. Wings, wheels, lights and panels get swapped, then each build is painted and given a place to live."),
      img(otlw("f-9.jpg"), "A black NSX with white wheels on a Japanese shopping street", "full"),
      img(otlw("f-6.png"), "A purple NSX in snow and purple heather beneath a mountain", "third"),
      img(otlw("f-2.png"), "A red wide-body NSX on snow with red grass", "third"),
      img(otlw("f-1.png"), "A black NSX with white wheels in a pale studio", "third"),
      text("One livery through a day, from clay to midnight."),
      img(otlw("f-14-clay.jpg"), "Clay render of the car on a rooftop at sunset", "third"),
      img(otlw("f-15.jpg"), "The No Good livery on a wet rooftop at pink sunset", "third"),
      img(otlw("f-14.jpg"), "The No Good livery at night in front of a city skyline", "third"),
      img(otlw("f-11.jpg"), "A blue and yellow camouflage livery in a white set", "half"),
      img(otlw("f-12.jpg"), "A green camouflage livery in a white set", "half"),
      img(otlw("f-26.jpg"), "A white NSX with Japanese lettering against a red sun on black", "half"),
      img(otlw("f-28.jpg"), "The same car and red sun on white", "half"),
    ],
    credits: credits({ Type: "Personal project", Tools: "Blender, Substance Painter" }),
  },
];

// ------------------------------------------- Studio renames and merges
/**
 * Works renamed in Studio (Dec 2026): old slug -> new slug, title, types.
 * The old slug stays the document id (work-<old slug>), so a re-run finds
 * the existing documents. Old URLs redirect (next.config.ts MOVED_WORKS).
 */
const RENAMED = {
  "agoda-migratory-birds": ["migration-on-budget-agoda", "Migration On Budget - Agoda", ["film"]],
  "american-tourister-haul": ["the-haul-american-tourister", "The Haul - American Tourister", ["film"]],
  "costa-coffee-ksa": ["marketing-film-for-costa-coffee-ksa", "Costa Coffee", ["film"]],
  "omega-speedmaster": ["speedrun-omega", "Speedrun - Omega", ["film"]],
  "skoda-visuals": ["launch-visuals-for-skoda", "Skoda", ["image"]],
  "kludi-concepts": ["campaign-visuals-for-kludi", "Kludi", ["image"]],
  "pony-brand-visual-systems": ["visual-systems-for-web3-brands", "Pony.", ["film"]],
  "toyota-hilux": ["backplates-assets-for-toyota", "Toyota", ["image"]],
  "narrative-driven-exploration": ["explorations-2026", "Motion Explorations", ["film"]],
};
/** Merged in Studio: this work's gallery is appended to the other's, and it is not created on its own. */
const MERGED = {
  "toyota-glanza": "toyota-hilux",
  "cg-motion-explorations": "narrative-driven-exploration",
};
/** Made spec in Studio. */
const SPEC = new Set(["omega-speedmaster"]);

/** Type of work, shown in round brackets after the title in All Works. */
const KINDS = {
  "costa-coffee-ksa": "Ad Campaign",
  puravankara: "Ad Campaign",
  "carousel-studio": "Claude Skill",
  "advanced-motion": "Claude Skill",
  "toyota-hilux": "Support Assets",
  "skoda-visuals": "Launch Visuals",
  "kludi-concepts": "Campaign Visuals",
  "pony-brand-visual-systems": "Visual Systems",
  "agoda-migratory-birds": "Spec Ad",
  "american-tourister-haul": "Spec Ad",
  "omega-speedmaster": "Spec Ad",
  "narrative-driven-exploration": "Personal",
  blobit: "Desktop App",
  bananafarm: "Render Farm",
  "mixed-reality-home": "VR Experience",
  "metaverse-prototype": "Realtime Experience",
  "interactive-ar-nfts": "AR Experience",
  otlw: "Personal",
};

const FINAL_WORKS = WORKS.filter((w) => !MERGED[w.slug]).map((w) => {
  const [slug, title, types] = RENAMED[w.slug] ?? [w.slug, w.title, w.types];
  const merged = WORKS.filter((m) => MERGED[m.slug] === w.slug);
  return {
    ...w,
    id: w.slug,
    slug,
    title,
    types,
    kind: KINDS[w.slug],
    ...(SPEC.has(w.slug) && { clientRole: "spec" }),
    gallery: [...w.gallery, ...merged.flatMap((m) => m.gallery)],
  };
});

/** Selected Works on the home page (exactly 6), in this order (document ids: work-<id>). */
const SELECTED = [
  "agoda-migratory-birds",
  "american-tourister-haul",
  "costa-coffee-ksa",
  "omega-speedmaster",
  "toyota-hilux",
  "pony-brand-visual-systems",
];

/** The lander statement; its first sentence is the carrom letters. */
const ABOUT =
  "Hello, I'm Subin Krishna. Creative technologist working across CG and AI. I direct and produce films, build generative image pipelines for print and campaign work, design brand visual systems, and write the tools that make that work faster.";

/** The lander's image trail (at least 6), from website/assets/lander-new. */
const TRAIL = [
  ["(croped)new_KV6_Non-Urban KV4.png", "A red Toyota Glanza on a sunflower-lined farm road"],
  ["1 4.png", "A skater grinds a graffiti-covered ramp"],
  ["1.png", "A silver G-Class in the desert under a huge moon"],
  ["1_3x4.png", "A woman in clear glasses with a golden snake around her neck"],
  ["4-2.png", "A silver G-Class on a cliff edge beneath a red planet"],
  ["4-3.png", "A boxy robot drinking coffee in a busy diner"],
  ["554698559_18523372945045658_7056441941577778195_n.png", "A black Toyota Hilux kicking up dust on a rocky trail"],
  ["ComfyUI_01204_ 1.png", "A sunlit living room with a red sofa"],
  ["dist-52.png", "Districts illustration: a glass tower with a yellow block by blue water"],
  ["f-11.png", "A race car in blue and gold livery in a white studio"],
  ["f-3.png", "A grey semi truck on a city street"],
  ["f1-blu.png", "A grey electric scooter in a dark doorway"],
  ["Gemini_Generated_Image_xwk6g1xwk6g1xwk6.png", "A crocheted boy in sunglasses playing a video game"],
  ["img__00056_.png", "A red Theyyam-style mask with silver ornaments"],
  ["KV_02_Wip_07.png", "Friends taking a selfie on a red Toyota Glanza"],
  ["RiverScene_Final.png", "A black Toyota Hilux climbing out of a mountain river"],
  ["Sprint_KV_01.png", "A red and black Toyota saloon with a sprinter behind it"],
].map(([file, alt]) => [`${LANDER}/${file}`, alt]);

// ---------------------------------------------------------------- documents
const rank = (i) => `0|2000${(i * 8).toString(36).padStart(2, "0")}:`;

function buildWork(w, i) {
  const [cardSrc, cardAlt, hx, hy] = w.card;
  const cardSpec = isSpec(cardSrc) ? cardSrc : image(cardSrc);
  return {
    _id: `work-${w.id ?? w.slug}`,
    _type: "work",
    orderRank: w.orderRank ?? rank(i),
    title: w.title,
    slug: { _type: "slug", current: w.slug },
    kind: w.kind,
    client: w.client,
    clientRole: w.clientRole ?? "client",
    year: w.year,
    workTypes: w.types.map((t) =>
      member({ _type: "reference", _ref: `seed-workType-${t}` }),
    ),
    ...(w.order !== undefined && { order: w.order }),
    role: w.role,
    summary: w.summary,
    ...(w.related && {
      relatedWorks: w.related.map((id) =>
        member({ _type: "reference", _ref: `work-${id}` }),
      ),
    }),
    ...(w.externalLink && { externalLink: w.externalLink }),
    ...(w.productLinks && {
      isProduct: true,
      productLinks: w.productLinks.map(([label, url]) =>
        member({ _type: "productLink", label, url }),
      ),
    }),
    thumbnail: altImage(cardSpec, cardAlt, hx, hy),
    cardImage: altImage(cardSpec, cardAlt, hx, hy),
    cover: w.cover,
    gallery: w.gallery,
    credits: w.credits,
  };
}

/** Every encode spec in a document tree, keyed by cache name. */
function collect(node, found = new Map()) {
  if (Array.isArray(node)) node.forEach((n) => collect(n, found));
  else if (isSpec(node)) found.set(specKey(node), node);
  else if (node && typeof node === "object")
    Object.values(node).forEach((n) => collect(n, found));
  return found;
}

function resolve(node, refs) {
  if (Array.isArray(node)) return node.map((n) => resolve(n, refs));
  if (isSpec(node)) return { _type: "reference", _ref: refs.get(specKey(node)) };
  if (node && typeof node === "object")
    return Object.fromEntries(
      Object.entries(node).map(([k, v]) => [k, resolve(v, refs)]),
    );
  return node;
}

async function pool(items, size, fn) {
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      await fn(item);
      process.stdout.write(`\r  ${++done}/${items.length}`);
    }
  };
  await Promise.all(Array.from({ length: size }, worker));
  process.stdout.write("\n");
}

// ---------------------------------------------------------------- run
async function main() {
  const works = FINAL_WORKS.map(buildWork).filter(
    (w) => !ONLY || ONLY.includes(w._id.replace("work-", "")),
  );
  if (ONLY && works.length !== ONLY.length)
    throw new Error(`--only: no such work in ${ONLY.join(", ")}`);
  const trail = TRAIL.map(([src, alt]) =>
    member(altImage(isSpec(src) ? src : image(src), alt)),
  );
  const portrait = altImage(image(PORTRAIT), "Portrait of Subin Krishna", 0.52, 0.3);
  const specs = collect(ONLY ? works : [works, trail, portrait]);

  // Source files must exist before spending time on encodes.
  const missing = [...specs.values()]
    .flatMap((s) =>
      s.op === "compose"
        ? s.cells.map((c) => c.src)
        : (s.srcs ?? (s.src ? [s.src] : [])),
    )
    .filter((f) => !fs.existsSync(f));
  if (missing.length) {
    console.error("Missing sources:\n" + [...new Set(missing)].join("\n"));
    process.exit(1);
  }

  // Videos first (frames depend on them), two at a time.
  const all = [...specs.values()];
  const vids = all.filter(isVideo);
  console.log(`Encoding ${vids.length} videos`);
  await pool(vids, 2, encode);
  const stills = all.filter((s) => !isVideo(s));
  console.log(`Encoding ${stills.length} images`);
  await pool(stills, 4, encode);
  if (ENCODE_ONLY) return;

  const {
    NEXT_PUBLIC_SANITY_PROJECT_ID: projectId,
    NEXT_PUBLIC_SANITY_DATASET: dataset,
    SANITY_API_WRITE_TOKEN: token,
  } = process.env;
  if (!projectId || !dataset || !token) {
    console.error("Run with: node --env-file=.env.local scripts/import-works.mjs");
    process.exit(1);
  }
  const client = createClient({
    projectId,
    dataset,
    token,
    apiVersion: "2025-02-19",
    useCdn: false,
  });

  // Upload, remembering each file's asset id by content hash.
  const cacheFile = path.join(CACHE, "uploads.json");
  const uploaded = fs.existsSync(cacheFile)
    ? JSON.parse(fs.readFileSync(cacheFile, "utf8"))
    : {};
  const refs = new Map();
  console.log(`Uploading ${all.length} assets`);
  await pool(all, 3, async (spec) => {
    const file = await encode(spec);
    const sha = createHash("sha1").update(fs.readFileSync(file)).digest("hex");
    if (!uploaded[`${dataset}:${sha}`]) {
      const asset = await client.assets.upload(
        isVideo(spec) ? "file" : "image",
        fs.createReadStream(file),
        {
          filename: path.basename(file),
          ...(isVideo(spec) && { contentType: "video/mp4" }),
        },
      );
      uploaded[`${dataset}:${sha}`] = asset._id;
      fs.writeFileSync(cacheFile, JSON.stringify(uploaded, null, 2));
    }
    refs.set(specKey(spec), uploaded[`${dataset}:${sha}`]);
  });

  // Default: only fill in what is missing, so Studio edits survive a re-run.
  // --overwrite: replace works and types and reset the home page fields.
  const put = (doc) =>
    OVERWRITE ? tx.createOrReplace(doc) : tx.createIfNotExists(doc);
  const fill = (p, fields) =>
    OVERWRITE ? p.set(fields) : p.setIfMissing(fields);

  const tx = client.transaction();
  if (FIELDS)
    // Set just these fields, so everything else edited in Studio stays.
    resolve(works, refs).forEach((doc) =>
      tx.patch(doc._id, (p) =>
        p.set(Object.fromEntries(FIELDS.map((k) => [k, doc[k]]))),
      ),
    );
  else resolve(works, refs).forEach(put);
  if (ONLY) {
    const result = await tx.commit();
    console.log(`Done: ${result.results.length} works.`);
    return;
  }
  TYPES.forEach((t, order) =>
    put({
      _id: `seed-workType-${t.id}`,
      _type: "workType",
      title: t.title,
      slug: { _type: "slug", current: t.slug },
      order,
    }),
  );
  tx.patch("homePage", (p) =>
    fill(p, {
      selectedWorks: SELECTED.map((slug) =>
        member({ _type: "reference", _ref: `work-${slug}` }),
      ),
      heroImages: resolve(trail, refs),
      portrait: resolve(portrait, refs),
      aboutText: ABOUT,
    }),
  );
  tx.patch("siteSettings", (p) =>
    fill(p, {
      instagramUrl: "https://www.instagram.com/5x00.art/",
      linkedinUrl: "https://www.linkedin.com/in/5x00/",
      portfolioUrl:
        "https://drive.google.com/file/d/1LPh_DvM9eXZepyopXk_STLGJvpgRvpCD/view?usp=drive_link",
    }),
  );
  // The 12 placeholder works go once nothing points at them.
  for (let i = 1; i <= 12; i++)
    tx.delete(`seed-work-${String(i).padStart(2, "0")}`);
  const result = await tx.commit();
  console.log(`Done: ${result.results.length} mutations.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
