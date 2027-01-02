// Records docs/demo.gif from the running demo (run `npm run preview:demo` first; needs ffmpeg).
// Usage: node scripts/demo-gif.mjs [url] [out.gif] [width]
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:4173/bot-office/";
const out = process.argv[3] || "docs/demo.gif";
const width = Number(process.argv[4] || 1200);
const DURATION_MS = 9500;

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.addInitScript(() => localStorage.setItem("bot-office-daylight", "day"));
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector("#app:not(.hidden)");
await page.waitForTimeout(1500);

async function setStatus(agent, state, text) {
  await page.selectOption("#demo-agent", agent);
  await page.selectOption("#demo-state", state);
  await page.fill("#demo-text", text);
  await page.click("#demo-form button[type=submit]");
}

const dir = mkdtempSync(join(tmpdir(), "bot-office-gif-"));
const frames = [];
const cdp = await page.context().newCDPSession(page);
cdp.on("Page.screencastFrame", async (f) => {
  frames.push({ t: f.metadata.timestamp, data: f.data });
  await cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 85, everyNthFrame: 1 });

const start = Date.now();
const script = [
  [300, "Entwicklung", "working", "Writing tests"],
  [1500, "Jarvis", "waiting", "Waiting for approval"],
  [2700, "Netzwerk", "error", "Checking the connection"],
  [3900, "Recherche", "pause", "Coffee break"],
  [5600, "Netzwerk", "working", "Connection restored"],
  [6600, "Jarvis", "working", "Planning the day"],
];
for (const [at, agent, state, text] of script) {
  await page.waitForTimeout(Math.max(0, at - (Date.now() - start)));
  await setStatus(agent, state, text);
}
await page.waitForTimeout(Math.max(0, 7200 - (Date.now() - start)));
await page.evaluate(() => {
  const pill = document.querySelector('.bot-pill[data-bot="Entwicklung"]');
  if (pill) pill.click();
});
await page.waitForTimeout(Math.max(0, DURATION_MS - (Date.now() - start)));
await cdp.send("Page.stopScreencast");
await browser.close();

if (frames.length < 5) throw new Error(`only ${frames.length} frames captured`);
frames.sort((a, b) => a.t - b.t);
const lines = [];
frames.forEach((f, i) => {
  const name = `f${String(i).padStart(4, "0")}.jpg`;
  writeFileSync(join(dir, name), Buffer.from(f.data, "base64"));
  const dur = i < frames.length - 1 ? frames[i + 1].t - f.t : 0.1;
  lines.push(`file '${name}'`, `duration ${Math.max(0.02, dur).toFixed(4)}`);
});
lines.push(`file 'f${String(frames.length - 1).padStart(4, "0")}.jpg'`);
writeFileSync(join(dir, "list.txt"), lines.join("\n"));
mkdirSync(join(out, ".."), { recursive: true });
const vf = `fps=12,scale=${width}:-1:flags=lanczos`;
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "concat",
  "-i",
  join(dir, "list.txt"),
  "-vf",
  `${vf},palettegen=max_colors=160:stats_mode=diff`,
  join(dir, "pal.png"),
]);
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "concat",
  "-i",
  join(dir, "list.txt"),
  "-i",
  join(dir, "pal.png"),
  "-lavfi",
  `${vf}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
  "-loop",
  "0",
  out,
]);
rmSync(dir, { recursive: true, force: true });
console.log(
  `wrote ${out}: ${frames.length} source frames, ${(statSync(out).size / 1024 / 1024).toFixed(2)} MB`,
);
