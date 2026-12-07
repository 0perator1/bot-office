/**
 * Büro-Raster & Team – Single Source of Truth (v8, isometric office).
 *
 * Neuen Bot hinzufügen:
 * 1. Freies Modul wählen (kind: "free" → auf "desk" stellen, label setzen).
 * 2. Eintrag in TEAM mit moduleId, Farbe, accessory, theme, agentUuid.
 * 3. Deploy.
 */

export const MODULE_SIZE = 3.5;
export const GRID_COLS = 5;
export const GRID_ROWS = 3;

export type ModuleKind =
  | "glass"
  | "desk"
  | "lounge"
  | "free"
  | "hq"
  | "meeting"
  | "kitchen"
  | "research";

export interface OfficeModule {
  id: string;
  label: string;
  /** Spalte 0 = links (−x), Zeile 0 = hinten (−z) */
  col: number;
  row: number;
  kind: ModuleKind;
  /** Matte Teppichfarbe */
  carpet: number;
}

/**
 * 5×3 isometric layout: matte Teppiche, Lounge vorne, Glasbüro hinten links,
 * FREI-Plätze für künftige Bots.
 */
export const MODULES: OfficeModule[] = [
  // row 0 – hinten
  { id: "lead", label: "LEITUNG", col: 0, row: 0, kind: "glass", carpet: 0xb8c2ce },
  { id: "atelier", label: "ATELIER", col: 1, row: 0, kind: "desk", carpet: 0xa8bc90 },
  { id: "hq", label: "HQ", col: 2, row: 0, kind: "hq", carpet: 0x8aa4c0 },
  { id: "network", label: "NETZWERK", col: 3, row: 0, kind: "desk", carpet: 0xb09878 },
  { id: "free-1", label: "UPDATES", col: 4, row: 0, kind: "desk", carpet: 0x7a9ab8 },
  // row 1
  { id: "free-2", label: "SEKRETARIAT", col: 0, row: 1, kind: "desk", carpet: 0xc4a8b0 },
  { id: "mail", label: "POSTSTELLE", col: 1, row: 1, kind: "desk", carpet: 0x8eabc4 },
  { id: "research", label: "RECHERCHE", col: 2, row: 1, kind: "research", carpet: 0x5a9a94 },
  { id: "home", label: "HAUSTECHNIK", col: 3, row: 1, kind: "desk", carpet: 0x8fba9a },
  { id: "kitchen", label: "KÜCHE", col: 4, row: 1, kind: "kitchen", carpet: 0xa890b8 },
  // row 2 – vorne
  { id: "lounge-l", label: "LOUNGE", col: 0, row: 2, kind: "lounge", carpet: 0x6e9850 },
  { id: "lounge-r", label: "LOUNGE", col: 1, row: 2, kind: "lounge", carpet: 0x6e9850 },
  { id: "meeting", label: "BESPRECHUNG", col: 2, row: 2, kind: "meeting", carpet: 0xc2b090 },
  { id: "workshop", label: "WERKSTATT", col: 3, row: 2, kind: "desk", carpet: 0xb09060 },
  { id: "free-3", label: "ENTWICKLUNG", col: 4, row: 2, kind: "desk", carpet: 0x6a7e92 },
];

export function moduleCenter(mod: OfficeModule): { x: number; z: number } {
  const x0 = -((GRID_COLS - 1) * MODULE_SIZE) / 2;
  const z0 = -((GRID_ROWS - 1) * MODULE_SIZE) / 2;
  return {
    x: x0 + mod.col * MODULE_SIZE,
    z: z0 + mod.row * MODULE_SIZE,
  };
}

export function getModule(id: string): OfficeModule {
  const m = MODULES.find((x) => x.id === id);
  if (!m) throw new Error(`Unknown module ${id}`);
  return m;
}

