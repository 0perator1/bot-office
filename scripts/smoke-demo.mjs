// Headless smoke check for the static demo (run `npm run preview:demo` first).
// Usage: node scripts/smoke-demo.mjs [url] [screenshotDir]
// Checks desktop and mobile (390x844): rendering, the demo control panel (status change, text input,
// auto-demo toggle, reset) and the day/night toggle. Optionally writes screenshots.
import { mkdirSync } from "node:fs";
import { chromium, webkit } from "playwright";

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
const failures = [];
const check = (vp, cond, what) => {
  if (!cond) failures.push(`${vp}: ${what}`);
};

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  page.on("pageerror", (e) => errors.push(`${vp.name}: ${e}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${vp.name}: ${m.text()}`));
  await page.addInitScript(() => localStorage.setItem("bot-office-daylight", "day"));
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
  await page.waitForTimeout(2000);

  const size = await page.$eval("#office", (c) => ({ w: c.width, h: c.height }));
  check(vp.name, size.w > 0 && size.h > 0, "canvas has no size");

  // Language toggle: English by default, switch to German and back
  const DE_RE =
    /Plant|Prüft|Koordiniert|Druckt|Wechselt|Spielt|Übergabe|Skizziert|Rendert|Bereitet|Verbindungscheck|Kaffeepause|Freigabe|kurze Pause|Liest|Sucht|Vergleicht|Schreibt|Sortiert|Markiert|Schaut|Behebt/;
  const readUi = () =>
    page.evaluate(() => ({
      htmlLang: document.documentElement.lang,
      langBtn: document.getElementById("btn-lang").textContent.trim(),
      langLabel: document.getElementById("btn-lang").getAttribute("aria-label"),
      summary: document.querySelector("#demo-panel summary").textContent.trim(),
      counts: document.getElementById("counts").textContent.trim(),
      theme: document.getElementById("btn-theme").textContent.trim(),
      pill: document.getElementById("live-pill").textContent.trim(),
      stored: localStorage.getItem("bot-office-lang"),
      bubbles: [...document.querySelectorAll(".bot-bubble")]
        .filter((e) => !e.classList.contains("hidden") && e.offsetParent !== null)
        .map((e) => e.textContent.trim()),
    }));
  const en = await readUi();
  check(vp.name, en.htmlLang === "en" && en.langBtn === "DE", `default lang ${en.htmlLang}/${en.langBtn}`);
  check(
    vp.name,
    en.summary === "Try the demo controls" && en.theme === "Night",
    `EN texts: ${en.summary}/${en.theme}`,
  );
  check(vp.name, /working/.test(en.counts) && /idle/.test(en.counts), `EN counts: ${en.counts}`);
  check(vp.name, /^DEMO · simulated/.test(en.pill), `EN pill: ${en.pill}`);
  check(
    vp.name,
    en.bubbles.length > 0 && !en.bubbles.some((b) => DE_RE.test(b)),
    `EN bubbles: ${en.bubbles.join(" | ")}`,
  );
  await page.click("#btn-lang");
  await page.waitForTimeout(1200);
  const de = await readUi();
  check(
    vp.name,
    de.htmlLang === "de" && de.langBtn === "EN" && de.stored === "de",
    `DE lang ${de.htmlLang}/${de.langBtn}/${de.stored}`,
  );
  check(
    vp.name,
    de.summary === "Demo-Steuerung ausprobieren" && de.theme === "Nacht",
    `DE texts: ${de.summary}/${de.theme}`,
  );
  check(vp.name, /arbeiten/.test(de.counts) && /frei/.test(de.counts), `DE counts: ${de.counts}`);
  check(
    vp.name,
    de.bubbles.some((b) => DE_RE.test(b)),
    `DE bubbles: ${de.bubbles.join(" | ")}`,
  );
  await page.click("#btn-lang");
  await page.waitForTimeout(1200);
  const back = await readUi();
  check(
    vp.name,
    back.htmlLang === "en" && back.stored === "en" && back.summary === "Try the demo controls",
    "toggle back to EN failed",
  );

  // Demo panel: visible, collapsed on mobile so it does not cover the scene
  const panelOpen = await page.$eval("#demo-panel", (d) => d.open);
  check(vp.name, panelOpen === (vp.name === "desktop"), `panel default open=${panelOpen}`);
  if (!panelOpen) await page.click("#demo-panel summary");
  const canvasBox = await page.locator("#office").boundingBox();
  const panelBox = await page.locator("#demo-panel").boundingBox();
  const overlaps =
    panelBox.x < canvasBox.x + canvasBox.width &&
    panelBox.x + panelBox.width > canvasBox.x &&
    panelBox.y < canvasBox.y + canvasBox.height &&
    panelBox.y + panelBox.height > canvasBox.y;
  check(vp.name, !overlaps, "demo panel overlaps the 3D scene");

  // Manual status change + text input (auto-demo is paused by a manual change)
  await page.selectOption("#demo-agent", "Entwicklung");
  await page.selectOption("#demo-state", "error");
  await page.fill("#demo-text", "Prüft Build " + "x".repeat(200));
  await page.click("#demo-form button[type=submit]");
  await page.waitForTimeout(1500);
  const bot = await page.evaluate(() => {
    const b = window.__botOffice.bots.get("Entwicklung");
    return { state: b.state, text: b.text };
  });
  check(vp.name, bot.state === "error", `bot state is ${bot.state}`);
  check(
    vp.name,
    bot.text.startsWith("Prüft Build") && bot.text.length === 120,
    `bot text length ${bot.text.length}`,
  );
  const msg = (await page.textContent("#demo-msg"))?.trim();
  check(vp.name, msg.includes("Entwicklung") && msg.includes("Error"), `message: ${msg}`);
  const autoLabel = (await page.textContent("#demo-auto"))?.trim();
  check(vp.name, autoLabel === "Start auto-demo", `auto label: ${autoLabel}`);
  const counts = (await page.textContent("#counts"))?.trim();
  check(vp.name, /1 error/.test(counts), `counts: ${counts}`);
  if (outDir) await page.screenshot({ path: `${outDir}/${vp.name}-day.png` });

  // Every active bot shows its speech bubble (no 2-bubble limit)
  for (const [agent, state, text] of [
    ["Jarvis", "waiting", "Wartet auf Freigabe"],
    ["Recherche", "pause", "Kaffeepause"],
    ["Netzwerk", "error", "Verbindung prüfen"],
  ]) {
    await page.selectOption("#demo-agent", agent);
    await page.selectOption("#demo-state", state);
    await page.fill("#demo-text", text);
    await page.click("#demo-form button[type=submit]");
  }
  await page.waitForTimeout(2500);
  const bubbles = await page.evaluate(() =>
    [...document.querySelectorAll(".bot-bubble")]
      .filter((e) => !e.classList.contains("hidden") && e.offsetParent !== null)
      .map((e) => e.textContent.trim()),
  );
  for (const text of ["Prüft Build", "Wartet auf Freigabe", "Kaffeepause", "Verbindung prüfen"]) {
    check(
      vp.name,
      bubbles.some((b) => b.startsWith(text)),
      `bubble "${text}" missing, visible: ${bubbles.join(" | ")}`,
    );
  }

  // Keyboard reachability of the controls
  await page.focus("#demo-agent");
  await page.keyboard.press("Tab");
  const focusedId = await page.evaluate(() => document.activeElement?.id);
  check(vp.name, focusedId === "demo-state", `Tab from agent select goes to ${focusedId}`);

  // Auto-demo on, then reset
  await page.click("#demo-auto");
  await page.waitForTimeout(800);
  check(vp.name, (await page.getAttribute("#demo-auto", "aria-pressed")) === "true", "auto-demo not active");
  await page.click("#demo-reset");
  await page.waitForTimeout(1200);
  const afterReset = await page.evaluate(() => window.__botOffice.bots.get("Entwicklung").state);
  check(vp.name, afterReset === "idle", `state after reset: ${afterReset}`);

  // 3D labels follow the language (EN default -> DE -> EN)
  const labels = () => page.$eval("#office", (c) => c.dataset.sceneLabels || "");
  const labelsEn = await labels();
  check(vp.name, /OFFICE/.test(labelsEn) && /KITCHEN/.test(labelsEn), `EN scene labels: ${labelsEn}`);
  await page.click("#btn-lang");
  await page.waitForTimeout(300);
  const labelsDe = await labels();
  check(
    vp.name,
    /BÜRO/.test(labelsDe) && /KÜCHE/.test(labelsDe) && !/KITCHEN/.test(labelsDe),
    `DE scene labels: ${labelsDe}`,
  );
  check(vp.name, new URL(page.url()).searchParams.get("lang") === "de", `URL after toggle: ${page.url()}`);
  await page.click("#btn-lang");
  await page.waitForTimeout(300);
  check(vp.name, /OFFICE/.test(await labels()), "scene labels did not switch back to EN");

  // Activity feed fills up from status changes (demo simulator)
  await page.waitForFunction(() => document.querySelectorAll("#activity-list li").length >= 2, null, {
    timeout: 15000,
  });
  const feed = await page.evaluate(() => ({
    rows: document.querySelectorAll("#activity-list li").length,
    live: document.getElementById("activity-list").getAttribute("aria-live"),
    title: document.getElementById("activity-title").textContent.trim(),
    firstTime: document.querySelector("#activity-list li time")?.textContent,
  }));
  check(vp.name, feed.rows >= 2 && feed.rows <= 8, `feed rows: ${feed.rows}`);
  check(
    vp.name,
    feed.live === "polite" && feed.title === "Recent activity",
    `feed a11y/title: ${JSON.stringify(feed)}`,
  );
  check(vp.name, /^\d{2}:\d{2}:\d{2}$/.test(feed.firstTime || ""), `feed time: ${feed.firstTime}`);

  // Daily timeline panel + H shortcut
  if (vp.name === "mobile") await page.click("#timeline summary");
  const tl = await page.evaluate(() => ({
    rows: document.querySelectorAll("#timeline-list .timeline-row").length,
    segs: document.querySelectorAll("#timeline-list .timeline-seg").length,
    open: document.getElementById("timeline").open,
  }));
  check(vp.name, tl.rows >= 8 && tl.segs >= tl.rows, `timeline: ${JSON.stringify(tl)}`);
  await page.keyboard.press("h");
  const tlAfterH = await page.$eval("#timeline", (d) => d.open);
  check(vp.name, tlAfterH !== tl.open, `H shortcut did not toggle timeline (${tl.open} -> ${tlAfterH})`);
  await page.keyboard.press("h");

  // Bot detail card: open via pill click, verify content, close via Escape & X button
  const firstPill = page.locator(".bot-pill").first();
  await firstPill.click();
  await page.waitForTimeout(500);
  const detail = await page.evaluate(() => ({
    hidden: document.getElementById("bot-detail").classList.contains("hidden"),
    roleAttr: document.getElementById("bot-detail").getAttribute("role"),
    name: document.getElementById("bot-detail-name").textContent.trim(),
    dept: document.getElementById("bot-detail-role").textContent.trim(),
    state: document.getElementById("bot-detail-state").textContent.trim(),
    segs: document.querySelectorAll("#bot-detail-track .timeline-seg").length,
  }));
  check(
    vp.name,
    !detail.hidden &&
      detail.roleAttr === "dialog" &&
      detail.name.length > 0 &&
      detail.dept.length > 0 &&
      detail.segs >= 1,
    `bot detail open: ${JSON.stringify(detail)}`,
  );
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  const closedEsc = await page.$eval("#bot-detail", (el) => el.classList.contains("hidden"));
  check(vp.name, closedEsc, "Escape did not close bot detail card");
  await firstPill.click();
  await page.waitForTimeout(250);
  await page.click("#btn-bot-detail-close");
  await page.waitForTimeout(250);
  const closedBtn = await page.$eval("#bot-detail", (el) => el.classList.contains("hidden"));
  check(vp.name, closedBtn, "Close button did not close bot detail card");

  // Day/night
  const before = await page.getAttribute("body", "data-daylight");
  await page.click("#btn-theme");
  await page.waitForTimeout(800);
  const after = await page.getAttribute("body", "data-daylight");
  check(vp.name, before === "day" && after === "night", `theme ${before} -> ${after}`);
  if (outDir) await page.screenshot({ path: `${outDir}/${vp.name}-night.png` });
  // Shareable link: ?lang=de&theme=night opens German + night directly (other params stay)
  {
    const shared = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    shared.on("pageerror", (e) => errors.push(`${vp.name} shared: ${e.stack}`));
    const sep = url.includes("?") ? "&" : "?";
    await shared.goto(`${url}${sep}lang=de&theme=night&simulate=1`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    await shared.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
    await shared.waitForTimeout(1000);
    const s = await shared.evaluate(() => ({
      lang: document.documentElement.lang,
      theme: document.body.dataset.daylight,
      themeBtn: document.getElementById("btn-theme").textContent.trim(),
      labels: document.getElementById("office").dataset.sceneLabels,
    }));
    check(vp.name, s.lang === "de" && s.theme === "night", `shared link: ${JSON.stringify(s)}`);
    check(
      vp.name,
      s.themeBtn === "Tag" && /BÜRO/.test(s.labels || ""),
      `shared link UI: ${JSON.stringify(s)}`,
    );
    await shared.click("#btn-theme");
    const kept = new URL(shared.url()).searchParams;
    check(
      vp.name,
      kept.get("simulate") === "1" && kept.get("theme") === "day" && kept.get("lang") === "de",
      `URL params: ${shared.url()}`,
    );
    await shared.close();
  }
  console.log(`${vp.name}: done`, { canvas: size, counts, theme: `${before} -> ${after}` });
  await page.close();
}
// Reduced motion (e.g. Windows "Animation effects" off): name pills and speech bubbles must stay
// inside the scene. Checked in Chromium and WebKit, desktop and mobile, without URL parameters.
for (const [bname, bt] of [
  ["chromium", chromium],
  ["webkit", webkit],
]) {
  let rb;
  try {
    rb = await bt.launch(
      bname === "chromium"
        ? { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
        : {},
    );
  } catch (e) {
    failures.push(`${bname}: cannot launch (${String(e).split("\n")[0]})`);
    continue;
  }
  for (const vp of [
    { name: "desktop", opts: { viewport: { width: 1280, height: 800 } } },
    { name: "mobile", opts: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ]) {
    const label = `${bname}-${vp.name}-reduced-motion`;
    for (const rm of ["reduce", "no-preference"]) {
      const ctx = await rb.newContext({ ...vp.opts, reducedMotion: rm });
      const page = await ctx.newPage();
      page.on("pageerror", (e) => errors.push(`${label}: ${e}`));
      await page.addInitScript(() => localStorage.setItem("bot-office-daylight", "night"));
      await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
      await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
      let res = { visible: 0, pills: 0 };
      for (let i = 0; i < 16 && res.visible < 1; i++) {
        await page.waitForTimeout(500);
        res = await page.evaluate(() => {
          const cv = document.getElementById("office").getBoundingClientRect();
          const inside = (r) => {
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            return (
              r.width > 0 &&
              r.height > 0 &&
              cx >= cv.left &&
              cx <= cv.right &&
              cy >= cv.top &&
              cy <= cv.bottom
            );
          };
          const visible = [...document.querySelectorAll(".bot-bubble:not(.hidden)")].filter((b) => {
            const cs = getComputedStyle(b);
            const ov = b.closest(".bot-overlay");
            return (
              cs.display !== "none" &&
              cs.visibility !== "hidden" &&
              Number(cs.opacity) > 0 &&
              (!ov || Number(getComputedStyle(ov).opacity) > 0) &&
              inside(b.getBoundingClientRect())
            );
          }).length;
          const pills = [...document.querySelectorAll(".bot-pill")].filter((x) =>
            inside(x.getBoundingClientRect()),
          ).length;
          return { visible, pills };
        });
      }
      check(`${label} (${rm})`, res.visible >= 1, `no speech bubble visible inside the scene within 8 s`);
      check(`${label} (${rm})`, res.pills >= 5, `only ${res.pills} name pills inside the scene`);
      // Open bot detail card and verify camera pan respects prefers-reduced-motion
      await page.evaluate(() => {
        const pill = document.querySelector(".bot-pill");
        if (pill) pill.click();
      });
      await page.waitForTimeout(450);
      const dm = await page.evaluate(() => ({
        open: !document.getElementById("bot-detail").classList.contains("hidden"),
        segs: document.querySelectorAll("#bot-detail-track .timeline-seg").length,
        tlRows: document.querySelectorAll("#timeline-list .timeline-row").length,
        zoom: window.__botOffice?.office?.camera?.zoom ?? 1,
      }));
      check(
        `${label} (${rm})`,
        dm.open && dm.segs >= 1 && dm.tlRows >= 8,
        `detail/timeline: ${JSON.stringify(dm)}`,
      );
      if (rm === "reduce") {
        check(
          `${label} (${rm})`,
          Math.abs(dm.zoom - 1) < 0.01,
          `camera zoomed under reduced motion: ${dm.zoom}`,
        );
      } else {
        check(`${label} (${rm})`, dm.zoom > 1.05, `camera did not zoom in: ${dm.zoom}`);
      }
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      const dmClosed = await page.$eval("#bot-detail", (el) => el.classList.contains("hidden"));
      check(`${label} (${rm})`, dmClosed, "detail card did not close on Escape");
      if (outDir && rm === "reduce") await page.screenshot({ path: `${outDir}/${label}.png` });
      console.log(`${label} (${rm}):`, res);
      await ctx.close();
    }
  }
  await rb.close();
}
// Status icons must not depend on fonts: no emoji / symbol glyphs in the activity feed or bot pills,
// and one status dot per activity entry.
for (const [bname, bt] of [
  ["chromium", chromium],
  ["webkit", webkit],
]) {
  const ib = await bt.launch(
    bname === "chromium"
      ? { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
      : {},
  );
  const page = await ib.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (e) => errors.push(`${bname} icons: ${e}`));
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector("#app:not(.hidden)", { timeout: 15000 });
  await page.waitForFunction(() => document.querySelectorAll("#activity-list li").length >= 2, null, {
    timeout: 15000,
  });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const symbol =
      /[\p{Extended_Pictographic}\p{So}\u2190-\u21FF\u2300-\u23FF\u25A0-\u25FF\u2600-\u27BF\u2B00-\u2BFF]/u;
    const items = [...document.querySelectorAll("#activity-list li")];
    return {
      entries: items.length,
      dots: items.filter(
        (li) => li.querySelectorAll(".act-bot > .status-dot[aria-hidden='true']").length === 1,
      ).length,
      feedSymbols: symbol.test(document.getElementById("activity-list").textContent),
      pillSymbols: [...document.querySelectorAll(".bot-pill .ico")].some((x) => symbol.test(x.textContent)),
      pillSvg: [...document.querySelectorAll(".bot-pill .ico")].filter((x) => x.querySelector("svg")).length,
      pills: document.querySelectorAll(".bot-pill .ico").length,
    };
  });
  check(`${bname} icons`, r.entries >= 2 && r.dots === r.entries, `status dots ${r.dots}/${r.entries}`);
  check(`${bname} icons`, !r.feedSymbols, "activity feed contains emoji or symbol glyphs");
  check(
    `${bname} icons`,
    !r.pillSymbols && r.pills > 0 && r.pillSvg === r.pills,
    `pill icons: ${JSON.stringify(r)}`,
  );
  console.log(`${bname} icons:`, r);
  await ib.close();
}
await browser.close();
if (errors.length || failures.length) {
  console.error("Smoke check failed", { failures, errors });
  process.exit(1);
}
console.log("Smoke check ok");
