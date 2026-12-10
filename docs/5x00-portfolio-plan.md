# 5x00.art — Portfolio Site Execution Plan

> **For Claude Code:** Read this whole document before writing anything. Build it **one phase at a time**. At the end of each phase, stop, list what was built, what's left, and any decision that went differently from this plan. Then wait for review. Don't start the next phase on your own. Where this plan marks something as an **Open decision**, use the stated default and flag it in your phase summary.

---

## 0. Reference images

Put the three reference images in `/docs/references/` so you can look at them while building:

| File                | What it is                                                                                                                                                                            | Used for                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `ref-board.webp`    | Light grey editorial "Visual [→] Board" layout. Hairline grid, A/B/C column labels, small mono-ish labels in cells, huge tight grotesk headline, square images scattered across cells | **Hero/lander layout, footer layout, work page header** |
| `ref-carousel.webp` | Dark horizontal row of portrait cards with an uppercase title and an "N IMAGES" caption under each, plus prev/next arrow buttons                                                      | **Selected Works horizontal section**                   |
| `ref-list.webp`     | Black background. Huge bold uppercase names stacked tightly, each with a small square thumbnail to its left                                                                           | **All Works list**                                      |

Note: the brief calls these by different numbers. This plan names them by **content**, so go by the names above.

---

## 1. Stack

| Concern       | Choice                                                                                                                                                                   | Why                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework     | **Next.js (App Router) + TypeScript**                                                                                                                                    | Works well with Sanity, uses ISR, deploys on Vercel                                                                                           |
| Styling       | **Tailwind CSS**, with design tokens in CSS variables                                                                                                                    | Fast grid work. Keep the tokens in one place                                                                                                  |
| Animation     | **GSAP** (core, ScrollTrigger, Flip, SplitText)                                                                                                                          | GSAP and all its plugins are free now. One library covers the loader, the pinned horizontal scroll, the filter re-layout and the letter split |
| Smooth scroll | **Lenis**, driven by GSAP's ticker                                                                                                                                       | Lets ScrollTrigger and Lenis stay in sync                                                                                                     |
| Physics       | **Matter.js**, loaded with a dynamic import after the hero is visible                                                                                                    | Mature 2D rigid-body engine with zero-gravity support, collisions and sleeping                                                                |
| CMS           | **Sanity** (next-sanity, embedded Studio at `/studio`)                                                                                                                   | Your choice                                                                                                                                   |
| Images        | `@sanity/image-url` + `next/image` with hotspot/crop                                                                                                                     | Handles responsive sizes and focal points                                                                                                     |
| Video         | **Open decision.** Default: **Mux** via the Sanity Mux plugin for anything longer than a short loop. Sanity file assets are fine for short muted loops under about 10 MB | Sanity's file CDN doesn't do adaptive streaming, and your work is video-heavy                                                                 |
| Hosting       | **Vercel**, domain `5x00.art`                                                                                                                                            |                                                                                                                                               |
| Revalidation  | Sanity webhook → Next.js on-demand revalidation by tag                                                                                                                   | Publishing in Studio updates the site within seconds, with no rebuild                                                                         |

**Routes:** `/` (home), `/work/[slug]`, `/studio`.
Keep the route structure open for later additions. A `/lab` route for the component collection is planned for this domain.

---

## 2. Design system (Phase 1 output)

### 2.1 Grid ("the board")

- Every page sits on one **board grid**: visible 1px hairlines in a low-contrast tone, matching `ref-board.png`.
- Desktop: **3 visible columns** of unequal width, roughly 30 / 37 / 33 (as in the reference). Underneath them is a **12-column layout grid** for placing content precisely. The rows are about one fifth of the viewport height. The top row is a short **label row**.
- Column labels **A / B / C** sit in the label row, left-aligned in each column. A small filled dot sits at the far top-right, as in the reference.
- Tablet: 2 visible columns. Mobile: 1 column plus a 2-column sub-grid for labels. Hairlines stay on at every size.
- Build the grid as **one reusable component**. It takes slot names (for example `topRight`, `midLeft`, `bottomLeft`) so that sections place content by slot, not by ad-hoc absolute positioning.

