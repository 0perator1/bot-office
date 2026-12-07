import { OfficeState } from "./office-state";
import { normalizeAgentName } from "../shared/roster";

export { OfficeState };

export interface Env {
  OFFICE_STATE: DurableObjectNamespace;
  ASSETS: Fetcher;
  SITE_PASSWORD: string;
  STATUS_TOKEN: string;
}

const COOKIE_NAME = "office_auth";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

async function cookieToken(password: string): Promise<string> {
  const data = new TextEncoder().encode(`bot-office|${password}`);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (!k) continue;
    out[k] = decodeURIComponent(rest.join("=") || "");
  }
  return out;
}

async function isAuthed(request: Request, env: Env): Promise<boolean> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const expected = await cookieToken(env.SITE_PASSWORD || "");
  return timingSafeEqual(cookies[COOKIE_NAME] || "", expected);
}

function requireToken(request: Request, env: Env): boolean {
  const auth = request.headers.get("Authorization") || "";
  const m = auth.match(/^Bearer\s+(.+)$/i);
  const token = m?.[1]?.trim() || "";
  if (!env.STATUS_TOKEN) return false;
  return timingSafeEqual(token, env.STATUS_TOKEN);
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
}

async function getStub(env: Env): Promise<DurableObjectStub> {
  const id = env.OFFICE_STATE.idFromName("office-v8g");
  return env.OFFICE_STATE.get(id);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Cron heartbeat path is not used here; scheduled() handles it.

    if (path === "/api/login" && request.method === "POST") {
      let body: { password?: string } = {};
      try {
        body = (await request.json()) as { password?: string };
      } catch {
        return json({ error: "ungültiger Body" }, 400);
      }
      if (!env.SITE_PASSWORD || !timingSafeEqual(body.password || "", env.SITE_PASSWORD)) {
        return json({ error: "Falsches Passwort" }, 401);
      }
      const token = await cookieToken(env.SITE_PASSWORD);
      const secure = url.protocol === "https:" ? "; Secure" : "";
      return json(
        { ok: true },
        200,
        {
          "Set-Cookie": `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_MAX_AGE}${secure}`,
        }
      );
    }

    if (path === "/api/logout" && request.method === "POST") {
      return json(
        { ok: true },
        200,
        {
          "Set-Cookie": `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
        }
      );
    }

    if (path === "/api/session" && request.method === "GET") {
      const ok = await isAuthed(request, env);
      return json({ authenticated: ok });
    }

    if (path === "/api/status" && request.method === "POST") {
      if (!requireToken(request, env)) return json({ error: "Unauthorized" }, 401);
      try {
        const stub = await getStub(env);
        const raw = (await request.json()) as { agent?: string; state?: string; text?: string };
        if (!raw.agent || !raw.state) {
          return json({ error: "agent und state erforderlich" }, 400);
        }
        // Normalize in the Worker so new display-name aliases apply even if the
        // Durable Object isolate is still on a previous code revision.
        const bodyText = JSON.stringify({
          agent: normalizeAgentName(String(raw.agent)),
          state: raw.state,
          text: raw.text ?? "",
        });
        return stub.fetch(new Request("https://do/status", { method: "POST", body: bodyText, headers: { "content-type": "application/json" } }));
      } catch {
        return json({ error: "ungültiger Body" }, 400);
      }
    }

    if (path === "/api/usage" && request.method === "POST") {
      if (!requireToken(request, env)) return json({ error: "Unauthorized" }, 401);
      try {
        const stub = await getStub(env);
        const bodyText = await request.text();
        JSON.parse(bodyText);
        return stub.fetch(new Request("https://do/usage", { method: "POST", body: bodyText, headers: { "content-type": "application/json" } }));
      } catch {
        return json({ error: "ungültiger Body" }, 400);
      }
    }

    if (path === "/api/state" && request.method === "GET") {
      if (!(await isAuthed(request, env))) return json({ error: "Unauthorized" }, 401);
      const stub = await getStub(env);
      const res = await stub.fetch(new Request("https://do/snapshot"));
      return new Response(res.body, {
        status: res.status,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    // Static assets (login page + app) – assets binding handles SPA fallback
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Assets nicht gebunden", { status: 500 });
  },

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    const stub = await getStub(env);
    ctx.waitUntil(stub.fetch(new Request("https://do/heartbeat", { method: "POST" })));
  },
} satisfies ExportedHandler<Env>;
