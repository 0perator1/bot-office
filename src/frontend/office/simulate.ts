import type { BotId } from "../team";
import type { BotRuntime, VisualState } from "./bots";
import { applyBotStatus } from "./bots";
import { TEAM } from "../team";
import type * as THREE from "three";
import { SIM_LINES, SIM_TEXT, getLang } from "../i18n";

export interface SimController {
  active: boolean;
  start: () => void;
  stop: () => void;
  tick: (now: number) => void;
}

/** Phases: only 2–3 bots get speech bubbles; others idle at desk. Pause → leisure. */
type Phase = { id: BotId; state: VisualState; text: string; handoff?: boolean }[];

function phaseAt(cycle: number, idx: number): Phase {
  const lang = getLang();
  const LINES = SIM_LINES[lang];
  const TXT = SIM_TEXT[lang];
  if (cycle < 10) {
    return [
      { id: "Jarvis", state: "working", text: LINES.Jarvis[idx] },
      { id: "3D Druck", state: "working", text: LINES["3D Druck"][idx] },
      { id: "Update", state: "working", text: LINES.Update[idx] },
    ];
  }
  if (cycle < 18) {
    return [
      { id: "Postfach", state: "working", text: TXT.handoffOut, handoff: true },
      { id: "Jarvis", state: "waiting", text: TXT.handoffIn },
      { id: "Update", state: "done", text: "" },
      { id: "3D Druck", state: "done", text: "" },
    ];
  }
  if (cycle < 26) {
    return [
      { id: "Bilder", state: "working", text: LINES.Bilder[idx] },
      { id: "Netzwerk", state: "error", text: TXT.connCheck },
      { id: "Recherche", state: "pause", text: TXT.coffee },
    ];
  }
  if (cycle < 34) {
    return [
      { id: "SmartHome", state: "waiting", text: TXT.needsApproval },
      { id: "Bilder", state: "waiting", text: TXT.needsApproval },
      { id: "Postfach", state: "pause", text: TXT.shortBreak },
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