### 2.2 Type

- **Display:** a tight neo-grotesk, bold for the list and medium for the hero. Licensed option: Neue Haas Grotesk Display. Free fallback: **Inter Tight** (variable). **Open decision:** default to Inter Tight until a licence is bought. Self-host it with `next/font`.
- **Labels:** the same family at small size (11–13px) with normal tracking. Parenthesised and bracketed labels are a recurring motif: `( … )`, `[→]`, `(→.)`.
- Hero headline: about 11–13vw on desktop, line-height about 0.9, slight negative tracking.
- List names: about 7–9vw, uppercase, bold, line-height about 0.85, so the rows nearly touch as in `ref-list.png`.

### 2.3 Colour

- Light board: background about `#EBEBEB`, ink about `#3A3A3A`, hairlines about `#D6D6D6`.
- Dark: background about `#0A0A0A`, ink `#F2F2F2`, hairlines about `#1E1E1E`.
- **Open decision, theme flow.** Default: the hero is light. The background **animates to dark** as Selected Works comes in, so the carousel and list are dark as in their references. It **animates back to light** for the footer, so the page starts and ends on the board look. Drive this with one ScrollTrigger that toggles a CSS variable on `<body>`.

### 2.4 Motif

- Use `[→]` as the site's mark for CTAs and links, and `[←]` for Back.

### 2.5 Motion tokens

- Define named eases and durations once (for example `ease.out = expo.out`, `dur.fast = 0.35s`, `dur.base = 0.6s`) and use only these.
- Respect `prefers-reduced-motion` everywhere. The fallback for each feature is listed with it below.

---

## 3. Sanity content model (Phase 2)

### 3.1 Documents

**`work`**

- `title` (string, required)
- `slug` (from title, required)
- `client` (string)
- `year` (number)
- `workTypes`: array of references to `workType`, at least 1
- `role` (string, for example "Creative direction, CG, AI pipeline")
- `summary` (short text, 1–3 sentences)
- `thumbnail`: image with hotspot, **square**. Used in the list and the "other works" strip
- `cardImage`: image with hotspot, **portrait 3:4**. Used in the Selected Works carousel
- `cover`: image or video. Hero media on the work page
- `gallery`: an ordered array of blocks:
  - `imageBlock`: image, layout of full, half or third, and an optional caption
  - `videoBlock`: Mux asset or file, autoplay-loop flag, poster
  - `textBlock`: short portable text
  - `pairBlock`: two media side by side
- `credits`: array of `{label, value}`
- `externalLink` (optional)
- Derived, not stored: **media count** = the number of image and video items in the gallery. The carousel card shows this as "12 IMAGES" / "4 FILMS", as in `ref-carousel.png`.

**`workType`**: `title`, `slug`, `order`. For example: CG+AI Visualization, Generative Film, Campaign, Pipeline / Tools, Web.

**`homePage`** (singleton)

- `heroLine1` (default "Hello I'm"), `heroLine2` (default "Subin Krishna")
- `tagline` (default "CREATIVE DIRECTION & PRODUCTION")
- `heroImages`: an ordered array of **exactly 6** images, used in the scattered loader and hero. Slot positions are fixed in code, not set in the CMS.
- `selectedWorks`: an ordered array of references to `work`, validated to **exactly 9**, unique
- `boardLabels`: optional small strings for the grid cells (for example "Kozhikode, IN", "Est. 2014", "01–09.")

**`siteSettings`** (singleton)

- `email`, `instagramUrl`, `linkedinUrl`
- `footerHeadline` (default "Let's make something [→]")
- SEO defaults: title, description, OG image

### 3.2 Studio

- Add a custom desk structure that pins the two singletons at the top, then Works, then Work Types.
- Make the work list orderable by drag (orderable-document-list plugin). The **All Works list** uses this order.
- Add a preview in Studio that shows the thumbnail.

### 3.3 Queries (describe, then implement)

