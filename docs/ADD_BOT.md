# Bot hinzufügen

Das Büro ist ein festes **5×3-Modulraster**. Jede Abteilung ist ein gleich großes Modul
(Teppich, Schrift, Einrichtung). Die früheren FREI-Module `free-1` … `free-3`
sind belegt (Updates, Sekretariat, Entwicklung). Ein später wieder freies Modul
hat kein Theme und bleibt nur mit leichter Silhouette + Pflanze.

## Schritte

1. In `src/shared/roster.ts` ein freies Modul umwidmen, z. B. `free-1`:
   - `kind: "free"` → `kind: "desk"`
   - `label: "FREI"` → gewünschter Abteilungsname (z. B. `"SUPPORT"`)
   - optional `carpet`-Farbe setzen
2. In derselben Datei einen Eintrag in `TEAM` ergänzen:
   - `id` (Anzeigename & Status-API-Name)
   - `agentUuid`, `color`, `department`, `accessory`
   - `theme`: Workplace-Einrichtung (siehe unten)
   - `moduleId`: ID des neuen Moduls
   - `loungeModuleId` + `loungeOffset`: Sitzplatz in `lounge-l` oder `lounge-r`
3. In `src/frontend/office/workplaces.ts` ggf. ein neues Theme bauen und in `BUILDERS` eintragen.
4. Deploy (`npm run deploy`). Die Status-API akzeptiert den neuen Namen automatisch
   (Liste kommt aus `TEAM` / `KNOWN_AGENTS`).
5. Optional Alias in `AGENT_ALIASES`, falls der Bot unter einem alten Namen meldet.

## Workplace-Themes (`theme`)

| Theme | Bot / Bereich | Einrichtung (low-poly) |
|-------|---------------|------------------------|
| `lead` | Zora (API: Jarvis; Aliase Nova/Jarvis) / Leitung | Holz-Chefschreibtisch, Ledersessel, Aktenschrank, Team-Wandschirm, Telefon |
| `mail` | Postfach | Schreibtisch mit Postkorb & Briefstapeln, Briefkästen-Regal, Pakete |
| `research` | Research (API: Recherche) | Bücherregal, Weltkugel, zwei Monitore, Pinnwand mit Zetteln/Fäden, Lupe |
| `home` | SmartHome (API: SmartHome) | Haus-Modell, Wand-Tablet, Stehlampe, Solarpanel, Wallbox |
| `network` | Netzwerk (API: Netzwerk) | Server-Rack (LEDs), Switch mit Kabeln, WLAN-AP, Kabelrollen-Regal |
| `atelier` | Art Director (API: Bilder) | Staffelei mit Leinwand, Zeichentablett, Palette, Softbox, Rahmen |
| `workshop` | 3D Druck (API: 3D Druck) | Werkbank, 3D-Drucker (beweglicher Druckkopf), Filamentrollen, fertige Drucke |
| `updates` | Update (API: Update) | Patch-Monitor mit Fortschrittsbalken, Update-Paketregal, Refresh/Download-Icon |
| `secretariat` | Sekretärin (API: Sekretärin; Aliase sekretärin/sekretaerin) / Sekretariat | Schreibtisch mit Aktenordnern und Dokumentenstapel, Drucker, Ablagefächer |
| `dev` | Entwicklung (API: Entwicklung; Aliase entwicklung/dev) / Entwicklung | Schreibtisch mit zwei Monitoren im Code-Look, mechanische Tastatur, Whiteboard, Kaffeetasse |

Aktuell sind keine FREI-Module mehr frei. Ein später wieder freies Modul hat **kein** Theme und bleibt nur mit leichter Silhouette + Pflanze.

Beispiel Status:

```bash
./scripts/status.sh "NeuerBot" working "Startet Aufgabe"
```


## Status-States

| State | Bedeutung | Ort im Büro |
|-------|-----------|-------------|
| `working` | arbeitet | eigener Schreibtisch |
| `waiting` | wartet auf Freigabe | eigener Schreibtisch |
| `error` | Fehler | eigener Schreibtisch |
| `done` | fertig (API speichert als `idle`) | eigener Schreibtisch |
| `idle` | frei / bereit | eigener Schreibtisch |
| `pause` | Pause | Küche / Lounge / Besprechung |

```bash
./scripts/status.sh Zora pause "Kaffeepause"
```
