# AGENTS.md

The base template defines the base vibe of this project. Treat it as the default design baseline: changing brand, content, industry, language, assets, or adding features is not a redesign. New content inherits the existing typography, layout, whitespace, foil-wrapper materials, and motion rhythm. Change a style dimension only when explicitly requested; preserve untouched details and subsequent user decisions, and never revert to the demo brand.

## Visual & Motion System

Active flavour colour (`--flav`, radial reveal in `src/animations/heroArc.ts`) drives the hero and story canvas, framed by cream `#f0e8e0`, charcoal `#191a1e`, and ink `#1c1a1f` (`src/styles/main.css`). Self-hosted WOFF2 fonts (`src/styles/fonts.css`, `public/fonts/`) pair `Archivo Black` headlines with `Inter` UI and `DM Mono` specs.

Keep the continuous `#flavors → #inside → #shop → #range` choreography: curved 3D arc selection (`heroArc.ts`) sends one travelling bar (`engine.trav`, `src/animations/webglBars.ts`) through four pinned 500vh 180° flips (`src/animations/insideStory.ts`) showing its procedural back, triggers a 20-piece storm, lands on `.card.live` (`src/ui/shopCards.ts`, hiding `.gl .card.live .pk` against double-ghosting), and preloads `#range` (`src/ui/packBuilder.ts`). Keep `#gl` at `z-index: 2` with no stacking context on `.hero`.

## Remix Entry Points

- `src/config/products.ts`: `BRAND`, `PRICING` (`singleBagCents`, `threePackCents`, `threePackSize`, derived savings), `SPRITE_SHEET`, `INTRO_MEDIA_URL`, `FLAVORS`, `DEFAULT_FLAVOR_INDEX`, `INSIDE_STEPS`.
- `src/config/motion.ts`: `TIMING`, `STEP_ANGLES`, `STEP_SPAN`, `STORM_AT`, `HERO_SLOTS`, `HERO_BITS`, `PACK_SLOT_POS`, `MOBILE_MEDIA_QUERY` (`819px`).
- `index.html`: sync `<title>`, OG tags, logo, headings, `SAVE $1.49`, and `Build 3-pack` with `BRAND` and `PRICING`.
- **Textures & coordinates**: replace `public/media/stride-sprite.png` (`2688×1520`) and `stride-intro.mp4`; update `SPRITE_SHEET` (`width`, `height`, `barPad`, `bitBoxes`) with each `barBox` and `bitIndex`. Keep uniform bar ratios (`BAR_ASPECT_HEIGHT` uses `FLAVORS[0].barBox`); procedural backs render `BRAND`, nutrition, ingredients, and `barcode`.
- **SKUs & pricing**: `FLAVORS[].id` drives `DemoCartStore` (`src/store/cart.ts`), duplicate 3-pack merging (`canonicalThreePackIds`, `getThreePackBreakdown`), and savings; sync `index.html` and `tests/`.

## Safeguards, Localization & Demo Limits

Keep vertical-vs-horizontal touch disambiguation (`heroArc.ts`, `touch-action: pan-y`), `.no-gl` 2D fallback (`webglBars.ts`), and `prefers-reduced-motion` instant paths (`intro.ts`, `textSwap.ts`, `flyToCart.ts`, `smoothScroll.ts`). For localization, update `html[lang]`, `index.html`, `products.ts`, `src/ui/*`, fonts, and check `fitTitle()`. Keep `DemoCartStore` (`BRAND.storageKey`) local demo-only—no real payments, external orders, or PII unless requested.

## Craft Chocolate Example

- **Replace**: brand/logo/meta (`index.html`, `BRAND`), `FLAVORS` (70% Dark, Hazelnut Praline, Sea Salt, Matcha, Raspberry Cacao with new hex colours, nutrition, barcodes), `stride-sprite.png` bar/cacao/nut/salt crops + `barBox`/`bitBoxes`, `stride-intro.mp4`, bean-to-bar `INSIDE_STEPS`, `PRICING`, `BRAND.storageKey`.
- **Keep**: four-section flow, travelling-bar flip/storm/landing cadence, `HERO_SLOTS`, three-font hierarchy, cream/charcoal framing, `.no-gl`/reduced-motion fallbacks, local demo cart.

## Verification

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` (confirm `dist/` excludes `AGENTS.md`). Test `1440×900`, `820px`/`819px`, and `390×844` touch: intro skip, arc controls, flip/storm/landing, reverse scroll, vertical touch scroll over `#arc`, `<3` pack disable, duplicates, cart reload/demo checkout, no-WebGL, reduced-motion, zero overflow/errors.