- **Home:** the homePage singleton with expanded selected works (title, slug, cardImage, media count, primary type). Also all works in manual order (title, slug, thumbnail, types). Also all workTypes, used only if at least one work uses them. Also siteSettings.
- **Work page:** one work by slug, all its blocks, and siteSettings. Also **other works**: every other work, with works that share a type with the current one listed first, then by manual order.
- Tag every query so the webhook can revalidate it.

### 3.4 Seed

- Write a seed script that creates the work types and **12 placeholder works** with picsum or placeholder images, so every phase can be built before real content exists.

---

## 4. Home page

### 4.1 Hero / lander (Phase 3: static layout)

Layout on the board grid, desktop:

- **Label row:** A / B / C labels, top-right dot.
- **Top-right cell (column C, rows 1–2):** CTA cluster laid out on the grid, not as a nav bar. Three stacked or offset items, each a small label with the `[→]` motif:
  - `Instagram [→]` (new tab)
  - `LinkedIn [→]` (new tab)
  - `hello@… [→]`: a `mailto:` link. On click it also copies the address to the clipboard and shows a small "Copied" label for 1.5s.
- **Headline:** "Hello I'm" / "Subin Krishna" on two lines, spanning columns A–C, centred vertically on the board as "Visual [→] Board" is in the reference. Optional: put a `[→]` glyph before line 2 to echo the reference. It's a single glyph, so the physics treats it as one letter.
- **Tagline:** `[CREATIVE DIRECTION & PRODUCTION]` in a mid-row cell, in the slot of the reference's `( Таня Богомолова )` label, to the right of line 1.
- **Small board labels:** in the remaining cells, for example "Int. #" and "01–09." at the bottom-right, the same way as the reference's small labels.
- **6 hero images:** square-ish, placed in fixed slots that echo the reference: top-left of B, right edge of C, bottom-left of A, bottom of C. Some may bleed past the viewport edge, as in the reference.
- Mobile: headline at about 16vw on three to four lines, CTAs in a row under the label row, and 4 of the 6 images.

Accessibility: render a real `<h1>` with the text "Hello I'm Subin Krishna", visually identical to the headline. The per-letter spans used by the physics are `aria-hidden`.

### 4.2 Loader (Phase 4)

The loader _is_ the hero assembling itself. There is no separate loading screen.

1. On first paint, show the board grid and labels only. The hairlines draw in over about 0.6s, scaling from 0 along their axis.
2. Preload the 6 hero images and **wait for fonts** (`document.fonts.ready`). The physics needs final glyph metrics.
3. As each image finishes loading, **pop it in** one by one in a set order. The pop: scale 0.6 → 1, slight overshoot (back.out), and a clip-path reveal. Stagger at least 120ms apart, even if the images load together, so the sequence reads.
4. When all 6 are in, fade in the headline: a SplitText stagger on characters, opacity 0 → 1 with y 20% → 0, about 0.9s total. The tagline, CTAs and labels fade in last.
5. **Timing guards:** minimum sequence about 1.2s, so it doesn't flash. Hard cap 4s: past that, show whatever is ready and move on.
6. **Repeat visits** in the same session: play a shortened version of about 0.5s. Use a sessionStorage flag inside try/catch, and if storage throws, play the full sequence.
7. Page scroll is locked until step 4 finishes. Release it via Lenis stop/start.
8. Reduced motion: no pops, just a simple 300ms fade of everything.

### 4.3 Carrom letters (Phase 5)

**Concept:** every glyph of the headline is a puck on a frictionless board. The user drags a letter back like a slingshot and releases it. The letter shoots off and knocks into the other letters, which slide and spin and then settle.

**Setup**

- After the headline fade-in, measure every character span (getBoundingClientRect relative to the hero). Skip spaces.
- Create a Matter.js world with **gravity 0**. Each glyph is a **rectangle body** sized to its measured box, slightly inset.
  - Known limit: rectangles are rough for thin glyphs like `I`, `'` and `l`. This is acceptable and reads fine in motion. Don't build convex hulls from glyph outlines unless the rectangles look clearly wrong in review.
