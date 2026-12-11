@AGENTS.md

# 5x00.art portfolio

- **Spec:** [docs/5x00-portfolio-plan.md](docs/5x00-portfolio-plan.md). Read it fully before building anything.
- **Execution order:** [docs/EXECUTION.md](docs/EXECUTION.md), with 5 phases split into sub-phases. Its **Revisions** section overrides the plan where they conflict.
- **References:** `docs/references/` (`ref-board`, `ref-carousel`, `ref-list`, `ref-about`). They're named by content, not by the brief's numbering.

**Current phase:** Build done (1.1–5.1 merged). 4.2 and 5.2 were dropped (no transitions; deploy is out of scope). Real works are in Sanity via `scripts/import-works.mjs` (encodes into the git-ignored `.media-cache/`; re-runs keep Studio edits unless `--overwrite`).

## Rules

- Build **one sub-phase at a time**. At the end, report what was built, what's left, any deviations, and which open-decision defaults were used. Then stop and wait for review.
- Tick the checkboxes in `docs/EXECUTION.md` and update **Current phase** above as work moves on.
- Open decisions use the defaults in plan §8 unless the user says otherwise. Flag them in the phase summary.
- Labels use **square brackets** (`[ 09 ]`, `[↺] Reset`, `[ Copied ]`), never round ones (R3).
- Use the motion tokens only (no ad-hoc eases or durations). Every animated feature has a reduced-motion path.
- Import GSAP and plugins only from `@/lib/gsap`; read reduced motion via `@/lib/reduced-motion`.
- `cacheComponents` is on: pages you leave stay in the DOM hidden (React `<Activity>`), with effects cleaned up and re-run on return. Create all GSAP/ScrollTrigger work inside `useGSAP` so it is reverted on hide and rebuilt on show.
- Board layout: `@/components/board/BoardGrid` (invisible grid, `fill` = full screen). Slots are `A0`–`C8` (letter = column, 0 = short top row); spanning content goes in its children on the 12-col overlay. Tokens: `globals.css` (colours `board/ink/ink-strong/line`, text `label/hero/hero-sm/statement/list/list-sm`, fonts `font-display` (Urbanist, titles) / `font-sans` (Manrope), `--motion-*`) and `@/lib/motion` (GSAP eases/durations). Dark theme = `data-theme="dark"` on any wrapper.
- Content: fetch only through `@/sanity/lib/content` (`getHome`, `getWork`, `getWorkSlugs`), which wrap `sanityFetch` (`"use cache"` + `cacheTag(<_type>)` + `cacheLife("content")`: refresh after 60s, set in `next.config.ts`). Publishing in Studio hits the webhook `src/app/api/revalidate` (signed with `SANITY_REVALIDATE_SECRET`), which expires that type's tag at once. Schemas in `src/sanity/schemaTypes`; result types in `src/sanity/lib/types.ts`. `/studio` sits outside the `(site)` route group so Lenis never wraps it. Secrets live in `.env.local` only.
- Home (R4, R6): `src/components/home/` (`Lander`, `Statement`, `ImageTrail`). The lander is one screen: [tagline] top-left, location + `LiveClock format="round"` top-right (round brackets by request, the one exception to the square-bracket rule), statement left, two untitled link lists bottom-left (`SocialList` / `WorkList` from `@/components/ui/SocialLinks`, fed by `siteSettings`). No cards and no fixed images: `ImageTrail` spawns images under the cursor on the right side of the lander only (R8: right of the middle or the statement's widest line, image left edges held there; off on phones where there's no room, `MIN_ROOM`) and never on text (R7: the `TEXT` selector plus the statement's `[data-text]` line boxes), which fade out one by one (pool = `heroImages` only, via `squareImageUrl` in `@/sanity/lib/image`; size grows with mouse speed, `TRAIL.speed`; tuning in `TRAIL`, timing in `trail` motion tokens). The portrait is not in the trail: `NamePortrait` shows it bottom-right while the name's `[data-name]` words (from `heroLine2`) are hovered. The statement's first sentence is `[data-char]` glyphs (`splitLead` in `Statement.tsx`); everything else on the lander is a `[data-slot]`.
- Intro: `IntroSequence` wraps the lander (`data-intro` pending → running → done) and fires `INTRO_DONE_EVENT` on window when finished; start anything that needs final glyph positions after it. The lander has no `data-pop` images since R6 (the pop step is a no-op).
- Carrom (2.3): `src/components/home/carrom/` — `world.ts` (`CarromWorld`, all tuning in `PHYS`) gets Matter.js injected (dynamic import in `CarromLetters`, slot B4 of the lander, which also renders Reset). Runs on the statement's first-sentence glyphs (R4); walls are the only colliders since R6. R7 hover nudge: 2s on the first sentence (`[data-lead]`) flicks one letter at 25% (`NUDGE`). Letters move via inline `transform` only; `#lander[data-carrom="on"]` while live. Anything else that transforms `[data-char]` must not run while it is on.
- Selected Works (3.1): `SelectedWorks.tsx` pins (≥768px, motion) or falls back to a native snap row; arrows + readout share one position model. `ThemeZone` sets `body[data-theme="dark"]` while it spans the viewport middle.
- All Works (3.2, R2): `AllWorks.tsx`; `?type=` is read via `useSearchParams` in `AllWorksFiltered`, wrapped in `<Suspense>` with the unfiltered list as fallback (keeps `/` static). Filters use `pushState`; rows stay in the DOM and toggle `display` so Flip animates leavers. Flip runs with `absolute: true`, so the list height is held and tweened (grow at once, shrink eased) or the list collapses and the footer jumps over the rows. The hover dim rule lives in `globals.css`. Hovering/focusing a row shows its `cardImage` in a preview box in the right column (md+), slid to the row.
- Footer (3.3): `@/components/site/ContactFooter` (shared with the work page; `location`/`timeZone` default to Kozhikode / Asia/Kolkata), placed **after** the `ThemeZone` so it is light. Shared bits in `@/components/ui`: `SocialLinks`, `CopyEmail`, `LiveClock` (`format`: plain / square / round), `BackToTop` (Lenis, `dur.scroll`).
- Work page (4.1): `src/app/(site)/work/[slug]/page.tsx` (every slug prerendered via `generateStaticParams`; unknown → `notFound()`), parts in `src/components/work/` (`BackButton`, `WorkHeader`, `Media`, `WorkGallery`, `Reveal`, `WorkCredits`, `OtherWorks`). Header entrance hides via `[data-work-intro="pending"]` in `globals.css` (4s fallback); the title's word masks are padded (`.work-title-word-mask`) and the split is reverted after the rise so descenders never clip. The meta's first cell follows `clientRole`: Client / Agency label, or no cell for Spec (spec ads). `Media` renders image / video file / Mux (`@mux/mux-player-react/lazy`); loops play only in view and don't autoplay with reduced motion. Gallery and Other Works fade up via `<Reveal>` (`[data-reveal]`, ScrollTrigger.batch).
- Scroll on navigation: `RouteSync` in `SmoothScroll` saves each path's scroll and restores it on Back/Forward (Next doesn't restore the window scroll with `<Activity>`), stopping Lenis during the restore; pushes keep Next's scroll-to-top. `[←] Back` uses `hasInAppHistory()` from `@/lib/nav-history` (`NavHistory` in the site layout).
- QA (5.1):
  - Secondary text uses `text-ink-muted` (AA on both boards), never `opacity-*`.
  - Links in lists are at least 24px tall (`inline-flex min-h-6 items-center`).
  - LCP elements (the lander statement `<p data-statement>` and the work cover) are visible from first paint and only rise in by CSS (`rise-in` in `globals.css`, marked `data-shown` once played). Never start an LCP element at opacity 0 or fully clipped.
  - `@/lib/gsap` restores focus after `ScrollTrigger.refresh()` (pins drop it).
  - SEO: `@/lib/site` (`SITE_URL` from `NEXT_PUBLIC_SITE_URL`, default https://5x00.art; `jsonLd()`), `src/app/sitemap.ts` and `robots.ts`, and a title template in the root layout. Home metadata comes from Site settings → SEO.
  - Vercel Analytics is in the site layout. It 404s locally, which is expected.
- Kill and recreate ScrollTriggers on route change; call `ScrollTrigger.refresh()` after list/carousel images load.

## Stack

Next.js 16 (App Router, `src/`) · TypeScript · Tailwind v4 · pnpm · GSAP (ScrollTrigger, Flip, SplitText) · Lenis · Matter.js (dynamic import) · Sanity (project `ip0pvnmb`, dataset `production`, embedded Studio at `/studio`) · Vercel.
