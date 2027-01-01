// Opens a finished build (or the preview address) in Chromium, phone and computer size. usage: node Tools/check.cjs [url] [folder for pictures]
// Fails when the world does not start or does not move, when the page shows an error or any text, loads sound or photographs, or is wider than the screen. Needs Playwright.
const { chromium } = require("playwright"), [url = "http://localhost:8080", out = "."] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] }); let bad = 0;
  await Promise.all([["phone", 390, 844], ["computer", 1280, 760]].map(async ([name, width, height]) => {
    const c = await b.newContext({ viewport: { width, height }, isMobile: name === "phone", hasTouch: name === "phone", deviceScaleFactor: 2, locale: "ja-JP" }), p = await c.newPage(), errors = [], load = [], extra = []; let t = Date.now();
    p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("response", (r) => { const u = r.url().split("?")[0]; if (r.status() >= 400) errors.push(r.status() + " " + u); if (/\.(mp3|ogg|wav|jpe?g|webp|ttf|woff2?)$/.test(u)) extra.push(u); });
    const cdp = await c.newCDPSession(p); await cdp.send("Network.enable"); cdp.on("Network.loadingFinished", (e) => load.push(e.encodedDataLength));
    let ok = true; try { await p.goto(url); await p.waitForFunction(() => document.getElementById("game")?.style.opacity === "1", null, { timeout: 50000 }); } catch { ok = false; }
    t = Date.now() - t; const first = load.reduce((a, x) => a + x, 0), shots = []; for (let i = 0; i < 3; i++) { await p.waitForTimeout(i ? 9000 : 1500); shots.push(await p.screenshot({ path: `${out}/world-${name}-${i + 1}.png` })); } // the first picture is what a visitor sees without touching anything
    if (name === "phone") await p.touchscreen.tap(width / 2, height * 0.9); else await p.mouse.click(width / 2, height * 0.9); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/world-${name}-after-tap.png` });
    const moves = !shots[0].equals(shots[1]) && !shots[1].equals(shots[2]), wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), text = await p.evaluate(() => document.body.innerText.trim()), buttons = await p.evaluate(() => document.querySelectorAll("button,a,input,audio").length);
    if (!ok || errors.length || wide > 0 || text || buttons || extra.length || !moves) bad++; console.log(name, JSON.stringify({ started: ok, ms: t, downloadedMB: +(first / 1e6).toFixed(2), moves, wide, text, buttons, extra, errors: errors.slice(0, 8) }));
  })); await b.close(); process.exit(bad ? 1 : 0);
})();