- Body properties (tune in review): restitution about 0.85, friction 0, frictionAir about 0.04 (so pucks glide, then stop), angular damping via frictionAir.
- **Walls:** four static bodies at the hero section bounds. Letters stay inside the hero.
- **Open decision:** default is that the 6 hero images are **static colliders** too, so letters bounce off them. This makes the board feel physical.
- The CTAs and labels are **not** colliders. Letters pass under them on a lower z-index layer, and the CTAs stay clickable.

**Interaction (slingshot)**

- Pointerdown on a letter selects it, and the letter scales to 1.08.
- Dragging back draws a thin **aim line** from the letter in the **opposite** direction of the drag, plus a small power readout in the board-label style, for example `( 64% )`.
- The pull is clamped to a maximum distance. Power maps to launch velocity with a mild curve.
- On release, set the velocity on that body. A small drag (under about 6px) cancels the shot, so a click isn't a shot.
- Use Pointer Events so mouse, pen and touch all work. Set `touch-action: none` **only on the letter spans**, so touch scrolling works everywhere else in the hero.
- Cursor: `grab` on letters and `grabbing` while dragging.

**Rendering**

- No canvas renderer. Sync each DOM span's `transform` (translate and rotate) to its body every frame, on GSAP's ticker.
- Turn on Matter **sleeping**, and only step the engine while at least one body is awake. When everything is asleep, stop the loop, so an idle page costs no CPU.

**Reset**

- Once any letter has moved, a small `(↺) Reset` label appears in an empty board cell. Clicking it tweens every letter back to its original position and rotation (0.8s, expo.inOut). Bodies are reset to match.
- On viewport **resize**: debounce, reset instantly, re-measure, rebuild the world.

**Performance and loading**

- Import Matter.js dynamically after the loader finishes. Nothing about the physics should block first paint.
- Pause the engine when the hero is off-screen, using an IntersectionObserver.

**Reduced motion:** letters can't be dragged. Show the static headline.

**Acceptance:** about 20 letters at 60fps on a mid-range laptop. No letter can escape the hero. The page still scrolls when the hero is touched outside the letters. Reset always restores the exact original layout.

### 4.4 Selected Works: horizontal (Phase 6)

- A section heading in board style: `Selected Works` plus `( 09 )`, in a label cell.
- **9 portrait cards** (3:4 `cardImage`) in a single row, styled as in `ref-carousel.png`. Under each card: the title in uppercase small type, and the media count ("12 IMAGES"). Optional third line: primary work type.
- **Desktop:** the section **pins** with ScrollTrigger. Vertical scroll moves the track horizontally. The pin length equals the track's overflow width, so one wheel notch moves the track the same distance as normal scrolling.
  - Prev and next arrow buttons in round outlines, as in the reference, bottom-right. They scroll to the previous or next card by moving the page's scroll position. The track itself isn't moved directly, so scroll and the arrows never get out of sync.
  - A progress indicator in a label cell: `03 / 09`.
  - Card hover: the image scales to 1.04 inside its frame (overflow hidden), and the caption shifts up 4px. Click goes to `/work/[slug]`.
  - Once the last card is fully in view, the pin releases and normal vertical scroll continues into the list.
- **Touch / mobile (under 768px):** no pin. Use a native horizontal scroll row with scroll-snap and cards at about 78vw. Pinned horizontal scroll feels poor on phones.
- Reduced motion: no pin on any device, just the native horizontal row.

### 4.5 All Works list (Phase 7)

- Heading row: `All Works` plus `( N )`.
- **Filter bar** above the list: `All` plus every work type in use, rendered as labels like `[ All ]  CG+AI  Film  Campaign  Pipeline`. The active filter shows in brackets or full opacity, and inactive filters at 40%.
  - Filter state is kept in the URL query (`?type=film`), so a filtered view can be linked and Back works.
  - When the filter changes, use **GSAP Flip**: removed rows fade and collapse, remaining rows slide into their new positions, and added rows fade up. Total under about 0.6s.
