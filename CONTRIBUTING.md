# Contributing

Thanks for your interest in Bot Office! Issues and pull requests are welcome.

## Setup

```bash
npm ci
```

Node.js 22 or newer is recommended (CI uses Node 22).

## Before you open a pull request

Run the same checks as CI:

```bash
npm run typecheck
npm run lint
npm run format:check   # or `npm run format` to fix
npm test
npm run build
npm run build:demo
```

For changes to the 3D scene, also run `npm run build:demo && npm run preview:demo` and, in a second terminal, `npm run smoke:demo`.

## Guidelines

- Keep pull requests focused and describe what changed and why.
- Add or update tests in `src/**/*.test.ts` for logic changes (status parsing, Worker routes).
- Add a line to `CHANGELOG.md` for user-visible changes.
- Never commit secrets: `.dev.vars`, `.env`, `.status-token`, and `.office-url` are gitignored. Use `.env.example` as the template.
- Keep the project generic: no personal data, private hostnames, or internal URLs in code, docs, or examples.

## Adding a bot

See [docs/ADD_BOT.md](docs/ADD_BOT.md).

## License

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
