import { describe, expect, it } from "vitest";
import { findMember, normalizeAgentName, TEAM } from "./roster";

describe("normalizeAgentName / findMember", () => {
  it("resolves aliases and labels to the canonical id", () => {
    expect(normalizeAgentName("zora")).toBe("Jarvis");
    expect(normalizeAgentName("Nova")).toBe("Jarvis");
    expect(normalizeAgentName("Art Director")).toBe("Bilder");
    expect(normalizeAgentName("research")).toBe("Recherche");
    expect(normalizeAgentName("dev")).toBe("Entwicklung");
    expect(normalizeAgentName("3D Druck Spezialist")).toBe("3D Druck");
  });

  it("matches by id and label without an alias entry", () => {
    expect(normalizeAgentName("Postfach")).toBe("Postfach");
    expect(normalizeAgentName("Sekretärin")).toBe("Sekretärin");
    expect(findMember("SmartHome")?.label).toBe("SmartHome");
  });

  it("returns the trimmed input when the name is unknown", () => {
    expect(normalizeAgentName("  Unbekannt  ")).toBe("Unbekannt");
    expect(findMember("Unbekannt")).toBeUndefined();
  });

  it("has ten team members with unique ids and placeholder uuids", () => {
    expect(TEAM).toHaveLength(10);
    const ids = TEAM.map((m) => m.id);
    expect(new Set(ids).size).toBe(10);
    for (const member of TEAM) {
      expect(member.agentUuid).toMatch(/^00000000-0000-4000-8000-0000000000\d{2}$/);
    }
  });
});