export function officeBounds(): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const half = MODULE_SIZE / 2;
  const pad = 0.45;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const m of MODULES) {
    const c = moduleCenter(m);
    minX = Math.min(minX, c.x - half);
    maxX = Math.max(maxX, c.x + half);
    minZ = Math.min(minZ, c.z - half);
    maxZ = Math.max(maxZ, c.z + half);
  }
  return {
    minX: minX - pad,
    maxX: maxX + pad,
    minZ: minZ - pad,
    maxZ: maxZ + pad,
  };
}

export type BotId =
  | "Jarvis"
  | "Postfach"
  | "Recherche"
  | "SmartHome"
  | "Netzwerk"
  | "Bilder"
  | "3D Druck"
  | "Update"
  | "Sekretärin"
  | "Entwicklung";

export type Accessory =
  | "headset"
  | "envelope"
  | "magnifier"
  | "bulb"
  | "router"
  | "palette"
  | "caliper"
  | "refresh"
  | "folder"
  | "code";

/** Low-poly workplace set — siehe docs/ADD_BOT.md */
export type WorkplaceTheme =
  | "lead"
  | "mail"
  | "research"
  | "home"
  | "network"
  | "atelier"
  | "workshop"
  | "updates"
  | "secretariat"
  | "dev";

export interface TeamMember {
  id: BotId;
  /** Anzeigename auf den Label-Pills (kann vom API-id abweichen) */
  label: string;
  /** Placeholder in the public repo — put your own bot ids here if you wire this up */
  agentUuid: string;
  color: number;
  department: string;
  accessory: Accessory;
  /** Einrichtungs-Theme für den Arbeitsplatz */
  theme: WorkplaceTheme;
  moduleId: string;
  loungeModuleId: "lounge-l" | "lounge-r";
  loungeOffset: { x: number; z: number };
}

/**
 * Status-API Aliase → kanonische BotId (Modul / Speicher-Key).
 * Alte und neue Anzeigenamen bleiben akzeptiert.
 */
export const AGENT_ALIASES: Record<string, BotId> = {
  // Leitung (display: Zora; storage/API id remains Jarvis)
  jarvis: "Jarvis",
  nova: "Jarvis",
  zora: "Jarvis",
  // legacy / alternate
  smarthome: "SmartHome",
  netzwerk: "Netzwerk",
  bilder: "Bilder",
  recherche: "Recherche",
  "3d druck": "3D Druck",
  // new display names
  "art director": "Bilder",
  research: "Recherche",
  "smarthome spezialist": "SmartHome",
  "netzwerk spezialist": "Netzwerk",
  "3d druck spezialist": "3D Druck",
  // Update bot
  update: "Update",
  updates: "Update",
  "update spezialist": "Update",
  // Sekretariat / Entwicklung
  "sekretärin": "Sekretärin",
  sekretaerin: "Sekretärin",
  entwicklung: "Entwicklung",
  dev: "Entwicklung",
};

