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
const overview = path.join(outDir, "v8k-sekretariat-entwicklung.png");
const closeup = path.join(outDir, "v8k-sekretariat-entwicklung-closeup.png");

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

// close-up of the front-right modules (SEKRETARIAT / ENTWICKLUNG)
// In the 1920x1100 isometric view they sit in the lower-right of the room,
// roughly the lower-middle of the canvas. We'll crop after seeing the overview
// if needed; take a second slightly tighter shot of the room's front-right.
await page.screenshot({
  path: closeup,
  clip: { x: 700, y: 420, width: 900, height: 620 },
});

console.log("wrote", overview);
console.log("wrote", closeup);
await browser.close();
