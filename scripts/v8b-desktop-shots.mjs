import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const base = process.env.OFFICE_URL || "http://127.0.0.1:8787";
const password = process.env.SITE_PASSWORD;
if (!password) {
  console.error("SITE_PASSWORD fehlt");
  process.exit(1);
}
const shots = path.resolve(__dirname, "../shots");
await mkdir(shots, { recursive: true });

async function ensureApp(page, url) {
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  if (!(await page.locator("#app:not(.hidden)").count())) {
    if (await page.locator("#password").count()) {
      await page.fill("#password", password);
      await page.click('button[type="submit"]');
      await page.waitForSelector("#app:not(.hidden)", { timeout: 20000 });
    }
  }
  await page.waitForTimeout(5000);
}

const browser = await chromium.launch({ headless: true });

async function shotFull(name, url) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await ensureApp(page, url);
  const brand = await page.locator(".brand").innerText();
  console.log(name, "brand=", JSON.stringify(brand));
  await page.screenshot({ path: path.join(shots, name), fullPage: false });
  console.log("wrote", name);
  await context.close();
}

await shotFull("v8b-1920x1100.png", base + "/");
await shotFull("v8b-1920x1100-sim.png", base + "/?simulate=1");

// Closeup: crop stage card at higher scale, or clip to canvas
{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1100 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await ensureApp(page, base + "/?simulate=1");
  const box = await page.locator(".stage-card").boundingBox();
  console.log("stage-card", box);
  if (box) {
    // Focus on the desk modules (upper/middle of stage) — leave lounge a bit
    const clip = {
      x: Math.max(0, box.x + box.width * 0.02),
      y: Math.max(0, box.y + box.height * 0.08),
      width: Math.min(box.width * 0.96, 1920 - box.x),
      height: Math.min(box.height * 0.72, 1100 - box.y),
    };
    await page.screenshot({ path: path.join(shots, "v8b-closeup.png"), clip });
    console.log("wrote v8b-closeup.png clip", clip);
  }
  await context.close();
}

await browser.close();
console.log("done");
