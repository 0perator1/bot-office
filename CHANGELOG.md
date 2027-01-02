# Changelog

All notable changes to this project are documented in this file.

## 1.9.0 — 2027-01-02

- **Bot detail card with camera focus:** clicking any bot in the 3D office, its name pill, or a row in the daily timeline opens an accessible detail card (`role="dialog"`) showing the bot's name, role, current status with colored dot, time since the last change, today's timeline bar, and the bot's recent activity. The orthographic camera smoothly glides and zooms toward the bot's current spot (disabled under `prefers-reduced-motion`). Closes with `Escape`, the close button, or clicking outside on the floor.
- **Per-bot daily timeline:** added a compact 24-hour status bar per bot (browser timezone, automatic reset at local midnight) both inside the detail card and as a collapsible **Daily timeline** panel next to **Recent activity** (shortcut `H`). Live mode hydrates from a compact 24h status history stored in the `OfficeState` Durable Object; demo mode simulates a plausible day.
- **Keyboard shortcuts & smoke checks:** added `H` for the daily timeline and `Escape` to close the detail card, updated the `?` help overlay, and expanded `smoke:demo` across Chromium and WebKit (desktop + mobile, with and without reduced motion).
- **Dependency updates:** updated `vite` (`8.4.6`), `three` and `@types/three` (`0.188.0`), `globals` (`17.15.1`), `typescript-eslint` (`8.77.0`), and `@cloudflare/workers-types` (`5.20261223.1`). `typescript` stays on `6.0.3`.

## 1.8.0 — 2026-12-19

- **Keyboard shortcuts:** single-key controls for day/night lighting (`T`), language EN/DE (`L`), simulation (`S`), recent activity (`A`), demo controls (`D` in demo mode), and an accessible shortcut help overlay (`?`, closed with `Escape`). Shortcuts are ignored while typing in inputs or when modifier keys are held.
- **OpenGraph & Twitter Card social preview:** added `og:*` and `twitter:*` metadata plus a `1200×630` `og-preview.png` rendered from the daylight 3D demo so shared links on GitHub and X render a rich preview card.
- **Dependency updates:** updated `vite` (`8.4.4`), `wrangler` (`4.176.0`), `playwright` (`1.66.1`), `prettier` (`3.10.3`), `typescript-eslint` (`8.76.0`), and `@cloudflare/workers-types` (`5.20261217.1`). `typescript` stays on `6.0.3`.

## 1.7.3 — 2026-12-14

- Fix: status icons no longer depend on fonts. On Windows (Chrome/Edge) the emoji circles in "Recent activity" (working, waiting, pause, error) showed as empty boxes because the font lacked the glyphs. The activity feed now uses coloured CSS dots (`.status-dot.status-<state>`); the working dot pulses gently, and the pulse is off with `prefers-reduced-motion`.
- The status icons in the bot name pills (lightning, ellipsis, exclamation, coffee cup, check mark) are now inline SVG instead of font glyphs.
- Accessibility: icons are `aria-hidden`; each activity entry carries the status as visually hidden text for screen readers.
- Smoke check: `npm run smoke:demo` now verifies in Chromium and WebKit that the activity feed and pill icons contain no emoji or symbol glyphs and that every activity entry has exactly one status dot.
- Tests: status dot class tests replace the emoji icon tests.

## 1.7.2 — 2026-12-14

- Fix: speech bubbles and name labels were stuck off-screen in Chromium (and Edge) when the system requests reduced motion (`prefers-reduced-motion: reduce`, e.g. Windows "Animation effects" off). The reduced-motion rule enabled a transition on every property, and because the labels are repositioned every animation frame, Chromium kept that transition at its start value. Labels no longer transition.
- Smoke check: `npm run smoke:demo` now also checks in Chromium and WebKit, on desktop and mobile, with and without reduced motion, that a speech bubble and the name labels are visible inside the scene shortly after loading.
- Dependencies: TypeScript 5.9.3 → 6.0.3, ESLint 10.16.0 → 10.17.0.

## 1.7.1 — 2026-12-14

- Dependencies: Vite 6.4.5 → 8.4.2, Playwright 1.65.2 → 1.66.0, `@types/node` 26.6.11 → 26.6.12.
- Build: Vite 8 uses Rolldown, which no longer applies `rollupOptions.output.manualChunks`. The Three.js chunk split (`three-core`, `three`) now uses `build.rolldownOptions.output.codeSplitting` groups, so the chunk size warning stays gone. No other changes were needed; the Node 22 used in CI satisfies Vite 8 (`^20.19.0 || >=22.12.0`).
- Dependabot: TypeScript 7 is ignored for now (`>=7`), because typescript-eslint does not support it yet.

## 1.7.0 — 2026-12-14

