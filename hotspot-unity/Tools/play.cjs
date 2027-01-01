// Plays a real build in Chromium with taps, drags and flicks, following what the page announces to screen readers (#say).
// usage: node Tools/play.cjs [url] [people] [cpus] [phone|computer] [minutes] [folder for pictures]   SPEED=5 runs the clock faster while pages and computer turns are shown, never while cards or mini-games are played. Needs Playwright; CHANNEL=chrome uses the installed Chrome.
// Fails on a page error, when nothing new happens for two minutes, or when the trip does not start. Ending early because of the time limit is not a failure; it is printed.
const { chromium } = require("playwright"), [url = "http://localhost:8080", people = "1", cpus = "1", kind = "phone", minutes = "5", out = ""] = process.argv.slice(2);
(async () => {
  const phone = kind === "phone", W = phone ? 390 : 1280, H = phone ? 844 : 760, S = Math.min(W / 390, H / 720), tag = `${people}+${cpus}-${kind}`, t0 = Date.now(), end = t0 + minutes * 60000;
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ["--enable-unsafe-swiftshader"] }), c = await b.newContext({ viewport: { width: W, height: H }, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1, locale: "en-US" }), p = await c.newPage(), cdp = await c.newCDPSession(p), errors = [], seen = new Set(), count = { tap: 0, flick: 0, drag: 0, mini: 0, cards: 0 };
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); p.on("response", (r) => r.status() >= 400 && errors.push(r.status() + " " + r.url()));
  const wait = (ms) => p.waitForTimeout(ms), say = () => p.evaluate(() => document.getElementById("say")?.textContent || ""), shot = async (n) => { n = n.replace(/[^a-z0-9]+/gi, "-").slice(0, 40); if (out && !seen.has(n) && seen.size < 40) { seen.add(n); await p.screenshot({ path: `${out}/${tag}-${String(seen.size).padStart(2, "0")}-${n}.png` }); } };
  const finger = async (type, x, y) => phone ? cdp.send("Input.dispatchTouchEvent", { type: { down: "touchStart", move: "touchMove", up: "touchEnd" }[type], touchPoints: type === "up" ? [] : [{ x, y }] }) : type === "move" ? p.mouse.move(x, y) : type === "down" ? (await p.mouse.move(x, y), p.mouse.down()) : p.mouse.up();
  const tap = async (x, y) => { count.tap++; await finger("down", x, y); await wait(70); await finger("up", x, y); await wait(60); };
  const flick = async (x, y) => { count.flick++; await finger("down", x, y); for (let i = 1; i <= 5; i++) { await finger("move", x + 2 * i, y - 40 * i * H / 844); await wait(16); } await finger("up", x, y); await wait(60); };
  const drag = async (x, y) => { count.drag++; await finger("down", x, y); for (let i = 1; i <= 6; i++) { await finger("move", x + 5 * i, y + i); await wait(60); } await wait(300); await finger("up", x, y); };
  const SPEED = +(process.env.SPEED || 1), pace = (k) => p.evaluate((k) => window.hsPace(k), k);
  await p.addInitScript(() => { const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window); let k = 1, at = real(), now = at; const clock = () => { const r = real(); now += (r - at) * k; at = r; return now; }; performance.now = clock; window.requestAnimationFrame = (f) => raf(() => f(clock())); window.hsPace = (n) => { clock(); k = n; }; });
  await p.goto(url); await p.waitForFunction(() => document.getElementById("game")?.style.opacity === "1", null, { timeout: 60000 }); await wait(1500);
  const pip = (row, i) => tap(W / 2 - 175 * S + (72 + i * 70 + 31) * S, H - 252 * S + (58 + 56 * row + 21) * S); await pip(0, people - 1); await pip(1, +cpus); await wait(400); await shot("title"); await tap(W / 2, H - 252 * S + (58 + 112 + 30) * S);
  let last = "", since = Date.now(), log = [], won = false, started = false, n = 0, tried = false;
  while (Date.now() < end) {
    await wait(250); n++; const s = await say(); if (SPEED > 1) await pace(/^(Photo|Pick a|Play a|Which|Where|How far|Jump|Shop|[^.]+\. [^.]+\. )/.test(s) ? 1 : SPEED); if (s !== last) { last = s; since = Date.now(); tried = false; log.push(((Date.now() - t0) / 1000 | 0) + "s " + s); await wait(900); await shot(s); if (/ROUND|MINI|YOUR TURN|HOT SPOT/i.test(s)) started = true; }
    if (Date.now() - since > 120000) { errors.push("nothing new for two minutes after: " + s); await shot("stuck"); break; }
    if (/^WINNER/.test(s)) { won = true; await wait(9000); await shot("results"); break; }
    const x = W * (0.3 + Math.random() * 0.4), cardY = H * (H > W ? 0.8 : 0.78);
    if (/^Photo\?/.test(s)) await tap(W / 2 + 87 * S, H * 0.72 + 26 * S); // "Take it!"
    else if (/^Pick a mini-game/.test(s)) await tap(W / 2, H * 0.72 + 2 * S);
    else if (/^(Play a card|Which way|Where to|How far|Jump|Shop)/.test(s)) { if (!tried && n % 3 === 0) { // only before the first try: a card that was flicked just now may still be in the air
      await drag(x, cardY); if (await say() !== s) errors.push("a slow drag changed the turn: " + s); } tried = true; count.cards++; await shot("cards " + s); if (Math.random() < 0.5) await flick(x, cardY); else { await tap(x, cardY); await wait(500); await shot("lifted " + s); await tap(x, cardY); } if (/^(Jump|Shop)/.test(s) && n % 3 === 0) await tap(W / 2, H - 37 * S); await wait(500); }
    else if (/^[^.]+\. [^.]+\. /.test(s)) { if (Date.now() - since < 3000) { await tap(W / 2 + 61 * S, H - 82 * S); count.mini++; await wait(3500); } for (let i = 0; i < 4; i++) await tap(W / 2 + (Math.random() - 0.5) * 320 * S, H * (0.2 + Math.random() * 0.74)); await shot("mini " + s); if (Date.now() - since > 20000) await tap(W / 2 + 61 * S, H - 82 * S); }
    else { await tap(W / 2, H - 66 * S); if (n % 4 === 0) await tap(39 * S, 94 * S); } // "Next"; "faster" for the computer's turns
  }
  const gpu = await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), e = g?.getExtension("WEBGL_debug_renderer_info"); return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : "none"; });
  await pace(1); const fps = await p.evaluate(() => new Promise((r) => { let k = 0; const a = performance.now(), f = () => { k++; const d = performance.now() - a; d > 2000 ? r(Math.round(k / d * 1000)) : requestAnimationFrame(f); }; f(); })); if (!started) errors.push("the trip did not start");
  await shot("end"); console.log(tag, JSON.stringify({ started, finished: won, seconds: (Date.now() - t0) / 1000 | 0, rounds: log.filter((l) => /ROUND \d+/.test(l)).length, ...count, fps, gpu, errors: errors.slice(0, 8) })); if (out) require("fs").writeFileSync(`${out}/${tag}.txt`, log.join("\n")); await b.close(); process.exit(errors.length ? 1 : 0);
})();
