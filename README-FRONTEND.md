# Frontend Guide (`STORYPLANE`)

## File Map

- `index.html` — Document head, Open Graph meta tags, safe-area viewport, and Google Fonts (`Archivo`, `Bebas Neue`, `Silkscreen`, `Cormorant Garamond`, `JetBrains Mono`).
- `vite.config.ts` — Vite config with `base: './'` for portable static hosting and GitHub Pages.
- `src/main.tsx` — React root mount wrapped in `AppErrorBoundary`.
- `src/index.css` — Swiss Mono CSS tokens, cross-OS (iOS Safari + Android Chrome) normalized controls, and vertical top-to-bottom layout.
- `src/types.ts` — TypeScript types for per-slot photo crop/grade state, plane settings, stickers, and text layers.
- `src/templates/index.ts` — Dedicated pre-made templates folder (`PREMADE_TEMPLATES`, `GRADE_PRESETS`), including Minimal Pure/Split, Denim & Pink, 2026 Top Player, Scenery, Frames Only, and Ad Promo templates.
- `src/presets.ts` — Ordered built-in Asset Store (`Y2K`, `Lights`, `Spotify`, `Denim & Pink`, `2026`, `Minimal`, `Posters`), `getCanvasDimensions` (`9:16`, `4:5`, `1:1`), sample photos, cards, and grid layouts.
- `src/pfpTypes.ts` — Types for Circle + Semicircle PFP layers, silhouettes, and add-on items.
- `src/pfpAddonCatalog.ts` — Curated PFP add-ons (caps, cat ears, pixel shades, halo, tower, blush kitten) plus searchable 21,000+ Iconify illustrated packs (`fluent-emoji`, `noto`, `openmoji`, `twemoji`, `game-icons`).
- `src/pfpRenderer.ts` — 1080×1080 Circle + Semicircle PFP Canvas renderer supporting custom photo backgrounds, color tinting, layer flipping, and transparent Circle PNG export.
- `src/components/HomePage.tsx` — Minimal 3-mode selector (`Story // Post`, `PFP Maker`, `Advertisement Story // Post`).
- `src/components/PfpStudio.tsx` — Mobile-first PFP Maker workbench with drag-to-place add-ons, in-app color swatches, archive search, and keyboard stickers.
- `src/textGenerator.ts` — Combinatorial generator producing 5,700+ unique non-repeating Story copy combinations across 4 vibes.
- `src/canvasRenderer.ts` — HTML5 Canvas engine rendering each photo slot independently (`renderFullStory`), cached asset recoloring (`tintColor`), plus enlarged single-photo rendering (`renderSoloPhotoGradeCanvas`) for Solo Color Grade mode.
- `src/components/InAppColorPicker.tsx` — In-app swatch and HSL color mixer for assets and text without native OS pop-ups.
- `src/components/KeyboardStickerBox.tsx` — Mobile keyboard sticker / Gboard image paste & emoji-to-PNG sticker converter.
- `src/components/HelpModal.tsx` — Top-bar interactive gestures and workflow reference guide.
- `src/promptBuilder.ts` — Builds full-spec and compact Gemini / Nano Banana prompts from active Story state.
- `src/components/Header.tsx` — Top taskbar with `STORYPLANE` logo, `Help`, `Undo`, `Reset`, mobile `Share`, and `Save`.
- `src/components/TopStepNav.tsx` — Primary nav bar below the taskbar (`Template`, `Photos`, `Style`, `Save`, `Layers`).
- `src/components/TemplateThumb.tsx` — Renders scaled `194x346` previews for every pre-made template.
- `src/components/StoryCanvas.tsx` — Interactive `9:16` preview supporting overlay-priority touch halo dragging, double-tap photo crop cycling (`Auto` -> `1:1` -> `4:5` -> `3:4` -> `16:9`), 450ms tap-and-hold layer lock / Solo Color Grade actions, and the bottom-left selection badge (`PHOTO SLOT 01`..`04`).
- `src/components/SoloGradeOverlay.tsx` — Single-screen iOS-mechanism full-viewport photo grade editor (`Adjust` parameter dials, `Presets`, press-and-hold Original compare, zero scrolling).
- `src/components/ControlPanel.tsx` — Below-canvas editor containing `Grade | Assets | Text` sub-tabs and step panels.
- `src/App.tsx` — Top-level state orchestration, atomic `Undo`, per-photo grading/crop handlers, and `1080x1920` PNG/JPG export.
- `src/assetManifest.ts` — Resolves CDN image URLs and dynamically fetches `manifest.json` from [storyplane-assets](https://github.com/Ridamsanghvi/storyplane-assets) over jsDelivr.

## How to Tweak

- **Change UI Colors**: Edit `:root` CSS variables (`--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-ink`) in `src/index.css`.
- **Add or Edit Pre-Made Templates**: Edit `PREMADE_TEMPLATES` in `src/templates/index.ts`.
- **Add or Edit Per-Photo Color Grade Presets**: Edit `GRADE_PRESETS` in `src/templates/index.ts`.
- **Add or Edit Assets**: Upload images and update `manifest.json` in `Ridamsanghvi/storyplane-assets` (auto-loaded at runtime via jsDelivr without rebuilding this app).
- **Edit Live Text Phrases**: Modify `VIBE_AXES` in `src/textGenerator.ts`.
