# 5x00.art — Execution Phases

The full spec is [5x00-portfolio-plan.md](5x00-portfolio-plan.md). This file groups its 12 build phases (0–11) into **5 execution phases**. Section numbers (§) point into the plan.

## Review gate (applies to every sub-phase)

Build one **sub-phase** at a time (e.g. 1.1, then 1.2). At the end of each one, stop and report:

1. What was built
2. What's left
3. Anything that went differently from the plan
4. Which **open-decision defaults** (plan §8) were used

Then wait for review. Don't start the next sub-phase on your own.

## Revisions to the plan

Where these conflict with the plan, **these win**.

### R1 — 2026-12-10: fonts, no visible grid, About section

- **Fonts:** Urbanist for titles (`font-display`), Manrope for all other text (`font-sans`). Replaces plan §2.2 and open decision #1.
- **No visible grid:** no hairlines, no A/B/C column letters, no top-right dot. `BoardGrid` stays as an invisible layout system; the background colours stay. Loader step 1 (hairline draw-in, plan §4.2) is dropped.
- **Lander:** fills the whole screen (100svh). Headline smaller (9vw desktop, 13vw mobile) and offset to the left.
- **New About section**, directly after the lander and before Selected Works (reference: `references/ref-about.png`):
  - Small `About me` label, then a large centred statement paragraph (`text-statement`).
  - Cards under it: a **profile card** (position, experience, current company, etc. as label/value pairs) and a **contact card** (email + location with live local time).
  - Subin's **portrait** plus 1–2 more images are placed like the lander images, as part of the board.
  - The image layer spans **lander + About**, so the scattered images continue down and the two sections read as one background. About stays on the light board; the dark theme still starts at Selected Works.
- **Content model** (plan §3.1): `homePage` gains `aboutLabel`, `aboutText`, `portrait`, `aboutImages` (1–2), `profileFacts` (label/value list) and `location`. Email still comes from `siteSettings`.

### R2 — 2026-12-11: All Works list styling (3.2 review)

- **Names** in Urbanist **Black (900)** on the dark board (light text; the list stays dark as in the plan). Size halved at the 3.3 review: `text-list` 4vw, mobile `text-list-sm` 5vw (rows keep a 24px minimum height on mobile for touch).
- **Thumbnails** have rounded corners.
- **Hover / focus:** the name scales up slightly (1.03) and the thumbnail scales slightly (1.06); other rows dim to 50%. This **replaces** the plan's widen-to-flush-right (§4.5), so there is no width measuring.

### R3 — 2026-12-11: type and About layout (pre-Phase 4 review)

