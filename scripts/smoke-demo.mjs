// Headless smoke check for the static demo (run `npm run preview:demo` first).
// Usage: node scripts/smoke-demo.mjs [url] [screenshotDir]
// Checks desktop and mobile (390x844) viewports, toggles night mode and writes screenshots.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:4173/bot-office/";
const outDir = process.argv[3] || "";
if (outDir) mkdirSync(outDir, { recursive: true });

const viewports = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
];
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
let failed = false;

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  page.on("pageerror", (e) => errors.push(`${vp.name}: ${e}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${vp.name}: ${m.text()}`));
  await page.addInitScript(() => localStorage.setItem("bot-office-daylight", "day"));
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
  await page.waitForTimeout(2500);
  const size = await page.$eval("#office", (c) => ({ w: c.width, h: c.height }));
  const counts = (await page.textContent("#counts"))?.trim();
  if (outDir) await page.screenshot({ path: `${outDir}/${vp.name}-day.png` });
  const before = await page.getAttribute("body", "data-daylight");
  await page.click("#btn-theme");
  await page.waitForTimeout(800);
  const after = await page.getAttribute("body", "data-daylight");
  if (outDir) await page.screenshot({ path: `${outDir}/${vp.name}-night.png` });
  const ok = size.w > 0 && size.h > 0 && before === "day" && after === "night";
  if (!ok) failed = true;
  console.log(`${vp.name}: ${ok ? "ok" : "FAILED"}`, {
    canvas: size,
    counts,
    theme: `${before} -> ${after}`,
  });
  await page.close();
}
await browser.close();
if (errors.length || failed) {
  console.error("Smoke check failed", errors);
  process.exit(1);
}
console.log("Smoke check ok");
