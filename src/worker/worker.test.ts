import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import worker, { type Env } from "./index";
import { OfficeState } from "./office-state";

class FakeStorage {
  data = new Map<string, unknown>();
  async put(key: string, value: unknown) {
    this.data.set(key, value);
  }
  async get<T>(key: string): Promise<T | undefined> {
    return this.data.get(key) as T | undefined;
  }
  async delete(key: string) {
    return this.data.delete(key);
  }
  async list<T>({ prefix = "" }: { prefix?: string } = {}) {
    return new Map([...this.data].filter(([k]) => k.startsWith(prefix))) as Map<string, T>;
  }
}

const PASSWORD = "test-password";
const TOKEN = "test-token";

function makeEnv(overrides: Partial<Env> = {}) {
  const storage = new FakeStorage();
  const office = new OfficeState({ storage } as unknown as DurableObjectState);
  const env = {
    SITE_PASSWORD: PASSWORD,
    STATUS_TOKEN: TOKEN,
    OFFICE_STATE: {
      idFromName: (name: string) => name,
      get: () => ({ fetch: (req: Request) => office.fetch(req) }),
    },
    ASSETS: { fetch: async () => new Response("asset", { status: 200 }) },
    ...overrides,
  } as unknown as Env;
  return { env, storage, office };
}

const ctx = {} as ExecutionContext;
const call = (env: Env, path: string, init?: RequestInit) =>
  worker.fetch(new Request(`https://office.test${path}`, init), env, ctx);
const post = (path: string, body: unknown, headers: Record<string, string> = {}) => ({
  method: "POST",
  body: typeof body === "string" ? body : JSON.stringify(body),
  headers: { "content-type": "application/json", ...headers },
});
const bearer = { authorization: `Bearer ${TOKEN}` };

async function login(env: Env): Promise<string> {
  const res = await call(env, "/api/login", post("/api/login", { password: PASSWORD }));
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("worker auth", () => {
  it("rejects a wrong password", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/api/login", post("/api/login", { password: "nope" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("rejects login when no password is configured", async () => {
    const { env } = makeEnv({ SITE_PASSWORD: "" });
    const res = await call(env, "/api/login", post("/api/login", { password: "" }));
    expect(res.status).toBe(401);
  });

  it("rejects a malformed login body", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/api/login", post("/api/login", "{not json"));
    expect(res.status).toBe(400);
  });

  it("sets an HttpOnly cookie that authenticates /api/session", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/api/login", post("/api/login", { password: PASSWORD }));
    expect(res.headers.get("set-cookie")).toContain("HttpOnly");
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const session = await call(env, "/api/session", { headers: { cookie } });
    expect(await session.json()).toEqual({ authenticated: true });
    const anonymous = await call(env, "/api/session");
    expect(await anonymous.json()).toEqual({ authenticated: false });
  });

  it("logout clears the cookie", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/api/logout", { method: "POST" });
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});

describe("POST /api/status", () => {
  it("requires the bearer token", async () => {
    const { env } = makeEnv();
    expect(
      (await call(env, "/api/status", post("/api/status", { agent: "Zora", state: "working" }))).status,
    ).toBe(401);
    const wrong = post("/api/status", { agent: "Zora", state: "working" }, { authorization: "Bearer wrong" });
    expect((await call(env, "/api/status", wrong)).status).toBe(401);
  });

  it("is closed when no token is configured", async () => {
    const { env } = makeEnv({ STATUS_TOKEN: "" });
    const res = await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Zora", state: "working" }, bearer),
    );
    expect(res.status).toBe(401);
  });

  it("stores a normalized status and exposes it in the snapshot", async () => {
    const { env } = makeEnv();
    const res = await call(
      env,
      "/api/status",
      post("/api/status", { agent: "zora", state: "working", text: "Plant" }, bearer),
    );
    expect(res.status).toBe(200);
    const cookie = await login(env);
    const snap = (await (await call(env, "/api/state", { headers: { cookie } })).json()) as {
      agents: Record<string, { state: string; text: string }>;
    };
    expect(snap.agents.Jarvis).toMatchObject({ state: "working", text: "Plant" });
    expect(Object.keys(snap.agents)).toHaveLength(10);
  });

  it.each([
    [{ state: "working" }, "agent und state erforderlich"],
    [{ agent: "Zora", state: "flying" }, "ungültiger state"],
    ["null", "ungültiger Body"],
  ])("returns 400 for invalid input %j", async (body, error) => {
    const { env } = makeEnv();
    const res = await call(env, "/api/status", post("/api/status", body, bearer));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error });
  });

  it("returns 400 for malformed JSON", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/api/status", post("/api/status", "{oops", bearer));
    expect(res.status).toBe(400);
  });

  it("truncates long status text to 120 characters", async () => {
    const { env } = makeEnv();
    await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Update", state: "working", text: "x".repeat(500) }, bearer),
    );
    const cookie = await login(env);
    const snap = (await (await call(env, "/api/state", { headers: { cookie } })).json()) as {
      agents: Record<string, { text: string }>;
    };
    expect(snap.agents.Update.text).toHaveLength(120);
  });
});