- **Rows**, styled as in `ref-list.png`: a small square thumbnail, about the cap height of the name, then the name in huge bold uppercase. Rows are tight, with no dividers. All works are listed, including the 9 selected (**Open decision**, see §8).
- **Hover (pointer devices only):** the **thumbnail widens** horizontally until the name text is pushed **flush to the right edge** of the row.
  - Implementation note: measure the row width and the text width, set the target thumbnail width to their difference minus the gap, and animate the width (0.5s, expo.out). The image is `object-fit: cover` with hotspot, so it reveals a wider crop instead of stretching.
  - Re-measure on resize and after font load.
  - Other rows dim to about 50% while one row is hovered.
  - Click goes to `/work/[slug]`.
- **Touch devices:** no hover state. Thumbnails stay square, and a tap opens the work.
- Keyboard: rows are links. Focus-visible triggers the same widen effect.

### 4.6 Contact footer (Phase 8)

- Back to the **light board** (see §2.3). It uses the same grid component as the hero, so the page is bookended.
- Layout:
  - The big headline uses the same type scale as the hero, for example "Let's make" / "something [→]" (from `siteSettings.footerHeadline`).
  - The email address is large in its own cell, with copy-on-click (same behaviour as the hero CTA).
  - Instagram and LinkedIn are in the top-right cell, matching the hero.
  - Board labels: "Kozhikode, Kerala, IN", **live local time** (Asia/Kolkata, updating each minute, for example `( 21:14 IST )`), "© 2026 day-dream", and a `Back to top [↑]` link.
- Optional: reuse 2–3 of the hero images as small scattered tiles, to echo the opening.

---

## 5. Work page `/work/[slug]` (Phase 9)

- **Back button:** `[←] Back`, **position fixed** at the top-left. It stays with the viewport as the user scrolls, sitting in the board's label-row height.
  - Behaviour: if there's in-app history, go back with the router, which returns to the home page at the previous scroll position. Otherwise push `/`.
  - Restore scroll on return: Next.js does this for back navigation. Make sure Lenis doesn't override it. Re-sync Lenis after the route change.
- **Header**, laid out on the board grid like the hero:
  - Title large, spanning columns.
  - Meta in label cells: `( Client )`, `( Year )`, `( Type )`, `( Role )`.
  - Summary in one cell.
  - Cover media below the header. It's full-bleed or spans columns A–C. A video cover autoplays muted and loops, with a poster.
  - Entrance: the header text fades in with the same SplitText stagger as the hero (shorter), and the cover reveals with a clip-path.
- **Gallery blocks** render in order. Full, half and third layouts snap to the 12-column grid. Each block fades up as it enters (ScrollTrigger batch). Videos play only while in view.
- **Credits** list in board-label style.
- **Other works** section at the bottom:
  - Heading `Other Works ( N )`. A grid of **square thumbnails**: 4 columns on desktop, 2 on mobile. Title and type are small under each thumbnail.
  - Hover: the tile **scales slightly** (1.04, 0.4s) and the others dim slightly. Click opens that work.
  - Order: works that share a type first, then the rest. **Open decision**, see §8.
- Footer: the same contact footer as home.
- Metadata: title, description and OG image from the work's cover.

---

## 6. Cross-cutting (Phase 10)

- **Page transitions (optional, do last):** a simple board-wipe. A full-screen panel in the board colour slides across in 0.4s and the next page's header animates in. Skip it if it fights scroll restoration.
- **Performance budget:** LCP under 2.5s on 4G, CLS under 0.05. Hero images are served at their real display size with `priority`. Everything below the fold is lazy-loaded. Matter.js stays out of the initial bundle.
- **Accessibility:** a real heading hierarchy. All interactive elements are reachable by keyboard and have visible focus. Reduced-motion paths as specified in each section. Colour contrast AA for label text. Note that `#3A3A3A` on `#EBEBEB` passes.
- **SEO:** metadata per page, OG images, `sitemap.xml` and `robots.txt`. Structured data: `Person` on home and `CreativeWork` on work pages.
- **Analytics:** Vercel Analytics, or none. **Open decision**, default: Vercel Analytics.
- **Resize robustness:** the physics, the horizontal pin and the list hover widths all re-measure on debounced resize and after fonts load. Check that 1280, 1440, 1920, 2560, 768 and 390 widths all look intentional.

---

## 7. Deploy (Phase 11)

