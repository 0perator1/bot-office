# Changelog

All notable changes to this project are documented in this file.

## 1.1.0 — 2026-12-07

- TypeScript typecheck is clean: added `@types/node` and a Node-specific tsconfig for `vite.config.ts`. `npx tsc --noEmit` succeeds; `npm run typecheck` also checks the Vite config.
- GitHub Pages workflow uses current action majors that run on Node 24 (`actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`).
- New CI workflow (`.github/workflows/ci.yml`) runs the typecheck and both production builds on pushes and pull requests.

## 1.0.0 — 2026-12-07

Initial public release.

- Isometric Three.js office with ten specialized desks and status bubbles.
- Live status updates through a Cloudflare Worker and Durable Object.
- Static demo mode (`npm run build:demo`) with simulated bot activity — no Worker, password or login.
- GitHub Pages demo at https://0perator1.github.io/bot-office/.
