import { KNOWN_AGENTS, normalizeAgentName } from "../shared/roster";
import { parseStatusUpdate, type AgentState } from "../shared/status";

export type { AgentState };

export interface AgentStatus {
  agent: string;
  state: AgentState;
  text: string;
  updatedAt: number;
}

export interface UsageInfo {
  remainingPercent: number | null;
  remainingLabel: string | null;
  resetsAt: string | null;
  updatedAt: number | null;
  raw?: Record<string, unknown>;
}

export interface OfficeSnapshot {
  agents: Record<string, AgentStatus>;
  usage: UsageInfo;
  feed: {
    lastAnyUpdateAt: number | null;
    lastHeartbeatAt: number | null;
    quietWarning: boolean;
    feedOk: boolean;
  };
  serverTime: number;
}

const STALE_WORKING_MS = 10 * 60 * 1000;
const QUIET_WARN_MS = 45 * 60 * 1000;

export class OfficeState implements DurableObject {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "GET" && path === "/snapshot") {
      return Response.json(await this.snapshot());
    }

    if (request.method === "POST" && path === "/status") {
      let raw: unknown;
      try {
        raw = await request.json();
      } catch {
        return Response.json({ error: "ungültiger Body" }, { status: 400 });
      }
      const parsed = parseStatusUpdate(raw);
      if (!parsed.ok) {
        return Response.json({ error: parsed.error }, { status: 400 });
      }
      const { agent, state, text } = parsed;
      const entry: AgentStatus = {
        agent,
        state,
        text,
        updatedAt: Date.now(),
      };
      await this.state.storage.put(`agent:${agent}`, entry);
      await this.state.storage.put("meta:lastAnyUpdateAt", Date.now());
      return Response.json({ ok: true, entry });
    }

    if (request.method === "POST" && path === "/usage") {
      const body = (await request.json()) as {
        remainingPercent?: number | null;
        remainingLabel?: string | null;
        resetsAt?: string | null;
        [k: string]: unknown;
      };
      const usage: UsageInfo = {
        remainingPercent:
          typeof body.remainingPercent === "number" ? body.remainingPercent : null,
        remainingLabel:
          typeof body.remainingLabel === "string" ? body.remainingLabel : null,
        resetsAt: typeof body.resetsAt === "string" ? body.resetsAt : null,
        updatedAt: Date.now(),
        raw: body,
      };
      await this.state.storage.put("usage", usage);
      await this.state.storage.put("meta:lastAnyUpdateAt", Date.now());
      return Response.json({ ok: true, usage });
    }

    if (request.method === "POST" && path === "/heartbeat") {
      await this.state.storage.put("meta:lastHeartbeatAt", Date.now());
      // Mark stale working -> idle
      const agents = await this.loadAgents();
      const now = Date.now();
      for (const a of Object.values(agents)) {
        if (a.state === "working" && now - a.updatedAt > STALE_WORKING_MS) {
          a.state = "idle";
          a.text = "";
          a.updatedAt = now;
          await this.state.storage.put(`agent:${a.agent}`, a);
        }
      }
      return Response.json({ ok: true, serverTime: now });
    }

    return new Response("Not found", { status: 404 });
  }

  private async loadAgents(): Promise<Record<string, AgentStatus>> {
    const list = await this.state.storage.list<AgentStatus>({ prefix: "agent:" });
    const out: Record<string, AgentStatus> = {};
    for (const [key, v] of list) {
      const canonical = normalizeAgentName(v.agent);
      const entry: AgentStatus = { ...v, agent: canonical };
      const prev = out[canonical];
      if (!prev || entry.updatedAt >= prev.updatedAt) out[canonical] = entry;
      // migrate storage key if renamed
      if (canonical !== v.agent) {
        await this.state.storage.put(`agent:${canonical}`, entry);
        await this.state.storage.delete(key);
      }
    }
    for (const name of KNOWN_AGENTS) {
      if (!out[name]) {
        out[name] = {
          agent: name,
          state: "idle",
          text: "",
          updatedAt: 0,
        };
      }
    }
    return out;
  }

  private async snapshot(): Promise<OfficeSnapshot> {
    const now = Date.now();
    const agents = await this.loadAgents();
    // Apply stale working in read path too
    for (const a of Object.values(agents)) {
      if (a.state === "working" && a.updatedAt > 0 && now - a.updatedAt > STALE_WORKING_MS) {
        a.state = "idle";
        a.text = "";
      }
    }
    const usage =
      (await this.state.storage.get<UsageInfo>("usage")) ?? {
        remainingPercent: null,
        remainingLabel: null,
        resetsAt: null,
        updatedAt: null,
      };
    const lastAnyUpdateAt =
      (await this.state.storage.get<number>("meta:lastAnyUpdateAt")) ?? null;
    const lastHeartbeatAt =
      (await this.state.storage.get<number>("meta:lastHeartbeatAt")) ?? null;

    const quietWarning =
      lastAnyUpdateAt !== null && now - lastAnyUpdateAt >= QUIET_WARN_MS;

    return {
      agents,
      usage,
      feed: {
        lastAnyUpdateAt,
        lastHeartbeatAt,
        quietWarning,
        feedOk: true,
      },
      serverTime: now,
    };
  }
}
