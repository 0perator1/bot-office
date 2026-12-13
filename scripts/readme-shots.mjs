// Screenshots for the README, taken from the built demo (run `npm run preview:demo` first).
// Usage: node scripts/readme-shots.mjs [url] [outDir]   (default outDir: docs/screenshots)
// PNGs are written at 2x; compress them (e.g. to WebP, quality ~85) before committing.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:4173/bot-office/";
const outDir = process.argv[3] || "docs/screenshots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function setStatus(page, agent, state, text) {
  await page.selectOption("#demo-agent", agent);
  await page.selectOption("#demo-state", state);
  await page.fill("#demo-text", text);
  await page.click("#demo-form button[type=submit]");
}

async function open(viewport, theme) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2 });
  await page.addInitScript((t) => localStorage.setItem("bot-office-daylight", t), theme);
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector("#app:not(.hidden)");
  await page.waitForTimeout(1500);
  return page;
}

async function scenario(page) {
  await setStatus(page, "Entwicklung", "working", "Writing tests");
  await setStatus(page, "Jarvis", "waiting", "Waiting for approval");
  await setStatus(page, "Recherche", "pause", "Coffee break");
  await setStatus(page, "Netzwerk", "error", "Checking the connection");
  await page.waitForTimeout(6000); // let the bots walk to their spots
}

for (const [name, viewport, theme] of [
  ["desktop-day", { width: 1280, height: 800 }, "day"],
  ["desktop-night", { width: 1280, height: 800 }, "night"],
  ["mobile-day", { width: 390, height: 844 }, "day"],
]) {
  const page = await open(viewport, theme);
  if (name === "mobile-day") await page.click("#demo-panel summary"); // collapsed by default on phones
  await scenario(page);
  if (name === "mobile-day") await page.click("#demo-panel summary");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log("wrote", `${outDir}/${name}.png`);
  await page.close();
}
await browser.close();