describe("POST /api/usage and GET /api/state", () => {
  it("requires the token and valid JSON for usage", async () => {
    const { env } = makeEnv();
    expect((await call(env, "/api/usage", post("/api/usage", {}))).status).toBe(401);
    expect((await call(env, "/api/usage", post("/api/usage", "nope", bearer))).status).toBe(400);
  });

  it("stores usage and ignores wrongly typed fields", async () => {
    const { env } = makeEnv();
    const res = await call(
      env,
      "/api/usage",
      post("/api/usage", { remainingPercent: 42, remainingLabel: 7 }, bearer),
    );
    expect(res.status).toBe(200);
    const cookie = await login(env);
    const snap = (await (await call(env, "/api/state", { headers: { cookie } })).json()) as {
      usage: { remainingPercent: number | null; remainingLabel: string | null };
    };
    expect(snap.usage.remainingPercent).toBe(42);
    expect(snap.usage.remainingLabel).toBeNull();
  });

  it("protects the snapshot with the session cookie", async () => {
    const { env } = makeEnv();
    expect((await call(env, "/api/state")).status).toBe(401);
    const cookie = await login(env);
    const res = await call(env, "/api/state", { headers: { cookie } });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("falls through to static assets for other paths", async () => {
    const { env } = makeEnv();
    const res = await call(env, "/");
    expect(await res.text()).toBe("asset");
  });
});

describe("OfficeState staleness", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("turns a stale working status into idle on heartbeat and in snapshots", async () => {
    const { env, office } = makeEnv();
    await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Postfach", state: "working", text: "Prüft" }, bearer),
    );
    vi.setSystemTime(new Date("2026-01-01T12:11:00Z"));

    const snapshot = (await (await office.fetch(new Request("https://do/snapshot"))).json()) as {
      agents: Record<string, { state: string; text: string }>;
      feed: { quietWarning: boolean };
    };
    expect(snapshot.agents.Postfach).toMatchObject({ state: "idle", text: "" });

    const beat = await office.fetch(new Request("https://do/heartbeat", { method: "POST" }));
    expect(beat.status).toBe(200);
  });

  it("raises the quiet warning after 45 minutes without updates", async () => {
    const { env, office } = makeEnv();
    await call(env, "/api/status", post("/api/status", { agent: "Zora", state: "idle" }, bearer));
    vi.setSystemTime(new Date("2026-01-01T12:46:00Z"));
    const snap = (await (await office.fetch(new Request("https://do/snapshot"))).json()) as {
      feed: { quietWarning: boolean };
    };
    expect(snap.feed.quietWarning).toBe(true);
  });

  it("answers unknown Durable Object routes with 404", async () => {
    const { office } = makeEnv();
    expect((await office.fetch(new Request("https://do/unknown"))).status).toBe(404);
  });

  it("records compact 24h status history, deduplicates identical states, and prunes old entries", async () => {
    const { env, office } = makeEnv();
    await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Entwicklung", state: "working", text: "Build" }, bearer),
    );
    await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Entwicklung", state: "working", text: "Still building" }, bearer),
    );
    vi.setSystemTime(new Date("2026-01-01T13:00:00Z"));
    await call(
      env,
      "/api/status",
      post("/api/status", { agent: "Entwicklung", state: "pause", text: "Coffee" }, bearer),
    );

    const snap1 = (await (await office.fetch(new Request("https://do/snapshot"))).json()) as {
      history?: Array<{ agent: string; state: string; at: number }>;
    };
    expect(snap1.history?.map((h) => [h.agent, h.state])).toEqual([
      ["Entwicklung", "working"],
      ["Entwicklung", "pause"],
    ]);

    // Advance more than 24h after first event: only the newer event survives
    vi.setSystemTime(new Date("2026-01-02T12:30:00Z"));
    const snap2 = (await (await office.fetch(new Request("https://do/snapshot"))).json()) as {
      history?: Array<{ agent: string; state: string; at: number }>;
    };
    expect(snap2.history?.map((h) => [h.agent, h.state])).toEqual([["Entwicklung", "pause"]]);
  });
});
