import { chromium, devices } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const shots = path.join(root, "shots");
await mkdir(shots, { recursive: true });

const base = process.env.OFFICE_URL || "http://127.0.0.1:8787";
const password = process.env.SITE_PASSWORD;
if (!password) {
  console.error("SITE_PASSWORD fehlt");
  process.exit(1);
}

async function login(page) {
  await page.goto(base + "/", { waitUntil: "networkidle" });
  // already authed?
  if (await page.locator("#app:not(.hidden)").count()) return;
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
  // wait for canvas paint
  await page.waitForTimeout(2500);
}

const browser = await chromium.launch({ headless: true });

// Desktop idle pair (1s apart) – prove no bob
{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await login(page);
  await page.screenshot({ path: path.join(shots, "desktop-idle-a.png"), fullPage: false });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(shots, "desktop-idle-b.png"), fullPage: false });
  await context.close();
}

// Desktop simulate
{
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(base + "/?simulate=1", { waitUntil: "networkidle" });
  if (await page.locator("#login:not(.hidden)").count()) {
    await page.fill("#password", password);
    await page.click('button[type="submit"]');
    await page.waitForSelector("#app:not(.hidden)");
  }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(shots, "desktop-simulate.png"), fullPage: false });
  await context.close();
}

// Mobile
{
  const iPhone = devices["iPhone 13"];
  const context = await browser.newContext({
    ...iPhone,
  });
  const page = await context.newPage();
  await login(page);
  await page.screenshot({ path: path.join(shots, "mobile-idle.png"), fullPage: false });
  await context.close();
}

await browser.close();
console.log("shots written to", shots);