- New: translated 3D scene labels. Room names on the floor, the wall sign (`OFFICE` / `BÜRO`) and the dashboard screen texts (quota, status, number format) follow the language toggle live. The canvas textures are repainted in place and disposed with the scene, so switching languages does not leak textures.
- New: "Recent activity" list in the side column with the last 8 status changes (time, bot, status icon, text). It is fed from `applyBotStatus` (live and demo), filters repeated entries without a real change, is announced politely (`aria-live="polite"`) and collapsed below the scene on phones. The logic lives in `src/frontend/office/activity.ts` with unit tests.
- New: shareable links. `?lang=en|de` and `?theme=day|night` override `localStorage` and the time of day on load; toggling updates the URL with `history.replaceState` and keeps other parameters such as `simulate=1`. Invalid values are ignored (`src/frontend/urlState.ts`, with tests).
- Smoke check: `npm run smoke:demo` now also verifies the translated 3D labels, that the activity list fills up, and that `?lang=de&theme=night` opens directly in German night mode.
- Docs: README notes on the activity list and shareable links; refreshed screenshots (activity list visible) and demo GIF.
- Tests: 65 unit tests in total.

## 1.6.0 — 2026-12-13

- New: English/German UI toggle (`EN`/`DE` button next to the day/night button, also in the static demo). English is the default; the choice is stored in `localStorage` (`bot-office-lang`) and sets `<html lang>`. A small i18n module (`src/frontend/i18n.ts`) covers the header, status counters, usage box, demo panel and its messages, login screen, tooltips (including localized department names), fallback speech bubbles and the simulated demo texts. Bot names and API ids are unchanged.
- Smoke check: `npm run smoke:demo` now also verifies the language toggle (EN default, switch to DE, texts and bubbles change, back to EN) on desktop and mobile.
- Docs: new `docs/demo.gif` (recorded with `scripts/demo-gif.mjs`) and refreshed README screenshots on the English UI; README text now consistently in English.
- Tests: i18n, tooltip and label tests (51 tests in total).

## 1.5.1 — 2026-12-11

- Fix: every active bot (`working`, `waiting`, `error`, `pause`) now shows its speech bubble. Previously only two bubbles were shown, so a working bot lost its bubble as soon as two other bots were active.
- The hover tooltip now also shows the status and status text of an active bot (`Name · Abteilung · Status: Text`); idle bots without text are unchanged.
- The bubble and tooltip logic lives in `src/frontend/office/bubble.ts` with unit tests, and `npm run smoke:demo` checks that all bubbles of more than two active bots are visible. README screenshots refreshed.

## 1.5.0 — 2026-12-11

- New: interactive demo panel ("Demo-Steuerung") in the static demo. Pick a bot, set its status (`working`, `waiting`, `error`, `pause`, `idle`) and a short text (validated with the same `parseStatusUpdate` rules and the 120-character cap as the API), pause or restart the auto-demo, or reset everything. Collapsed on phones so it never covers the scene; labelled controls, live status message and keyboard focus styles.
- Smoke check: `npm run smoke:demo` now also exercises the demo panel (status change, text input, auto-demo toggle, reset, keyboard focus, no overlap with the scene) on desktop and mobile.
- Docs: new README screenshots (desktop day with panel, desktop night, mobile) in `docs/screenshots/` (generated with `scripts/readme-shots.mjs`), and a "Using with Grok Bot" section with a generic `curl` example.
- Tests: unit tests for the demo overrides (40 tests in total).
- Fix: long unbroken status text no longer overflows speech bubbles.

## 1.4.0 — 2026-12-10

- New: day/night toggle in the office view (also in the static demo). The choice is stored in the browser; without a saved choice the local time decides. Covered by unit tests.
- Scene: the previously unused furniture is now part of the office — a server rack with blinking LEDs in the HQ, a whiteboard and a wooden cabinet in the meeting room. Two unused helpers that did not fit (fridge, long conference table) were removed, so the lint-disable comments are gone.
- Smoke check: `npm run smoke:demo` now checks desktop and mobile (390×844) viewports, toggles night mode and can write screenshots (`node scripts/smoke-demo.mjs <url> <dir>`).
- Dependencies: vitest 5, wrangler 4.173 and `@cloudflare/workers-types` 5 (the peer-dependency conflict from 1.3.0 is gone).

## 1.3.0 — 2026-12-08

- Tooling: ESLint (flat config, typescript-eslint) and Prettier with `npm run lint` and `npm run format:check`; the code base is formatted and lint-clean. CI runs both.
- Bundle: Three.js is split into separate chunks, so the Vite "chunks larger than 500 kB" warning is gone. The demo still builds and renders; `npm run smoke:demo` is a headless Chromium check for it.
- Tests: Worker route and Durable Object tests (login, session, token auth, status and usage validation, stale `working` expiry, quiet warning). 31 tests in total.
- Dependencies: three 0.187, @types/three 0.187, @types/node 26, concurrently 10, playwright 1.65. `@cloudflare/workers-types` 5 is not adopted yet because it conflicts with the current wrangler peer range.
- Docs: Quick start, architecture diagram (Mermaid), `CONTRIBUTING.md`, `SECURITY.md`.

## 1.2.0 — 2026-12-07

- Unit tests with Vitest for status parsing and roster aliases. CI now runs `npm test` after the typecheck and before both production builds.
- Shared `parseStatusUpdate` helper used by the Worker and the Durable Object: validates `agent`/`state`, caps status text at 120 characters, and stores `done` as `idle`.
- Accessibility: ARIA live regions and alerts, a labelled office canvas, `:focus-visible` outlines, iOS safe-area insets, and `prefers-reduced-motion` in CSS and the 3D scene.