- **Lander title** is black (`text-ink-strong`: #000 on light, #fff on dark). Other text keeps `ink`.
- **Secondary text and links** (`text-label`) are slightly larger (12–15px, was 11–13px) and medium weight (500). About card text follows.
- **Square brackets everywhere**, replacing the plan's round ones: `[ 09 ]`, `[ 04 / 09 ]`-style counts, `[ 64% ]`, `[↺] Reset`, `[ Copied ]`, `[ 21:14 IST ]`, `21:14 [IST]`.
- **About** (lg): label + statement on the left, profile and contact cards stacked on the right, with space between. Below lg it stacks (text, then cards).

### R4 — 2026-12-11: one-screen lander (About merged in), 6 selected works

- **No big headline and no separate About section.** The lander is one screen: the About statement on the left in `text-lead` (a step above `text-statement`, black), the profile and contact cards on the right, with socials and the `[tagline]` above them. No visible "About me" label (kept as a screen-reader heading); the page `h1` is sr-only (hero lines 1 + 2).
- **No lander labels:** location, "Est. 2014" and "01–09." are gone (location is in the contact card).
- **Images:** rounded corners (`IMAGE_RADIUS` in `@/lib/board`), behind the lander only: portrait + the 6 lander images on lg, portrait + 3 below lg. The extra About images are no longer shown.
- **Carrom (2.3) now runs on the statement's first sentence** (if under ~48 characters, e.g. "Hello, I'm Subin Krishna."). The loader reveals those glyphs first, then fades in the rest of the statement, socials, tagline and cards.
- **Selected Works: 6**, not 9 (schema rule, query slice, seed; the seeded home page was trimmed to its first 6).
- Schema: `heroLine1/2` (now the sr-only heading), `boardLabels` and `aboutImages` are kept but no longer shown; their Studio descriptions say so.

### R5 — 2026-12-11: links, tagline, image repel

- **Tagline** `[CREATIVE DIRECTION & PRODUCTION]` moves to the lander's top-left corner, bold.
- **Links** move into the contact card (bold): Instagram, LinkedIn, **Showreel** and **Portfolio** (new `siteSettings.showreelUrl` / `portfolioUrl`; Portfolio shows `[ Soon ]` until set). The footer shows the same links.
- **Email** is `design.subink@gmail.com` (set in Site settings); the footer email is smaller (`text-xl`/`text-2xl` instead of `text-statement`).
- **Image repel:** on pointer devices with motion, the lander images move away from the cursor and grow as it nears (`ImageRepel`, tuning in `REPEL`), after the intro; off-screen it idles. The carrom colliders stay at the images' rest positions.
- **Selected Works** label row sits lower (7svh from the top while pinned).

### R6 — 2026-12-11: no cards, image trail

- **Cards removed** from the lander (profile card and contact card); `ProfileCards`, `BoardImages` and `ImageRepel` are deleted. The lander has **no fixed images** (supersedes R4's images-behind and R5's repel).
- **Top-right:** location, styled like the tagline (bold): `Kozhikode, India (19:02 IST)`, live time in **round brackets** by request (an exception to R3). Location is now `Kozhikode, India` in Sanity, the seed and the footer default.
- **Bottom-left:** two untitled vertical lists, medium weight: Instagram / LinkedIn, then Portfolio / Showreel / email (copies on click). The footer keeps its single list.
- **Image trail** (`ImageTrail`): moving the mouse over the empty right side (≥1024px; below that, the band above the statement) drops the next image (6 lander images, then the portrait, square CDN crops) under the cursor every 90px. Each pops in (`dur.fast`), holds (`trail.hold`) and fades slowly (`trail.fade`), then is removed; at most 12 at once. Touch: one per tap (not on links or letters). Reduced motion: fade only, no scale or tilt. Starts after the intro.
- Carrom keeps working with the walls as the only colliders.

### R7 — 2026-12-11: trail everywhere, sequential fade, hover nudge

- **Trail area** is the whole lander except text (supersedes R6's right side / top band): no images over the tagline, location, links, Reset or the statement's line boxes (padded 10px; the space beside its last line counts as empty). Paused while a letter is being dragged.
- **Fade one by one:** images wait for their turn, then fade oldest first, `trail.gap` (0.18s) apart, each over `trail.fade` (0.9s). Over 12 waiting, the backlog fades fast (`dur.fast`).
- **Softer appear:** `trail.appear` 0.9s with the new `ease.soft` (power3.out), from scale 0.75 (was 0.35s expo from 0.6).
- **Hover nudge:** resting the mouse on the first sentence for 2s grabs a letter (the one under the cursor, else the nearest), shows the aim line at `[ 25% ]` for `dur.fast`, then shoots it away from the cursor at 25% power. Once per hover; leaving re-arms it. Mouse only; off with reduced motion (carrom is off).

## Overview

| #   | Execution phase   | Plan phases                   | Status      |
| --- | ----------------- | ----------------------------- | ----------- |
| 1   | Foundation        | 0, 1, 2                       | Done        |
| 2   | Lander + About    | 3, 4, 5 + R1 About            | Done        |
| 3   | Home sections     | 6, 7, 8 + theme flow          | Done        |
| 4   | Work page         | 9 + optional page transitions | Not started |
| 5   | Ship              | 10, 11                        | Not started |

### R9 — 2026-12-18: Commercial / Spec, All Works subtitles
- Image & Motion is split into Commercial and Spec. All Works lists Commercial first, then Spec, then the rest.
- The `[ Spec Ad ]` tag is gone. All Works titles end in `(type of work)`, grey, smaller than the title and centred on it, with the year smaller still at its top right (no brackets).
- Commercial works are titled with the brand name only.

### R10 — 2026-12-19: All Works filters follow the scroll
- No visible "All works" label and no All filter. The categories sit centred, stick to the top, and cycle as their works scroll past; clicking one scrolls to its works.
- Spec and personal works are out of Lab, which is kept for other projects. Personal Works has its own Personal category.

### R11 — 2026-12-19: All Works stays still
- All Works is a full-screen panel that stays still while you scroll, like Selected Works. It shows only the current category's works; scrolling or clicking a filter swaps them in place (replaces R10's scrolling list).

### R12 — 2026-12-19: Motion / Image, order of works
- Categories are Motion, Image, Agents / Pipelines, Tools / Systems and Lab (empty, so hidden for now). Commercial, Spec and Personal are gone; Personal Works is now Motion Explorations (Personal), under Motion.
- Each work has an optional order number: within a category, numbered works come first (0, 1, 2...), the rest follow by name. Replaces the Studio drag order.

### R13 — 2026-12-19: Advanced Motion examples
- The demo-brand test videos and the grey template specimens are gone. The cover and the first row are six scenes made from day-dream carousels, and six more are made from public brand websites (Nike, NASA, IKEA, Porsche, Nintendo, Apple), marked as unofficial. Twelve videos, twelve templates, no repeats.

### R14 — 2026-12-19: Lab works, OTLW
- Lab has its first works, so its filter shows: Mixed Reality Home, Metaverse Prototype, Interactive AR NFTs (ordered 0 to 2). OTLW is a personal work under Image; it and Interactive AR NFTs are each other's related work.

---

## Phase 1 — Foundation

Goal: a running app with the design system and real data flowing from Sanity, before any feature work.

### 1.1 Repo + motion wiring (plan phase 0)
- [x] Next.js (App Router) + TS + Tailwind scaffold (pnpm)
- [x] Reference images in `docs/references/`
- [x] Prettier + lint config
- [x] Install GSAP (core, ScrollTrigger, Flip, SplitText) + Lenis; Lenis driven by GSAP ticker
- [x] Reduced-motion helper
- **Done when:** a blank page scrolls smoothly; GSAP ticker drives Lenis.

### 1.2 Design system (plan phase 1, §2)
- [x] Colour tokens (light/dark) as CSS variables, mapped into Tailwind
- [x] Fonts via `next/font`: Urbanist (titles) + Manrope (text) (R1; was Inter Tight)
- [x] Type scale: hero, statement, list, labels
- [x] Motion tokens (named eases + durations), used everywhere
- [x] `BoardGrid` component: invisible 3-col layout (~30/37/33) over a 12-col overlay, named slots, `fill` for full-screen; 2 cols on tablet, 1 on mobile (R1: no hairlines, letters or dot)
- **Done when:** a test page shows the board at all breakpoints in both themes.

### 1.3 Content (plan phase 2, §3)
- [x] Sanity schemas: `work` (+ gallery blocks), `workType`, `homePage` (incl. R1 About fields), `siteSettings`
- [x] Embedded Studio at `/studio`, desk structure (singletons pinned), orderable works, thumbnail preview
- [x] Tagged GROQ queries: home, work page, other works
- [x] Seed script (`pnpm seed`): work types + 12 placeholder works + home page (incl. About) + site settings
- **Needs from you:** a Sanity project ID + dataset + token (or permission to create one).
- **Done when:** 12 seeded works are visible in Studio and fetched on the home page as raw data.

---

## Phase 2 — Lander + About

Goal: the first two screens, complete. Plan §4.1–4.3 + R1.

### 2.1 Static lander + About (plan phase 3, §4.1 + R1)
- [x] Full-screen lander on `BoardGrid`: CTA cluster (Instagram, LinkedIn, copy-email), `<h1>` headline (smaller, offset left), tagline, small labels, 6 image slots
- [x] About section: label, centred statement, profile card, contact card (live local time), portrait + 1–2 images
- [x] One image layer spanning lander + About so the images continue across both
- [x] Mobile layout (13vw headline on 3 lines, CTA row, 4 lander images; About stacks) + own tablet image positions
- **Done when:** lander matches `ref-board.webp` in image placement (no grid lines); About matches `ref-about.png` in structure; both work at desktop and mobile.

### 2.2 Loader (plan phase 4, §4.2)
- [x] Image pops tied to real loads (≥120ms stagger) → headline chars (own `[data-char]` spans, not SplitText) → labels (R1: no hairline draw-in)
- [x] Wait for `document.fonts.ready`; minimum 1.2s, hard cap 4s from navigation start (+ CSS fallback if JS is late or fails)
- [x] Short repeat-visit version (sessionStorage in try/catch); scroll locked via Lenis
- [x] Reduced-motion path: 300ms fade
- **Done when:** all of the above behave as specified.

### 2.3 Carrom letters (plan phase 5, §4.3)
- [x] Matter.js dynamically imported after the loader; zero gravity; rectangle bodies per glyph; walls; hero images as static colliders (open decision #3)
- [x] Slingshot drag with aim line + `( 64% )` power readout; <6px cancels the shot (open decision #8)
- [x] DOM transform sync on GSAP ticker; sleeping; loop stops when idle; paused off-screen
- [x] `(↺) Reset`; debounced resize rebuild; reduced motion = static
- **Done when:** ~20 letters at 60fps, no escapes, touch scroll works outside letters, reset is exact.

---

## Phase 3 — Home sections

Goal: the rest of the home page, scroll and theme flow included. Plan §4.4–4.6, §2.3.

### 3.1 Selected Works (plan phase 6, §4.4)
- [x] 9 portrait cards with uppercase title + "N IMAGES" caption
- [x] Desktop: pinned horizontal scroll, arrows that move page scroll, `03 / 09` progress, hover scale
- [x] Under 768px / reduced motion: native scroll-snap row
- [x] Theme flow: light → dark as this section enters (open decision #2)
- **Done when:** pin + arrows + progress work; native row on touch; clean handoff to the list.

### 3.2 All Works list (plan phase 7, §4.5)
- [x] Rows: square thumbnail + huge uppercase name; all works listed (open decision #4)
- [x] Filter bar with `?type=` URL state; GSAP Flip transitions
- [x] Hover/focus: subtle scale of name + rounded thumbnail (R2, replaces the widen); others dim; touch fallback
- **Done when:** Flip filter with URL state; hover scale with no layout jump; touch fallback.

### 3.3 Contact footer (plan phase 8, §4.6)
- [x] Light board bookend (dark → light), shared `BoardGrid`
- [x] Footer headline, large copy-email, socials, live IST clock, © line, Back to top
- **Done when:** light bookend, live IST clock, copy email.

---

## Phase 4 — Work page

Goal: `/work/[slug]` complete. Plan §5, plus §6 transitions.

### 4.1 Work page (plan phase 9)
- [x] Fixed `[←] Back` (router back if there's history, else `/`); Lenis re-synced so scroll restores
- [x] Grid header: title, meta cells, summary, cover (video autoplay muted loop + poster), entrance animation
- [x] Gallery blocks (image / video / text / pair) on the 12-col grid, ScrollTrigger batch fade-up, videos play only in view
- [x] Credits; Other Works grid, same-type first (open decision #5); shared footer; per-page metadata
- [x] Video: Mux for long media, Sanity files for short loops (open decision #6). Built; not yet tried with real video (the seed has none)
- **Done when:** fixed back with scroll restore; grid header; gallery blocks; other works hover/scale.

### 4.2 Page transitions (optional, open decision #7)
- [ ] ~~Board-wipe 0.4s.~~ **Skipped** at the 4.1 review (2026-12-11).

---

## Phase 5 — Ship

Goal: fast, accessible, live on 5x00.art. Plan §6–7.

### 5.1 QA (plan phase 10)
- [x] LCP < 2.5s on 4G, CLS < 0.05; Matter.js not in the initial bundle. Lighthouse mobile, applied 4G throttling: LCP 1.7s home / 1.8s work, CLS 0. (Lighthouse's *simulated* model reports 3.0s / 3.4s; see the 5.1 report.)
- [x] Keyboard + focus-visible, heading hierarchy, AA contrast, reduced-motion paths. Lighthouse accessibility 100 on home and work.
- [x] Metadata, OG images, `sitemap.xml`, `robots.txt`, `Person` / `CreativeWork` JSON-LD
- [x] Vercel Analytics (open decision, default on)
- [x] Resize QA at 1280, 1440, 1920, 2560, 768, 390 (and a live resize across them)
- **Done when:** budgets met; all widths checked.

### 5.2 Deploy (plan phase 11): **not needed** (dropped 2026-12-11)
- [ ] Vercel project + env vars (see `.env.example`)
- [ ] `5x00.art` apex canonical, `www` redirect
- [ ] Sanity CORS origins; publish webhook → revalidate-by-tag route
- [ ] Optional: Presentation tool / draft mode
- **Needs from you:** Vercel account, DNS access for 5x00.art, Sanity admin.
- **Done when:** a Studio publish appears live on 5x00.art within ~10s.
