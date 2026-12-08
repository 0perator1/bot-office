import { chromium, devices } from "playwright";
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
  await page.waitForTimeout(4500);
}

const browser = await chromium.launch({ headless: true });

async function shot(name, { w, h, url = base + "/", mobile = false }) {
  const context = mobile
    ? await browser.newContext({
        ...devices["iPhone 13"],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      })
    : await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await ensureApp(page, url);
  // Log stage size for mobile
  if (mobile) {
    const box = await page.locator(".stage-card").boundingBox();
    console.log(name, "stage-card", box);
  }
  await page.screenshot({ path: path.join(shots, name), fullPage: false });
  console.log("wrote", name);
  await context.close();
}

await shot("v8b-mobile.png", { w: 390, h: 844, mobile: true });
await shot("v8b-mobile-sim.png", { w: 390, h: 844, mobile: true, url: base + "/?simulate=1" });
await shot("v8b-1920x1100-sim.png", { w: 1920, h: 1100, url: base + "/?simulate=1" });
await browser.close();
console.log("done");
