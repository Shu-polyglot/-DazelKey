// Opens a finished build (or the preview address) in Chromium, phone and computer size. usage: node Tools/check.cjs [url] [folder for pictures]
// Fails when the game does not start, when the page shows an error, or when it is wider than the screen. Needs Playwright.
const { chromium } = require("playwright"), [url = "http://localhost:8080", out = "."] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] }); let bad = 0;
  await Promise.all([["phone", 390, 844], ["computer", 1280, 760]].map(async ([name, width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, isMobile: name === "phone", hasTouch: name === "phone", deviceScaleFactor: 1 }), p = await c.newPage(), errors = [], load = []; let t = Date.now();
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("response", async (r) => { if (r.status() >= 400) errors.push(r.status() + " " + r.url()); });
    const cdp = await c.newCDPSession(p); await cdp.send("Network.enable"); cdp.on("Network.loadingFinished", (e) => load.push(e.encodedDataLength));
    let ok = true; try { await p.goto(url); await p.waitForFunction(() => document.getElementById("game")?.style.opacity === "1", null, { timeout: 50000 }); } catch { ok = false; }
    t = Date.now() - t; const first = load.reduce((a, x) => a + x, 0); await p.waitForTimeout(ok ? 3000 : 0); await p.screenshot({ path: `${out}/unity-${name}.png` });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), oops = await p.evaluate(() => document.getElementById("oops")?.textContent || "");
    if (!ok || errors.length || wide > 0 || oops) bad++; console.log(name, JSON.stringify({ started: ok, ms: t, downloadedMB: +(first / 1e6).toFixed(2), wide, oops, errors: errors.slice(0, 8) }));
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