1. Create the Vercel project and set the env vars: Sanity project ID, dataset, read token, revalidate secret.
2. Point the `5x00.art` DNS at Vercel. Use the apex as canonical and redirect `www`.
3. Add `5x00.art` and the Vercel preview domains to the Sanity CORS origins.
4. Sanity webhook on publish/unpublish of `work`, `workType`, `homePage` and `siteSettings` → the revalidate route → revalidate by tag.
5. Turn on Sanity's Presentation tool / draft mode for live previews in Studio. **Optional.**
6. Smoke test: publish an edit in Studio and see it live on the site within about 10s.

---

## 8. Open decisions (defaults used unless told otherwise)

| #   | Decision                                              | Default                                                          |
| --- | ----------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | Display font                                          | Inter Tight now; swap to a licensed grotesk later                |
| 2   | Theme flow                                            | Light hero → dark works → light footer                           |
| 3   | Hero images as physics colliders                      | Yes                                                              |
| 4   | Does the All Works list include the 9 selected works? | Yes, every work                                                  |
| 5   | "Other works" on the work page                        | All other works, same-type ones first                            |
| 6   | Video hosting                                         | Mux for anything substantial; Sanity file assets for short loops |
| 7   | Page transitions                                      | Simple board-wipe, built last and optional                       |
| 8   | Slingshot vs flick shooting                           | Slingshot (drag back, release)                                   |

---

## 9. Phase checklist

| Phase | Scope                                                                                                   | Done when                                                                                                |
| ----- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 0     | Repo, Next.js + TS + Tailwind, Lenis + GSAP wiring, lint/format, reference images in `/docs/references` | Blank page scrolls smoothly; GSAP ticker drives Lenis                                                    |
| 1     | Design tokens, fonts, board grid component with slots, colour themes, motion tokens                     | A test page shows the grid at all breakpoints in both themes                                             |
| 2     | Sanity schemas, Studio at `/studio`, desk structure, queries, seed script                               | 12 seeded works are visible in Studio and fetched on the home page as raw data                           |
| 3     | Hero static layout + CTAs + tagline + labels + images                                                   | Matches `ref-board.png` in structure at desktop and mobile                                               |
| 4     | Loader sequence                                                                                         | Pops tied to real image loads; min/max timing guards; short version on repeat visit; reduced-motion path |
| 5     | Carrom physics                                                                                          | Acceptance criteria in §4.3 met                                                                          |
| 6     | Selected Works horizontal                                                                               | Desktop pin with arrows and progress; native row on touch; clean handoff to the list                     |
| 7     | All Works list + filter + hover-widen                                                                   | Flip filter with URL state; hover pushes text flush right with no layout jump; touch fallback            |
| 8     | Contact footer                                                                                          | Light board bookend, live IST clock, copy-email                                                          |
| 9     | Work page                                                                                               | Fixed back button with scroll restore; grid header; gallery blocks; other works hover/scale              |
| 10    | Perf, a11y, SEO, resize QA                                                                              | Budgets in §6 met; all listed widths checked                                                             |
| 11    | Deploy + webhook + domain                                                                               | Studio publish appears live on 5x00.art                                                                  |

---

## 10. Risks to watch

- **The hero does too much.** Loader, physics and a fixed grid all compete on the first screen. Keep the loader short. The physics is invisible until someone grabs a letter, and that's intended. Don't add idle animation to the letters.
- **Pin length.** Nine cards plus a pinned scroll is fine. If cards get wider, check that the horizontal section doesn't take more than about 2.5 viewport heights of scrolling, or it will feel like a trap.
- **Hover-widen needs exact measurement.** It breaks if it measures before fonts load or after a resize without re-measuring. Gate it on `document.fonts.ready` and debounce re-measures.
- **Lenis + ScrollTrigger + Next.js route changes.** This is the most common source of bugs: stale triggers and wrong scroll positions after Back. Kill and recreate the triggers on every route change, and call `ScrollTrigger.refresh()` after images in the list and carousel load.
- **Video weight.** Covers and gallery videos are where the performance budget goes. Use posters, `preload="none"` below the fold, and play only while in view.
