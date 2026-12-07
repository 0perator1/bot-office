# Status-Regel für alle Team-Bots

Nur noch dreimal: bei Aufgabenstart (working), bei Fehlern (error) und am Ende (done/idle). Keine Meldungen mehr bei Zwischenschritten oder Meilensteinen (spart Nutzung, Entscheidung vom 02.11.2026).

```bash
./scripts/status.sh "<DeinName>" <working|waiting|error|done|idle|pause> "kurzer generischer Text"
```

Agent-Namen (kanonisch):
- Zora / Nova / Jarvis, Postfach, Research / Recherche, SmartHome,
  Netzwerk, Art Director / Bilder, 3D Druck,
  Update, Sekretärin, Entwicklung

Aliase (weiterhin akzeptiert):
- `Nova` / `Jarvis` → Zora (API-id bleibt Jarvis)
- `sekretaerin` → Sekretärin
- `dev` → Entwicklung

Beispiele:
- `./scripts/status.sh Zora working "Plant Aufgabe"`
- `./scripts/status.sh Nova working "Plant Aufgabe"` (Alias → Zora)
- `./scripts/status.sh Jarvis working "Plant Aufgabe"` (Alias → Zora)
- `./scripts/status.sh Postfach waiting "Wartet auf Freigabe"`
- `./scripts/status.sh Recherche done`
- `./scripts/status.sh Zora pause "Kaffeepause"`
- `./scripts/status.sh SmartHome working "Liest Sensoren"`
- `./scripts/status.sh Netzwerk working "Prüft Clients"`
- `./scripts/status.sh "3D Druck" working "Druckt Modell"`
- `./scripts/status.sh Update working "Prüft Patches"`
- `./scripts/status.sh Sekretärin working "Sortiert Akten"`
- `./scripts/status.sh Entwicklung working "Schreibt Code"`
- `./scripts/status.sh dev idle "bereit"`

Text kurz und generisch, keine privaten Details. Token and URL default to `.status-token` and `.office-url` in the project root (or set `STATUS_TOKEN` / `BOT_OFFICE_URL`).

## Bot hinzufügen
Siehe [docs/ADD_BOT.md](docs/ADD_BOT.md) (Modulraster in `src/shared/roster.ts`).

## Pause
`pause` schickt den Bot in Küche/Lounge/Besprechung. Alle anderen States bleiben am eigenen Arbeitsplatz (`idle` = am Schreibtisch).
