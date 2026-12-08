import type { BotId } from "../team";
import type { BotRuntime, VisualState } from "./bots";
import { applyBotStatus } from "./bots";
import { TEAM } from "../team";
import type * as THREE from "three";

export interface SimController {
  active: boolean;
  start: () => void;
  stop: () => void;
  tick: (now: number) => void;
}

const DEMO_LINES: Record<BotId, string[]> = {
  Jarvis: ["Plant den Tag", "Prüft Übergabe", "Koordiniert Team"],
  Postfach: ["Prüft Posteingang", "Sortiert Mails", "Markiert Dringendes"],
  Recherche: ["Sucht Quellen", "Vergleicht Preise", "Schreibt Kurzfassung"],
  SmartHome: ["Liest Sensoren", "Prüft Automationen", "Status der Geräte"],
  Netzwerk: ["Prüft Clients", "Schaut auf WLAN", "Liest Geräteübersicht"],
  Bilder: ["Skizziert Motiv", "Rendert Variante", "Bereitet Export vor"],
  "3D Druck": ["Druckt Modell", "Prüft Schicht", "Wechselt Filament"],
  Update: ["Prüft Patches", "Spielt Update ein", "Prüft Versionen"],
  Sekretärin: ["Sortiert Akten", "Bereitet Schreiben vor", "Prüft Dokumente"],
  Entwicklung: ["Schreibt Code", "Behebt Fehler", "Prüft Build"],
};

/** Phases: only 2–3 bots get speech bubbles; others idle at desk. Pause → leisure. */
type Phase = { id: BotId; state: VisualState; text: string; handoff?: boolean }[];

function phaseAt(cycle: number, idx: number): Phase {
  if (cycle < 10) {
    return [
      { id: "Jarvis", state: "working", text: DEMO_LINES.Jarvis[idx] },
      { id: "3D Druck", state: "working", text: DEMO_LINES["3D Druck"][idx] },
      { id: "Update", state: "working", text: DEMO_LINES.Update[idx] },
    ];
  }
  if (cycle < 18) {
    return [
      { id: "Postfach", state: "working", text: "Übergabe an Leitung", handoff: true },
      { id: "Jarvis", state: "waiting", text: "Nimmt Übergabe entgegen" },
      { id: "Update", state: "done", text: "" },
      { id: "3D Druck", state: "done", text: "" },
    ];
  }
  if (cycle < 26) {
    return [
      { id: "Bilder", state: "working", text: DEMO_LINES.Bilder[idx] },
      { id: "Netzwerk", state: "error", text: "Kurzer Verbindungscheck" },
      { id: "Recherche", state: "pause", text: "Kaffeepause" },
    ];
  }
  if (cycle < 34) {
    return [
      { id: "SmartHome", state: "waiting", text: "Wartet auf Freigabe" },
      { id: "Bilder", state: "waiting", text: "Wartet auf Freigabe" },
      { id: "Postfach", state: "pause", text: "kurze Pause" },
      { id: "Recherche", state: "done", text: "" },
    ];
  }
  return [];
}

export function createSimulator(
  bots: Map<BotId, BotRuntime>,
  scene: THREE.Scene,
  onChange: (active: boolean) => void,
): SimController {
  let active = false;
  let t0 = 0;

  function start() {
    active = true;
    t0 = performance.now();
    onChange(true);
  }

  function stop() {
    active = false;
    for (const bot of bots.values()) applyBotStatus(bot, "idle", "", scene);
    onChange(false);
  }

  function tick(now: number) {
    if (!active) return;
    const elapsed = (now - t0) / 1000;
    const cycle = elapsed % 40;
    const idx = Math.floor(elapsed / 3) % 3;
    const phase = phaseAt(cycle, idx);
    const activeIds = new Set(phase.map((p) => p.id));

    for (const member of TEAM) {
      const bot = bots.get(member.id)!;
      const entry = phase.find((p) => p.id === member.id);
      if (entry) {
        applyBotStatus(bot, entry.state, entry.text, scene, { handoff: entry.handoff });
      } else if (activeIds.size > 0 && cycle < 34) {
        // silent presence at desk without bubble text
        applyBotStatus(bot, "idle", "", scene);
      } else {
        applyBotStatus(bot, "idle", "", scene);
      }
    }
  }

  return {
    get active() {
      return active;
    },
    start,
    stop,
    tick,
  };
}
