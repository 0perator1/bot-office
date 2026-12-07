#!/usr/bin/env bash
# Example: post weekly usage to /api/usage.
# Provide STATUS_TOKEN (or a .status-token file in the project root)
# and optionally BOT_OFFICE_URL (or a .office-url file).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${BOT_OFFICE_ROOT:-$(cd "$SCRIPT_DIR/.." && pwd)}"
TOKEN_FILE="${BOT_OFFICE_TOKEN_FILE:-$ROOT/.status-token}"
URL_FILE="${BOT_OFFICE_URL_FILE:-$ROOT/.office-url}"

if [[ -n "${STATUS_TOKEN:-}" ]]; then
  TOKEN="$STATUS_TOKEN"
elif [[ -f "$TOKEN_FILE" ]]; then
  TOKEN="$(tr -d '[:space:]' < "$TOKEN_FILE")"
else
  echo "No STATUS_TOKEN / token file ($TOKEN_FILE)" >&2
  exit 2
fi

if [[ -n "${BOT_OFFICE_URL:-}" ]]; then
  BASE="$BOT_OFFICE_URL"
elif [[ -f "$URL_FILE" ]]; then
  BASE="$(tr -d '[:space:]' < "$URL_FILE")"
else
  BASE="http://127.0.0.1:8787"
fi
BASE="${BASE%/}"

# Sample payload — replace with your own usage numbers:
curl -sS -X POST "$BASE/api/usage" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"remainingPercent":70.4,"remainingLabel":"70,4 % übrig","resetsAt":"Di. 03.11., 09:59 Uhr"}'
echo
