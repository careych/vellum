# vellum — Homepage Design Specification (v1)

> This is a complete, build-ready design spec. Implement it exactly. Where a value is given, use that value. Do not improvise the layout. Ask before deviating.

## Design philosophy (read first)
- **Photos are the content, the UI is the frame.** Every UI element either showcases a photo or gets out of the way.
- **Bold in scale & layout, minimal in color & ornament.** Big images, big type, generous whitespace — but only the established palette, no decorative clutter.
- **A hero is an argument, not a container.** It must look intentional and composed, never a random image stretched edge to edge.
- Reference standard: high-end editorial photography portfolio sites (Squarespace "Nevins", interior-design "Atelier" full-bleed showcase). Calm, immersive, distraction-free.

## Locked design tokens (already in globals.css — do not change)
- Canvas `--background` #FAF9F7 · Card #FFFFFF · Foreground #111318
- Accent (taupe) `--primary` #7A6351 · Muted #F2F1EF · Border #E5E3DF
- Font: Geist Sans · Radius 12px · Whisper shadows (card / lifted) · Motion 150ms / 300ms
- All overlaid-on-image text must hit WCAG AA (4.5:1) against the darkened region it sits on.

---

## SECTION 1 — HERO (full-bleed editorial cover)

**Purpose:** the "stop the scroll" moment. One commanding image + the brand mark, like a magazine cover.

**Layout**
- Full viewport width (break out of the centered container). Height: `75vh` desktop, `60vh` tablet, `52vh` mobile. Never taller than the viewport — images must be visible right after the hero with a short scroll.
- Background image: `object-fit: cover`, centered. Smooth `scale(1.03)` very slow zoom over 20s on load (optional, respect reduced-motion).

**Image selection logic (critical — this caused a bug before):**
1. Choose the most recent image where `width > height * 1.2` (clearly landscape). Certificates, screenshots, and portraits are EXCLUDED from being the hero background.
2. If an image has an admin "featured" flag (add a `is_hero` boolean to the images table; default false; admin can toggle "Set as hero" in the lightbox), that always wins.
3. If NO landscape image exists: render a **no-image hero** — the warm #FAF9F7 canvas, the large "vellum" wordmark + tagline centered or lower-left, a hairline bottom border. A clean empty hero beats an ugly stretched one. Never stretch a portrait/screenshot across the hero.

