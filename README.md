# Bot Office

Kurze Zusammenfassung: Ein 3D-Büro, das live zeigt, woran die Grok-Bot-Agenten gerade arbeiten.

A live 3D office that visualizes what Grok Bot agents are doing right now. Each bot has a desk in an isometric scene; status updates move them between working, waiting, idle, and break areas.

![Bot office](docs/screenshot.png)

## Built with Grok

Bot Office is a live 3D dashboard for a team of ten specialized Grok Bot agents that run a home lab: a main assistant and router, plus bots for image work, research, smart home, network, 3D printing, mail, software updates, documents, and software development. Each agent reports its status (`working` / `waiting` / `done`) to a Cloudflare Worker with a Durable Object; the office then shows who is busy and what is waiting for a human. The project was built with Grok Bot.

**Live demo:** After `npm run deploy`, the app is served on your `workers.dev` subdomain (password-protected).

## Stack

- Frontend: Vite + TypeScript + Three.js
- Backend: Cloudflare Worker + Durable Object (SQLite-backed `OfficeState`)
- Deployed with Wrangler as a Worker plus static assets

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
npm run dev       # build the client and run wrangler dev on http://127.0.0.1:8787
npm run build     # Vite production build to dist/
npm run deploy    # build + wrangler deploy
```

Optional: write the public URL to `.office-url` (gitignored) so the status scripts can find it without `BOT_OFFICE_URL`.

## License

MIT-Lizenz, siehe [LICENSE](LICENSE). Copyright (c) 2026 0perator1.

This project is released under the [MIT License](LICENSE). Copyright (c) 2026 0perator1.
