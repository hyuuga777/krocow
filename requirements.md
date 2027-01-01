# Stride — Product Requirements

## Scope

Convert the licensed MotionSites #42 Stride plant protein bar package into a standalone, Remix-ready static Vite Addon-managed Manus Webdev website while preserving original visual fidelity, Three.js 3D packaging motion, local assets, and typography.

## Core Functional Requirements

1. **Skippable Intro & Reduced Motion**:
   - Replace the original video and brand-stamp intro with a black loading screen showing a red percentage from 0% to 100% and a matching progress bar; wait for the 3D textures and fonts before completing.
   - After reaching 100%, enter the hero and keep all flavor switching, shop cards, 3-pack builder, and cart controls operational, including under `prefers-reduced-motion: reduce`.
2. **Hero 3D Curved Flavour Carousel**:
   - Showcase all 5 flavours (*Peanut Cocoa*, *Berry Oat*, *Salted Caramel*, *Mint Chip*, *Strawberry*) on the curved 3D arc using local Three.js 0.160.0 + `RoomEnvironment`.
   - Support pointer drag/flick, bar tap, keyboard Left/Right arrows, next button, and toggleable Autoplay.
   - Trigger the feathered radial colour reveal, staggered display headline swap, and counter transition on flavour change.
   - Disambiguate vertical touch scrolling from horizontal carousel dragging so mobile users can scroll down smoothly from `#flavors` without fighting the carousel.
3. **Continuous Travelling Bar & Pinned Story (`#inside` → `#shop`)**:
   - Travel the currently selected bar seamlessly from hero centre into the 4-step pinned `#inside` section (180° flips per step, clickable step icons, flavour-specific step 4 heading, procedural nutrition/ingredients/barcode back).
   - Run the 20-piece outward ingredient storm and land the travelling bar cleanly on its matching flavour card in `#shop` with zero double-ghosting.
   - Maintain smooth symmetry on reverse scroll (`#range` → `#shop` → `#inside` → `#flavors`) and after changing flavours.
4. **Grab a Bag (`#shop`)**:
   - Five flavour cards with `$2.99` unit pricing, desktop 3D tilt, poke bounce, and `+` button flying the bar into the cart badge and adding that exact flavour to the local demo cart.
5. **Build Your 3 Pack (`#range`)**:
   - Carry the active hero flavour (+ next two) into an untouched 3-pack; cancel auto-fill if the user interacts manually, and allow duplicate flavours with numeric count markers and individual slot removal.
   - Keep `Add to cart` disabled whenever fewer than 3 slots are filled (`Pick N more`); when full, fly the 3 bars to the basket, add the exact 3-flavour bundle (`$7.48`, saving `$1.49` vs `$8.97`), and reset slots cleanly.
6. **Local Demo Cart Drawer**:
   - Replace the original memory-only count / `#range` jump on the basket icon with a full slide-over cart drawer persisted in `localStorage`.
   - Support single-bag and 3-pack line items (including duplicate-flavour breakdowns), quantity increment/decrement, item removal, regular subtotal, 3-pack savings, final total, page-reload persistence, Clear Cart, and a clearly labeled local demo checkout confirmation with zero real payment, external submission, or personal data collection.
7. **Placeholder & Navigation Fixes**:
   - Replace the `% OFF` placeholder chip with an accurate offer label (`SAVE $1.49`) linked to `#range`, convert the basket icon into a drawer trigger button, and ensure every navigation link and CTA smoothly reaches its target.
8. **WebGL Fallback & Breakpoint Verification**:
   - When WebGL is unavailable, render a clean 2D sprite fallback for the hero arc and inside section so users can still browse, switch flavours, build 3-packs, and manage their cart.
   - Verify clean builds, TypeScript typecheck, ESLint, unit tests, and rendered layouts across `1440×900`, `820px` / `819px`, and `390×844` with zero horizontal overflow, zero broken images, and zero console/page errors.
