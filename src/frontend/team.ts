import {
  TEAM as ROSTER,
  deskPosition,
  loungePosition,
  type TeamMember as RosterMember,
  type BotId,
  type Accessory,
  type WorkplaceTheme,
} from "../shared/roster";

export {
  MODULE_SIZE,
  GRID_COLS,
  GRID_ROWS,
  MODULES,
  AGENT_ALIASES,
  KNOWN_AGENTS,
  moduleCenter,
  getModule,
  officeBounds,
  findMember,
  normalizeAgentName,
  deskPosition,
  loungePosition,
  type ModuleKind,
  type OfficeModule,
  type BotId,
  type Accessory,
  type WorkplaceTheme,
} from "../shared/roster";

export interface TeamMember extends RosterMember {
  desk: { x: number; z: number };
  lounge: { x: number; z: number };
  zone: string;
}

/** Frontend TEAM with resolved desk/lounge world coords from the module grid */
export const TEAM: TeamMember[] = ROSTER.map((m) => ({
  ...m,
  desk: deskPosition(m),
  lounge: loungePosition(m),
  zone: m.moduleId,
}));
