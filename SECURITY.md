# Security Policy

## Supported versions

Only the latest release receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through GitHub:

**Security → Report a vulnerability** (GitHub Security Advisories) on the [repository page](https://github.com/0perator1/bot-office/security/advisories/new).

Include a description, steps to reproduce, and the affected version. You can expect an initial response within a few days.

## Scope and notes

- A deployment is protected by `SITE_PASSWORD` (session cookie) and `STATUS_TOKEN` (Bearer token for `POST /api/status` and `/api/usage`). Store both with `wrangler secret put`; never commit them.
- The public GitHub Pages demo is static and contains simulated data only: no backend, login, or secrets.
- Dependencies are monitored by Dependabot.