**Overlay content (bottom-left, magazine-cover position, padding 48px desktop / 24px mobile):**
- Scrim: a gradient from `rgba(0,0,0,0.55)` at the bottom-left fading to transparent toward the top-right — ONLY enough to make text legible. Warm it slightly (mix toward #1a1410), never a flat black wash over the whole image.
- `vellum` wordmark: Geist Sans, `font-weight: 300`, `clamp(3rem, 7vw, 6rem)`, letter-spacing `-0.03em`, color #FFFFFF.
- Tagline below: "Personal photograph archive", `text-transform: uppercase`, `letter-spacing: 0.18em`, `font-size: 0.75rem`, color rgba(255,255,255,0.85).
- Optional photo count on same line as tagline, separated by a middot.
- Verify white text on the scrimmed corner ≥ 4.5:1.

**Mobile:** image stays cover-fit, focal point centered, text reflows, padding 24px, wordmark uses the lower clamp bound.

---

## SECTION 2 — ALBUMS SHOWCASE (horizontal card rail)

**Purpose:** browsable entry points, styled like an editorial "Top Destinations" rail.

**Layout**
- Returns to centered container `max-w-[1440px]`, horizontal padding 48px desktop / 24px mobile, vertical padding 64px top.
- Section header row: title "Albums" (`font-weight: 600`, `1.5rem`, letter-spacing -0.02em) on the left; a muted one-line subtitle under it ("Browse by collection"). On the right, admin-only "+ New album" as an understated text+icon button (taupe on hover).
- Card rail: horizontal flex row, `gap: 16px`, horizontal scroll on overflow (`overflow-x-auto`, hidden scrollbar, scroll-snap-x). Each card:
  - Width 280px desktop / 220px mobile, aspect-ratio 4/3.
  - Album cover image cover-fit, `border-radius: 12px`, `box-shadow: var(--shadow-card)`.
  - Gradient scrim bottom third. Album name (white, 600, 1rem) + photo count (white/70, 0.75rem) overlaid bottom-left, padding 16px.
  - Hover: `box-shadow: var(--shadow-lifted)`, image `scale(1.04)` inside `overflow-hidden`, 300ms.
  - Admin: small understated rename/delete icons appear top-right on hover only.
- An "All photos" card is the first card (taupe-tinted, no image, just label) acting as the clear-filter.
- If zero albums exist: hide this entire section (no empty band).

---

## SECTION 3 — FILTER / SEARCH BAR (one cohesive component)

**Purpose:** controls that read as ONE designed bar, not raw browser inputs floating in a row. This is the most "default-looking" part now and must be fully restyled.

**Layout**
- Sticky below the header once scrolled to it (optional), inside the centered container.
- A single pill/bar container: `background: #F2F1EF` (muted), `border-radius: 12px`, `padding: 8px`, `box-shadow: var(--shadow-card)`, `display: flex`, `gap: 8px`, wraps on mobile.
- Inside, each control has NO individual border — they share the bar's surface, separated by thin `#E5E3DF` vertical dividers:
  - Search: leading magnifier icon + borderless input, `flex: 1`, placeholder "Search photographs…".
  - Sort: a styled shadcn `Select` (NOT the native `<select>`), taupe focus ring.
  - Tag: borderless input, width 120px.
  - Date range: **replace the native `mm/dd/yyyy` date inputs** with shadcn `Popover` + calendar, or at minimum a styled trigger button reading "Any date" that opens a date picker. The raw native date inputs are the ugliest current element — they must go.
  - Active-filter chips: when a filter is set, show a small removable taupe chip; "Clear all" text button on the right when any filter active.
- Focus state: the whole bar gets a subtle taupe ring when any child is focused.

---

## SECTION 4 — MASONRY GALLERY (the main event)

**Purpose:** immersive, abundant, Pinterest-style browse that keeps the user scrolling.

**Layout**
- Section heading: "All photographs" or the active album name (`font-weight: 600`, `1.5rem`), with the count beside it in muted text.
- Masonry via CSS multi-column (already implemented): `columns: 2` mobile, `3` lg, `4` xl, `5` 2xl, `gap: 16px`, items `mb-4 break-inside-avoid`.
- Each tile:
  - Real aspect ratio from `width/height` (already done). `border-radius: 12px`, `overflow: hidden`, `box-shadow: var(--shadow-card)`.
  - Hover: `scale(1.04)` 300ms + a LIGHT caption scrim (`from rgba(0,0,0,0.45)` bottom → transparent) showing name + month-year in white. Lighter than before.
  - Scroll-reveal: fade + 12px rise as it enters viewport (IntersectionObserver, rootMargin 150px, first viewport instant, reduced-motion = instant).
- Thumbnails only, lazy-loaded. Never load originals in the grid.
- Skeleton: varied-aspect pulse tiles matching masonry shape while loading.
- Empty state: centered icon + "No photographs yet" + (admin) a taupe "Upload your first photo" link.

---

## Global / cross-cutting
- **Mobile-first.** Every section must look composed on a phone, not just scaled-down desktop. Test at 390px width.
- **No browser-default-styled control anywhere.** Every input, select, date picker, button uses the design system. This is explicit.
- **Performance:** thumbnails in grid, one reasonably-sized image for hero, lazy-load, no layout shift.
- **Accessibility:** semantic landmarks (`<header> <main> <section>`), real `<h1>` for the page (visually it can be the hero wordmark or visually-hidden), alt text, focus-visible rings, AA contrast on every text-on-image, reduced-motion fallbacks.
- **Functionality is frozen.** Albums CRUD, search, sort, tag/date filters, lightbox, admin controls, upload, R2/Supabase flow — all must keep working. Presentation only.

## Build order (STRICT — one at a time, stop for review after each)
1. Section 1 hero (with the corrected image-selection logic). → review
2. Section 3 filter bar (kill the native inputs). → review
3. Section 2 albums rail. → review
4. Section 4 masonry polish. → review
Then final responsive + a11y pass. Commit after each. Do NOT build more than one section per step.