# Lumina — Motion-First Design Studio

A static, dependency-light marketing site for **Lumina**, a motion-first design studio, plus
**Aurelia Cove** — a fictional resort you can walk through in first person in the browser.

## Highlights

- **Kinetic typography** — variable-font reveals, scroll-linked type animations and a masked footer wordmark
- **Scroll choreography** — parallax, reveal sections, count-up stats and a page-load curtain wipe
- **Canvas motion graphics** — particle system, animated console ambience and a chaptered canvas reel with transport controls
- **Interactive extras** — command palette, cursor-reactive effects, tilt cards and a single-open capability accordion
- **Aurelia Cove 3D walkthrough** — a Three.js / WebGL2 concept hotel with first-person controls (PointerLockControls, WASD, collision, stairs, lift, auto-opening doors), a GSAP cinematic intro and guided tour, hotspot drawers, quick navigation, a minimap, quality presets, touch controls and a lite fallback
- **Accessible by default** — full `prefers-reduced-motion` support, keyboard navigation, ARIA states and skip links
- **Responsive** — fluid layouts from 320px phones up to wide desktops

## Project structure

```
index.html              Single-page studio site, with the hotel entry section at the bottom
hotel.html              Standalone Aurelia Cove walkthrough (canvas, HUD, overlays, fallback)
css/                    Layered studio styles + hotel.css / hotel-entry.css (scoped to the walkthrough)
js/                     Studio behaviour modules + hotel.js (built bundle: Three.js + GSAP inlined)
src/hotel/              Walkthrough source: data, layout, collision, controls, UI, booking, procedural world
scripts/                build.mjs (esbuild bundle) and lint.mjs (static checks)
tests/                  static.test.mjs (node:test data + static checks)
assets/hotel/           Generated concept photography used by the hotel UI and entry section
```

## Run locally

The built walkthrough bundle is committed, so no build step is required just to view the site.
Serve the folder with any static file server:

```bash
python3 -m http.server 8080
# studio:  http://localhost:8080
# hotel:   http://localhost:8080/hotel.html
# lite:    http://localhost:8080/hotel.html?lite=1
```

To work on the walkthrough source:

```bash
npm install
npm run build     # bundles src/hotel/app.js -> js/hotel.js (three@0.180 + gsap@3.13)
npm run lint      # static checks: DOM hooks, asset refs, phase styles, bundle freshness
npm test          # node:test suite for data, collision gaps, content builders and pages
```

## Aurelia Cove walkthrough

Aurelia Cove is a **fictional concept resort** (Palawan, Philippines) created by Lumina as a WebGL
demonstration — it is not a real hotel, and rooms, rates and opening hours are illustrative.

- **Controls** — desktop: click to capture the mouse, `WASD` to walk, `Shift` to move faster, `E` to
  interact, `N` for quick navigation, `Esc` to pause; arrow keys also turn the view. Touch: left
  joystick, drag to look, tap markers or the interact button.
- **Getting around** — the ground floor holds the lobby, reading room, Cove Pool, Salt & Palm,
  Halia Spa, fitness pavilion and the lift; take the lift or the staircase to ten modelled rooms on
  the first floor. Doors open as you approach.
- **Tours & navigation** — cinematic intro from the entry screen, a seven-chapter guided tour
  (`hotel.html#tour`), quick navigation to every destination, and hotspot drawers with details.
- **Reservations are honest** — the "Request a stay" modal runs in **concept mode** by default: it
  validates dates and guests, shows an illustrative estimate and summarises the request, but sends
  nothing. To connect a real booking engine, set `BOOKING_ENDPOINT` in `src/hotel/config.js` (the
  form POSTs JSON) and optionally `BOOKING_EMAIL` for a mailto hand-off; rebuild afterwards.
- **Fallback** — devices without WebGL2, or with Save-Data / very low memory, get a story version
  built from the concept photography and copy. `?lite=1` forces it; `?lite=1` also makes the page
  work without the 3D bundle.
- **Deep links** — `#explore` skips the entry screen, `#tour` starts the guided tour,
  `#reserve` opens the concept request modal.
- **Quality & slow devices** — Auto matches the device; Low is a fast path with a 0.6× render scale,
  30 fps cap, fill lighting instead of local point lights, no contact-shadow decals, standard glass/
  water materials and no far backdrop palms (it also starts without MSAA when selected on load).
  Medium and High restore point lights, contact decals, clearcoat materials and shadows/detail.
- **Assets & GLB pipeline** — all geometry and textures are generated procedurally in code (no
  external model downloads); only the concept photography in `assets/hotel/` is loaded. The
  walkthrough also bundles `GLTFLoader`: list optional glTF 2.0 / `.glb` props in `CUSTOM_GLBS`
  (`src/hotel/config.js`) or call `window.__aurelia.loadGLB(url, { position, rotationY, scale })`.
  Models are visual only — add colliders in `src/hotel/layout.js` to block movement.

## Notes

- Fonts (Space Grotesk, Manrope, Instrument Serif, JetBrains Mono) are loaded from Google Fonts with
  system fallbacks. The walkthrough uses Instrument Serif + Manrope.
- All other assets are local; offline the pages degrade gracefully. The studio scripts remain
  dependency-free classic scripts; only the walkthrough has a small local esbuild step.
