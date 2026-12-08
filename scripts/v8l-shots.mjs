import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const base = process.env.OFFICE_URL || "http://127.0.0.1:8787";
const password = process.env.SITE_PASSWORD;
if (!password) {
  console.error("SITE_PASSWORD fehlt");
  process.exit(1);
}

const host = new URL(base).hostname;
let ip = "";
try {
  const raw = execSync(
    `python3 -c "import json,urllib.request; r=urllib.request.Request('https://cloudflare-dns.com/dns-query?name=${host}&type=A',headers={'accept':'application/dns-json'}); print(json.load(urllib.request.urlopen(r))['Answer'][0]['data'])"`,
  )
    .toString()
    .trim();
  if (raw) ip = raw;
} catch {
  console.error("Could not resolve host via DoH");
  process.exit(1);
}
if (!ip) {
  console.error("Could not resolve host via DoH");
  process.exit(1);
}
console.log("resolver", host, "->", ip);

const outDir = path.resolve(__dirname, "../shots");
await mkdir(outDir, { recursive: true });
const overview = path.join(outDir, "v8l-platz-tausch.png");
const closeup = path.join(outDir, "v8l-platz-tausch-closeup.png");

const browser = await chromium.launch({
  headless: true,
  args: [`--host-resolver-rules=MAP ${host} ${ip}`],
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1100 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
await page.goto(base + "/", { waitUntil: "networkidle" });

if (await page.locator("#login:not(.hidden)").count()) {
  await page.fill("#password", password);
  await page.click('button[type="submit"]');
  await page.waitForSelector("#app:not(.hidden)", { timeout: 20000 });
}
await page.waitForTimeout(3500);
await page.screenshot({ path: overview, fullPage: false });
await page.screenshot({
  path: closeup,
  clip: { x: 280, y: 180, width: 1200, height: 780 },
});
console.log("wrote", overview);
console.log("wrote", closeup);
await browser.close();
