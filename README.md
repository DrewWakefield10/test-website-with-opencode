# Lumina — Motion-First Design Studio

A static, dependency-light marketing site for **Lumina**, a motion-first design studio.
Built with plain HTML, CSS and JavaScript — no build step, no framework.

## Highlights

- **Kinetic typography** — variable-font reveals, scroll-linked type animations and a masked footer wordmark
- **Scroll choreography** — parallax, reveal sections, count-up stats and a page-load curtain wipe
- **Canvas motion graphics** — particle system, animated console ambience and a chaptered canvas reel with transport controls
- **Interactive extras** — command palette, cursor-reactive effects, tilt cards and a single-open capability accordion
- **Accessible by default** — full `prefers-reduced-motion` support, keyboard navigation, ARIA states and skip links
- **Responsive** — fluid layouts from 320px phones up to wide desktops

## Project structure

```
index.html          Single-page site (markup, meta, JSON-LD)
css/                Layered stylesheets (base, hero, landing, motion, premium, polish)
js/                 Behaviour modules (main, effects, experience, typography, polish, premium UI)
assets/             Social/OG images, icons, photography and generated gem assets
images/             Reference screenshots
TASKS.md            Task log
DECISIONS.md        Design/engineering decisions
progress.txt        Workflow progress log
```

## Run locally

No build step is required. Serve the folder with any static file server:

```bash
python3 -m http.server 8080
# then open http://localhost:8080
```

## Notes

- Fonts (Space Grotesk, Manrope, Instrument Serif, JetBrains Mono) are loaded from Google Fonts with system fallbacks.
- All other assets are local; offline the page degrades gracefully.
