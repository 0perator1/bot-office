#!/usr/bin/env bash
# Send a status update to the Bot Office.
# Usage:
#   ./scripts/status.sh Zora working "Plant Aufgabe"
#   ./scripts/status.sh Nova working "Plant Aufgabe"    # alias
#   ./scripts/status.sh Postfach waiting "Wartet auf Freigabe"
#   ./scripts/status.sh Zora pause "Kaffeepause"
# Agent names / aliases: Zora (Jarvis, Nova), Postfach, Research (Recherche),
#   SmartHome, Netzwerk, Art Director (Bilder), 3D Druck, Update,
#   Sekretärin, Entwicklung (dev)
# States: working | waiting | error | done | idle | pause
set -euo pipefail

AGENT="${1:-}"
STATE="${2:-}"
TEXT="${3:-}"

if [[ -z "$AGENT" || -z "$STATE" ]]; then
  echo "Usage: $0 <Agent> <working|waiting|error|done|idle|pause> [text]" >&2
  exit 1
fi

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
PAYLOAD=$(python3 -c 'import json,sys; print(json.dumps({"agent":sys.argv[1],"state":sys.argv[2],"text":sys.argv[3]}))' "$AGENT" "$STATE" "$TEXT")

# Some environments resolve workers.dev incorrectly — fall back to DoH + --resolve
CURL_EXTRA=()
if [[ "$BASE" == https://* ]]; then
  HOST="${BASE#https://}"; HOST="${HOST%%/*}"
  RESOLVED=$(getent ahostsv4 "$HOST" 2>/dev/null | awk '{print $1; exit}')
  if [[ "$RESOLVED" == 198.18.* || -z "$RESOLVED" ]]; then
    IP=$(HOST="$HOST" python3 - <<PY2
import json,urllib.request,os
host=os.environ["HOST"]
req=urllib.request.Request(f"https://cloudflare-dns.com/dns-query?name={host}&type=A",headers={"accept":"application/dns-json"})
print(json.load(urllib.request.urlopen(req))["Answer"][0]["data"])
PY2
)
    CURL_EXTRA=(--resolve "$HOST:443:$IP")
  fi
fi

curl -sS "${CURL_EXTRA[@]}" -X POST "$BASE/api/status" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD"
echo
