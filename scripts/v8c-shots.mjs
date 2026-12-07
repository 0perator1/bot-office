import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const base = process.env.OFFICE_URL || "http://127.0.0.1:8787";
const password = process.env.SITE_PASSWORD;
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

{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1100 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await ensureApp(page, base + "/");
  await page.screenshot({ path: path.join(shots, "v8c-1920x1100.png"), fullPage: false });
  console.log("wrote v8c-1920x1100.png");
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1920, height: 1100 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await ensureApp(page, base + "/?simulate=1");
  const box = await page.locator(".stage-card").boundingBox();
  // Kitchen is front-right of office (viewer right / lower-right of diamond)
  // Crop right-lower portion of stage
  if (box) {
    const clip = {
      x: box.x + box.width * 0.52,
      y: box.y + box.height * 0.28,
      width: box.width * 0.46,
      height: box.height * 0.55,
    };
    await page.screenshot({ path: path.join(shots, "v8c-kitchen.png"), clip });
    console.log("wrote v8c-kitchen.png", clip);
  }
  // also full sim for reference if useful
  await page.screenshot({ path: path.join(shots, "v8c-1920x1100-sim.png"), fullPage: false });
  console.log("wrote v8c-1920x1100-sim.png");
  await context.close();
}

await browser.close();
console.log("done");
