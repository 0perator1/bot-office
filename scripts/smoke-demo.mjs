// Headless smoke check for the static demo (run `npm run preview:demo` first).
// Usage: node scripts/smoke-demo.mjs [url]
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:4173/bot-office/";
const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
await page.waitForTimeout(2500);
const size = await page.$eval("#office", (c) => ({ w: c.width, h: c.height }));
const counts = (await page.textContent("#counts"))?.trim();
await browser.close();
if (errors.length || !size.w || !size.h) {
  console.error("Smoke check failed", { size, errors });
  process.exit(1);
}
console.log("Smoke check ok", { canvas: size, counts });
