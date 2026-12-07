import { chromium, devices } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const base = process.env.OFFICE_URL || "http://127.0.0.1:8787";
const password = process.env.SITE_PASSWORD;
if (!password) { console.error("SITE_PASSWORD fehlt"); process.exit(1); }
const shots = path.resolve(__dirname, "../shots");
await mkdir(shots, { recursive: true });

async function ensureApp(page, url) {
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  const needLogin = await page.locator("#login:not(.hidden), #password").count();
  const appVisible = await page.locator("#app:not(.hidden)").count();
  if (!appVisible) {
    if (await page.locator("#password").count()) {
      await page.fill("#password", password);
      await page.click('button[type="submit"]');
      await page.waitForSelector("#app:not(.hidden)", { timeout: 20000 });
    }
  }
  await page.waitForTimeout(3500);
}

const browser = await chromium.launch({ headless: true });

async function shot(name, { w, h, url = base + "/", mobile = false, night = false }) {
  let context;
  if (mobile) {
    const iPhone = devices["iPhone 13"];
    context = await browser.newContext({ ...iPhone });
  } else {
    context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  }
  const page = await context.newPage();
  await ensureApp(page, url);
  if (night) {
    const btn = page.locator('[data-light="nacht"]');
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(1500);
    } else {
      console.warn("nacht button missing");
    }
  }
  // Force a day mode for non-night if currently night from "jetzt"
  if (!night) {
    const btn = page.locator('[data-light="tag"]');
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(800);
    }
  }
  const out = path.join(shots, name);
  await page.screenshot({ path: out, fullPage: false });
  console.log("wrote", out);
  await context.close();
}

await shot("v7-1920x1100.png", { w: 1920, h: 1100 });
await shot("v7-1920x1100-sim.png", { w: 1920, h: 1100, url: base + "/?simulate=1" });
await shot("v7-night.png", { w: 1920, h: 1100, night: true });
await shot("v7-mobile.png", { w: 390, h: 844, mobile: true });

await browser.close();
console.log("done");
