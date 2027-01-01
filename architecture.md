# Stride — Architecture & Design

## Overview

Stride is a static Vite + TypeScript storefront for a five-flavour plant protein bar brand (*Peanut Cocoa*, *Berry Oat*, *Salted Caramel*, *Mint Chip*, *Strawberry*). This project faithfully converts the licensed MotionSites #42 Stride package into an editable, Remix-ready Addon-managed Manus Webdev website while preserving the local Three.js 0.160.0 + `RoomEnvironment` 3D bar engine, sprite sheet, intro clip, and original layout rhythm.

## Project Structure

- `index.html` — Semantic document shell with SEO/OpenGraph metadata, intro overlay, top navigation, four main sections (`#flavors`, `#inside`, `#shop`, `#range`), pinned `#inFront` layer, and accessible local demo cart drawer.
- `public/fonts/` — Self-hosted WOFF2 fonts extracted from the licensed package (`Archivo Black`, `Inter` variable, `DM Mono` 400/500).
- `public/media/` — Original sprite sheet (`stride-sprite.png`, 2688×1520 RGBA); the intro clip remains in assets but is no longer played.
- `public/manus-routes.json` — Route manifest declaring `/`.
- `src/vendor/three/` — Original local `three.module.min.js` (0.160.0) and `RoomEnvironment.js`, aliased in `vite.config.ts`.
- `src/config/products.ts` — Centralized editable brand copy, flavour catalog, single-bag and 3-pack pricing (`$2.99` single / `$7.48` 3-pack / `$1.49` savings), nutrition facts, ingredients, sprite crop boxes, and story steps.
- `src/config/motion.ts` — Centralized animation timing, easing curves (`easeGlide`, `easeLand`, `easeInOut`, `easeSine`), hero arc slots, floating bit placements, and scroll step angles.
- `src/animations/` — Modular animation controllers:
  - `textSwap.ts` — Letter-staggered display headline swap, crossfade swap, and dynamic `Archivo Black` title fitting.
  - `webglBars.ts` — Three.js wrapper geometry (`bagSurface`), `RoomEnvironment` reflections, procedural nutrition-back canvas textures, 11-bar hero pool + single travelling bar, contact shadows, and 2D DOM sprite fallback when WebGL is unavailable.
  - `heroArc.ts` — 3D curved carousel state, pointer drag/flick with vertical-scroll axis disambiguation, keyboard/play/autoplay controls, radial feathered flavour reveal, and floating ingredient bits.
  - `insideStory.ts` — Pinned 500vh four-step 180° bar flip, interactive step icons, dark transition, and 20-piece outward ingredient storm.
  - `flyToCart.ts` — Parabolic sprite fly-to-basket animation.
  - `smoothScroll.ts` — Desktop fine-pointer wheel smoothing that yields cleanly to native scroll, touch, keyboard, anchors, and open overlays.
  - `intro.ts` — Black loading screen with red percentage and progress bar; completion waits for 3D textures and fonts before entering the hero.
- `src/store/cart.ts` — `localStorage`-persisted local demo cart store supporting single bags, custom 3-packs with duplicate flavours, line quantity controls, bundle savings calculation, clear cart, and local demo checkout confirmation (no real payments, network calls, or personal data).
- `src/ui/` — Interactive UI modules (`navigation.ts`, `shopCards.ts`, `packBuilder.ts`, `cartDrawer.ts`).
- `tests/` — Vitest unit tests covering cart math, persistence, 3-pack validation, and motion/arc math.

## Visual Design System

- **Design Movement**: Bold tactile DTC snack editorial combined with continuous scroll-choreographed 3D packaging motion.
- **Core Principles**: One continuous hero-to-shop 3D bar object; active-flavour colour immersion; tactile packaging micro-interactions; zero clutter or generic e-commerce chrome.
- **Color Philosophy**: Neutral parchment cream (`#f0e8e0`) and deep charcoal (`#191a1e`) anchor the shop and pack builder so each active flavour tone (`#b79474`, `#ab9ac4`, `#d1ad6c`, `#94bdb4`, `#d396a7`) commands the hero and story canvas.
- **Layout Paradigm**: Full-bleed 1440×900 unit-scaled hero arc, 500vh sticky pinned story frame, five-column editorial shop cards (horizontal snap carousel on mobile), and asymmetric dark 3-pack composer with radial flavour glow.
- **Signature Elements**: Puffed foil 3D wrapper with crimped seals and live nutrition back; concentric translucent rings + feathered radial colour reveal; oversized outlined step numerals.
- **Interaction Philosophy**: Direct manipulation (drag/flick the 3D arc, poke cards, build a 3-pack, fly bars into the basket, edit everything inside an on-brand slide-over local demo cart).
- **Animation**: Frame-measured curves (`easeGlide`, `easeLand`, `easeSine`, `easeInOut`), zero double-ghosting during card landing, full reverse-scroll symmetry, and complete `prefers-reduced-motion` support.
- **Typography System**: `Archivo Black` for uppercase display headlines and outlined counters; `Inter` (variable) for navigation, controls, and drawer UI; `DM Mono` (400/500) for technical specs, prices, badges, and ingredient captions.
- **Brand Essence**: Cold-pressed plant protein bars made from whole oats, nuts, and fruit—bold, athletic, unapologetically tactile.
- **Brand Voice**: Short, punchy, ingredient-first microcopy (e.g., *"Pressed, not baked."*, *"Pick your favourite (or try them all)."*).
- **Wordmark & Logo**: Circular mountain-peak silhouette badge paired with wide-tracked bold `STRIDE` wordmark.
- **Signature Brand Color**: Berry Oat lilac `#ab9ac4` (initial active flavour) paired with warm cream `#f0e8e0` and ink `#1c1a1f`.
# Kroco Kar — Arquitetura & Design

## Atualização de Marca e Idioma (pt-BR)

- **Logo**: Substituída a marca original pela logo `Kroco Kar` (`public/media/logo.png` no cabeçalho `.brand` e na tela de introdução `#intro .logo-stamp`, além de `assets/images/logo.png` em `app.config.ts`).
- **Idioma e Moeda**: Todo o conteúdo de interface, metadados (`html[lang="pt-BR"]`), sabores, tabela nutricional procedural 3D, etapas `#inside`, cards `#shop`, construtor `#range` e gaveta do carrinho (`src/ui/cartDrawer.ts`) localizado para português do Brasil com valores em reais (`R$`).
- **Cenas 3D mantidas**: Carrossel curvo em 3D (`src/animations/heroArc.ts`), barra viajante com giros de 180° (`src/animations/webglBars.ts`, `src/animations/insideStory.ts`), tempestade de ingredientes e pouso na loja (`src/ui/shopCards.ts`).
- `index.html` — Semantic document shell with SEO/OpenGraph metadata, black/red 0–100% loading overlay, top navigation, four main sections (`#flavors`, `#inside`, `#shop`, `#range`), pinned `#inFront` layer, and accessible local demo cart drawer.
- `index.html` — Semantic document shell with SEO/OpenGraph metadata, black-and-red 0–100% loading overlay, top navigation, four main sections (`#flavors`, `#inside`, `#shop`, `#range`), pinned `#inFront` layer, and accessible local demo cart drawer.
