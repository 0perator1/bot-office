# Bot Office

[![CI](https://github.com/0perator1/bot-office/actions/workflows/ci.yml/badge.svg)](https://github.com/0perator1/bot-office/actions/workflows/ci.yml)
[![Pages](https://img.shields.io/github/deployments/0perator1/bot-office/github-pages?label=demo)](https://0perator1.github.io/bot-office/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/0perator1/bot-office)](https://github.com/0perator1/bot-office/releases)

<p align="center">
  <img src="docs/screenshots/desktop-day.webp" alt="Bot Office demo on desktop in daylight with the demo control panel" width="860">
</p>

### ▶ [Live demo: https://0perator1.github.io/bot-office/](https://0perator1.github.io/bot-office/)

The demo is a static build with simulated bot activity only (no backend, no login, no real data). Use the **demo controls** panel next to the scene to pick a bot, set its status and a short text, and pause or restart the auto-demo. The buttons in the scene switch between day and night and between English (default) and German (`EN`/`DE`); the choice is remembered in the browser.

Click any bot in the 3D office, its name pill, or a row in the **Daily timeline** to open a **detail card** with its role, current status, time since the last change, today's timeline bar, and recent activity while the camera gently focuses on the bot (respects `prefers-reduced-motion`).

The **Recent activity** list and collapsible **Daily timeline** next to the scene show live status changes and each bot's day at a glance (browser timezone, reset at local midnight).

**Shareable links:** `?lang=en|de` and `?theme=day|night` override the saved choice (and the time of day) on load, e.g. [`/bot-office/?lang=de&theme=night`](https://0perator1.github.io/bot-office/?lang=de&theme=night). The address bar follows the toggles; other parameters such as `simulate=1` are kept, and invalid values are ignored.

**Keyboard shortcuts:** press `T` (day/night), `L` (EN/DE), `S` (simulation), `A` (recent activity), `H` (daily timeline), `D` (demo controls in demo mode), or `?` to open the shortcut help overlay (`Esc` closes dialogs and the detail card).

| Night mode | Mobile (390×844) |
| --- | --- |
| <img src="docs/screenshots/desktop-night.webp" alt="Bot Office at night on desktop" width="560"> | <img src="docs/screenshots/mobile-day.webp" alt="Bot Office on a phone" width="200"> |

![Bot Office demo animation](docs/demo.gif)

A live 3D office that visualizes what Grok Bot agents are doing right now. Each bot has a desk in an isometric scene; status updates move them between working, waiting, idle, and break areas.

## Built with Grok

Bot Office is a live 3D dashboard for a team of ten specialized Grok Bot agents that run a home lab: a main assistant and router, plus bots for image work, research, smart home, network, 3D printing, mail, software updates, documents, and software development. Each agent reports its status (`working` / `waiting` / `done`) to a Cloudflare Worker with a Durable Object; the office then shows who is busy and what is waiting for a human. The project was built with Grok Bot.

**Your own deployment:** After `npm run deploy`, the live (password-protected) app is served on your `workers.dev` subdomain. A real deployment shows live bot status; the public demo above only simulates it.

## Stack

- Frontend: Vite + TypeScript + Three.js
- Backend: Cloudflare Worker + Durable Object (SQLite-backed `OfficeState`)
- Deployed with Wrangler as a Worker plus static assets

## Quick start

```bash
git clone https://github.com/0perator1/bot-office.git
cd bot-office
npm ci
npm run dev:client      # Vite dev server on http://127.0.0.1:5173 (UI only)
npm run build:demo && npm run preview:demo   # static demo on http://127.0.0.1:4173/bot-office/
```

## Architecture

```mermaid
flowchart LR
  Bot["Bot / script<br/>scripts/status.sh"] -- "POST /api/status<br/>Bearer STATUS_TOKEN" --> Worker
  Browser["Browser<br/>Vite + Three.js"] -- "POST /api/login, GET /api/state<br/>session cookie" --> Worker
  subgraph Cloudflare
    Worker["Worker<br/>src/worker/index.ts"] --> DO[("Durable Object<br/>OfficeState")]
    Cron["Cron every 5 min"] --> Worker
    Worker -- "static assets" --> Browser
  end
  Shared["src/shared<br/>roster + status parsing"] -.-> Worker
  Shared -.-> Browser
```

- **Frontend** (`src/frontend`): isometric Three.js scene; polls `/api/state` (or simulates activity in demo mode).
- **Worker** (`src/worker/index.ts`): login, token-protected `POST /api/status` and `/api/usage`, session-protected `GET /api/state`.
- **Durable Object** (`src/worker/office-state.ts`): stores one status per bot, expires stale `working` states, reports a quiet-feed warning.
- **Shared** (`src/shared`): the team roster and `parseStatusUpdate`, used by both sides.

## Status updates

Bots report what they are doing with a `POST` to `/api/status`, authenticated by a shared secret (`STATUS_TOKEN`) sent as a Bearer token. The helper script `scripts/status.sh` (PowerShell: `scripts/status.ps1`) reads the token from the `STATUS_TOKEN` environment variable or from a gitignored `.status-token` file in the project root.

```bash
export STATUS_TOKEN="your-status-token"
export BOT_OFFICE_URL="http://127.0.0.1:8787"   # or your deployed URL
./scripts/status.sh Zora working "Plant Aufgabe"
```

Body: `{ "agent": "Zora", "state": "working", "text": "Plant Aufgabe" }`

States: `working` | `waiting` | `error` | `done` | `idle` | `pause`. A `working` status goes stale after 10 minutes and becomes `idle`. A cron trigger every 5 minutes runs that cleanup. `pause` sends the bot to the kitchen, lounge, or meeting area; every other state stays at the bot's own desk.

There is also `POST /api/usage` (same Bearer token) for a weekly usage readout on the dashboard.

The site itself is gated by `SITE_PASSWORD` (`POST /api/login` sets an HTTP-only cookie). See [docs/ADD_BOT.md](docs/ADD_BOT.md) to add a bot, and [BOT_STATUS_RULE.md](BOT_STATUS_RULE.md) for the team status conventions.

## Using with Grok Bot

A Grok Bot (or any script) reports its status with one HTTP request. Give each bot the Worker URL and the status token as environment/secret values, never in prompts or files that are committed.

```bash
curl -sS -X POST "$BOT_OFFICE_URL/api/status" \
  -H "Authorization: Bearer $STATUS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"agent": "Research", "state": "working", "text": "Vergleicht Preise"}'
```

A routine or task prompt can wrap its work like this:

1. At the start: `state: "working"` with a short text (max. 120 characters, longer text is cut).
2. If it needs a human decision: `state: "waiting"`.
3. At the end: `state: "done"` (stored as `idle`, the text is cleared). On failure: `state: "error"`.

Example instruction for a Grok Bot routine:

> Before you start, send `working` with a one-line summary to `$BOT_OFFICE_URL/api/status`. When you finish, send `done`. Read the URL and token from the environment; never print them.

Agent names and aliases are listed in `src/shared/roster.ts` (`Zora`, `Research`, `Art Director`, `Update`, `Entwicklung`, ...). Unknown states return `400`, a wrong or missing token `401`.

## Setup

```bash
npm ci
cp .env.example .dev.vars          # fill in SITE_PASSWORD and STATUS_TOKEN (never commit this file)
```

Set `account_id` in `wrangler.toml` to your Cloudflare account (placeholder: `<YOUR_CLOUDFLARE_ACCOUNT_ID>`), or omit it and rely on `wrangler login`.

For a production deploy, store the secrets with Wrangler rather than putting them in the repo:

```bash
npx wrangler secret put SITE_PASSWORD
npx wrangler secret put STATUS_TOKEN
```

Then:

```bash
npm run typecheck # TypeScript check for the app, Vite config and Vitest config
npm run lint      # ESLint (flat config, typescript-eslint)
npm run format:check # Prettier (use `npm run format` to fix)
npm test          # unit tests (Vitest)
npm run dev       # build the client and run wrangler dev on http://127.0.0.1:8787
npm run build     # Vite production build to dist/
npm run build:demo   # static demo (simulated bots, no Worker/login) to dist-demo/, base /bot-office/ for GitHub Pages
npm run preview:demo # serve that demo build locally at http://127.0.0.1:4173/bot-office/
npm run smoke:demo   # headless Chromium check (desktop + mobile, demo panel, language and day/night toggles) against the running preview (needs `npx playwright install chromium`)
npm run deploy    # build + wrangler deploy
```

Optional: write the public URL to `.office-url` (gitignored) so the status scripts can find it without `BOT_OFFICE_URL`.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

This project is released under the [MIT License](LICENSE). Copyright (c) 2026 0perator1.