/** Farben nah am Vorbild: Blau / Türkis / Dunkelblau / Braun / Schwarz */
export const TEAM: TeamMember[] = [
  {
    id: "Jarvis",
    label: "Zora",
    agentUuid: "00000000-0000-4000-8000-000000000001",
    color: 0x1c1c1e,
    department: "Leitung",
    theme: "lead",
    accessory: "headset",
    moduleId: "lead",
    loungeModuleId: "lounge-l",
    loungeOffset: { x: -0.85, z: 0.4 },
  },
  {
    id: "Postfach",
    label: "Postfach",
    agentUuid: "00000000-0000-4000-8000-000000000002",
    color: 0x3b6fd9,
    department: "Poststelle",
    theme: "mail",
    accessory: "envelope",
    moduleId: "mail",
    loungeModuleId: "lounge-l",
    loungeOffset: { x: 0.65, z: 0.45 },
  },
  {
    id: "Recherche",
    label: "Research",
    agentUuid: "00000000-0000-4000-8000-000000000003",
    color: 0x2a6f8f,
    department: "Research",
    theme: "research",
    accessory: "magnifier",
    moduleId: "research",
    loungeModuleId: "lounge-l",
    loungeOffset: { x: -0.2, z: -0.85 },
  },
  {
    id: "SmartHome",
    label: "SmartHome",
    agentUuid: "00000000-0000-4000-8000-000000000004",
    color: 0x2f9b7a,
    department: "Haustechnik",
    theme: "home",
    accessory: "bulb",
    moduleId: "home",
    loungeModuleId: "lounge-r",
    loungeOffset: { x: -0.7, z: 0.5 },
  },
  {
    id: "Netzwerk",
    label: "Netzwerk",
    agentUuid: "00000000-0000-4000-8000-000000000005",
    color: 0x1a5c6e,
    department: "Netzwerk",
    theme: "network",
    accessory: "router",
    moduleId: "network",
    loungeModuleId: "lounge-r",
    loungeOffset: { x: 0.85, z: -0.55 },
  },
  {
    id: "Bilder",
    label: "Art Director",
    agentUuid: "00000000-0000-4000-8000-000000000006",
    color: 0x5b7ab8,
    department: "Atelier",
    theme: "atelier",
    accessory: "palette",
    moduleId: "atelier",
    loungeModuleId: "lounge-l",
    loungeOffset: { x: 1.05, z: -0.7 },
  },
  {
    id: "3D Druck",
    label: "3D Druck",
    agentUuid: "00000000-0000-4000-8000-000000000007",
    color: 0x8b5e3c,
    department: "Werkstatt",
    theme: "workshop",
    accessory: "caliper",
    moduleId: "workshop",
    loungeModuleId: "lounge-r",
    loungeOffset: { x: 0.15, z: 0.95 },
  },
  {
    id: "Update",
    label: "Update",
    agentUuid: "00000000-0000-4000-8000-000000000008",
    color: 0x0ea5e9,
    department: "Updates",
    theme: "updates",
    accessory: "refresh",
    moduleId: "free-1",
    loungeModuleId: "lounge-r",
    loungeOffset: { x: -0.35, z: 0.85 },
  },
  {
    id: "Sekretärin",
    label: "Sekretärin",
    agentUuid: "00000000-0000-4000-8000-000000000009",
    color: 0xa34a6a,
    department: "Sekretariat",
    theme: "secretariat",
    accessory: "folder",
    moduleId: "free-2",
    loungeModuleId: "lounge-l",
    loungeOffset: { x: -1.05, z: -0.6 },
  },
  {
    id: "Entwicklung",
    label: "Entwicklung",
    agentUuid: "00000000-0000-4000-8000-000000000010",
    color: 0x4f46e5,
    department: "Entwicklung",
    theme: "dev",
    accessory: "code",
    moduleId: "free-3",
    loungeModuleId: "lounge-r",
    loungeOffset: { x: -0.90, z: -0.70 },
  },
];

export const KNOWN_AGENTS: readonly string[] = TEAM.map((t) => t.id);

export function findMember(name: string): TeamMember | undefined {
  const key = name.trim().toLowerCase();
  const aliased = AGENT_ALIASES[key];
  if (aliased) return TEAM.find((t) => t.id === aliased);
  const byId = TEAM.find((t) => t.id.toLowerCase() === key);
  if (byId) return byId;
  return TEAM.find((t) => t.label.toLowerCase() === key);
}

export function normalizeAgentName(name: string): string {
  const m = findMember(name);
  return m?.id ?? name.trim();
}

export function deskPosition(member: TeamMember): { x: number; z: number } {
  return moduleCenter(getModule(member.moduleId));
}

export function loungePosition(member: TeamMember): { x: number; z: number } {
  const c = moduleCenter(getModule(member.loungeModuleId));
  return {
    x: c.x + member.loungeOffset.x,
    z: c.z + member.loungeOffset.z,
  };
}
