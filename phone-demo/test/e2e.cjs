// 本物の Chromium で両デモを通しで動かす：mock音声・API失敗・キーなし・割り込み・マイク（認識は偽物）
const http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), assert = require("assert"), { chromium } = require("playwright");
const { build } = require("../speech-build.js"), handler = require("../api/tts.js");
const fx = path.join(__dirname, "fixtures"), types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".wav": "audio/wav" };
async function site(env) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "dist-"));
  for (const t of ["izakaya", "suido"]) { fs.mkdirSync(path.join(dist, t)); fs.copyFileSync(path.join(fx, t + ".html"), path.join(dist, t, "index.html")); }
  fs.copyFileSync(path.join(fx, "mic.js"), path.join(dist, "mic.js")); await build(dist, env);
  const s = { api: [], clips: 0, broken: false, dist };
  s.server = http.createServer((q, r) => {
    const u = new URL(q.url, "http://x");
    if (u.pathname === "/api/tts") { let b = ""; q.on("data", (d) => (b += d)); q.on("end", () => { s.api.push(JSON.parse(b)); if (s.broken) { r.statusCode = 502; return r.end(); } q.body = b; handler(q, r); }); return; }
    let f = path.join(dist, u.pathname); if (u.pathname.endsWith("/")) f += "index.html";
    if (u.pathname.startsWith("/voice/")) s.clips++;
    fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream"); r.end(d); });
  });
  await new Promise((k) => s.server.listen(0, k)); s.url = `http://localhost:${s.server.address().port}`; return s;
}
const init = () => {
  window.__local = []; window.__max = 0; let live = 0;
  const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.__clips = (window.__clips || 0) + 1; live++; window.__max = Math.max(window.__max, live); this.addEventListener("ended", () => live--); return st.apply(this, a); };
  let cur = null; const fake = { getVoices: () => [{ name: "Eddy (日本語)", lang: "ja-JP", voiceURI: "eloquence" }, { name: "Google 日本語", lang: "ja-JP", voiceURI: "g" }], cancel() { const c = cur; cur = null; if (c) { clearTimeout(c.t); c.u.onerror && c.u.onerror({ error: "canceled" }); } }, speak(u) { if (!u.text) return; window.__local.push([u.text, u.voice && u.voice.name]); u.onstart && u.onstart(); cur = { u, t: setTimeout(() => { cur = null; u.onend && u.onend(); }, 150 + u.text.length * 6) }; } };
  Object.defineProperty(window, "speechSynthesis", { value: fake }); window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  window.__said = []; window.__rec = 0;
  window.webkitSpeechRecognition = window.SpeechRecognition = function () { this.start = () => { window.__rec++; setTimeout(() => { this.onstart && this.onstart(); const t = window.__barge || !S.part ? window.__said.shift() : undefined; setTimeout(() => { if (this.dead) return; if (t) this.onresult && this.onresult({ results: [[{ transcript: t }]] }); this.onend && this.onend(); }, 200); }, 20); }; this.abort = () => { this.dead = true; }; };
};
(async () => {
  const mock = { TTS_PROVIDER: "mock" }; Object.assign(process.env, mock, { TTS_RATE_PER_MINUTE: "999", TTS_DAILY_CHARS: "99999" }); console.log = ((l) => (...a) => /"tts"/.test(a[0]) || l(...a))(console.log);
  const [on, off, down] = await Promise.all([site(mock), site({}), site(mock)]); down.broken = true;
  const br = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const open = async (s, t, vp = { width: 390, height: 844 }) => { const c = await br.newContext({ viewport: vp }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); await p.route(/\.(webp|png|css)$/, (r) => r.abort()); await p.addInitScript(init); await p.goto(`${s.url}/${t}/`); return p; };
  const end = (p) => p.waitForSelector("#again", { timeout: 110000 }), look = (p) => p.evaluate(() => ({ clips: window.__clips || 0, max: window.__max, local: window.__local }));
  const jobs = [];
  const run = (name, f) => jobs.push(f().then(() => console.log("ok  ", name), (e) => { console.log("FAIL", name, e.message); process.exitCode = 1; }));
  for (const t of ["izakaya", "suido"]) {
    run(`${t}: クラウド音声だけで最後まで、二重再生なし`, async () => { const p = await open(on, t); await p.click('[data-s="reserve"]'); await end(p); const r = await look(p); assert.ok(r.clips > 20); assert.equal(r.local.length, 0); assert.equal(r.max, 1); assert.deepEqual(p.errs, []); });
    run(`${t}: API が落ちても、途中からブラウザ音声で完了`, async () => { const p = await open(down, t); await p.click('[data-s="reserve"]'); await end(p); const r = await look(p); assert.ok(r.clips > 0 && r.local.length > 5); assert.ok(r.local.every((x) => x[1] === "Google 日本語")); assert.deepEqual(p.errs, []); });
    run(`${t}: キーなしはブラウザ音声だけ、API を呼ばない`, async () => { const p = await open(off, t); await p.click('[data-s="reserve"]'); await end(p); const r = await look(p); assert.equal(r.clips, 0); assert.ok(r.local.length > 20); assert.equal(off.api.length, 0); assert.deepEqual(p.errs, []); });
  }
  run("マイク：話し終えると聞き取り、会話が進む", async () => { const p = await open(on, "izakaya"); await p.evaluate(() => { window.__said = ["予約をお願いします", "再来週の水曜の19時に2人です"]; }); await p.click("#free"); await p.waitForFunction(() => /2名様/.test(document.getElementById("log").textContent) && window.__rec >= 3, null, { timeout: 40000 }); assert.deepEqual(p.errs, []); });
  run("マイク：AI の発話中に切って入れ直すと、AI は黙って聞く側へ回る", async () => { const p = await open(on, "suido"); await p.click('#free'); await p.waitForFunction(() => window.__clips >= 1, null, { timeout: 9000 }); await p.click(".mic"); await p.click(".mic"); const n = await p.evaluate(() => window.__clips); await p.waitForFunction(() => window.__rec >= 1); await p.waitForTimeout(1200); assert.equal(await p.evaluate(() => window.__clips), n); assert.deepEqual(p.errs, []); });
  run("割り込み：復唱の途中で『やっぱり5人で』→ 止まって、そこだけ直す", async () => {
    const p = await open(on, "izakaya"); await p.evaluate(() => { window.__said = ["予約をお願いします", "1月13日の19時に4人です", "田中です", "090-3333-4444です"]; }); await p.click("#free");
    await p.waitForFunction(() => S && S.await === "confirm" && S.part && S.part.i === 1, null, { timeout: 60000 });
    await p.evaluate(() => { window.__barge = true; window.__said = ["やっぱり5人で"]; const t = performance.now(); const h = setInterval(() => { if (!S.part) { window.__cut = performance.now() - t; clearInterval(h); } }, 5); });
    await p.waitForFunction(() => S.slots.party === 5 && S.await === "confirm" && !S.part && !S.busy, null, { timeout: 20000 });
    const l = await p.evaluate(() => S.lines.at(-1)[1]); assert.match(l, /5名様/); assert.match(l, /お名前は田中様/); assert.ok(!l.includes("確認しますね。"), l); assert.ok(await p.evaluate(() => window.__max) === 1); assert.deepEqual(p.errs, []);
  });
  run("割り込み：相づちでは止まらない。物音で止まったら、その文から続ける", async () => {
    const p = await open(on, "suido"); await p.evaluate(() => { window.__said = []; }); await p.click("#free"); await p.waitForFunction(() => S && S.part && S.part.i === 0 && window.__clips >= 1, null, { timeout: 9000 });
    await p.evaluate(() => { window.__barge = true; window.__said = ["はい"]; hold(300); }); const n = await p.evaluate(() => window.__clips);
    await p.waitForFunction(() => !S.part && S.await === "purpose", null, { timeout: 15000 }); assert.equal(await p.evaluate(() => window.__clips), 4, "止まった一文だけ言い直す " + n); assert.deepEqual(p.errs, []);
  });
  run("割り込み：マイクに声が続くと、言葉になる前に再生が止まる", async () => {
    const p = await open(on, "suido"); await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { const d = AC.createMediaStreamDestination(), o = AC.createOscillator(), g = window.__voice = AC.createGain(); g.gain.value = 0; o.connect(g).connect(d); o.start(); return d.stream; }; }); await p.click("#free");
    await p.waitForFunction(() => window.__voice && S.part && playing, null, { timeout: 9000 });
    const ms = await p.evaluate(async () => { const t = performance.now(); window.__voice.gain.value = 0.3; while (!S.hold && performance.now() - t < 3000) await new Promise((r) => setTimeout(r, 5)); window.__voice.gain.value = 0; return [performance.now() - t, !!playing]; });
    assert.ok(ms[0] < 900 && !ms[1], ms.join()); console.log("声の開始から停止まで(ms):", Math.round(ms[0])); await p.waitForFunction(() => !S.part, null, { timeout: 15000 }); assert.deepEqual(p.errs, []);
  });
  run("応答の速さ：相づちは 0.2〜0.4 秒台で返る", async () => {
    const p = await open(on, "izakaya"); await p.click("#free"); await p.waitForFunction(() => S && S.live && !S.part && !S.busy, null, { timeout: 15000 });
    const v = await p.evaluate(async () => { const out = []; for (const x of ["予約をお願いします", "1月13日です", "19時です", "4人です"]) { const n = window.__clips, t = performance.now(); hear(x); while (window.__clips === n) await new Promise((r) => setTimeout(r, 4)); out.push(Math.round(performance.now() - t)); while (S.part || S.busy) await new Promise((r) => setTimeout(r, 20)); } return out; });
    console.log("返事までの時間(ms):", v.join(" ")); assert.ok(v.every((x) => x >= 195 && x < 700), v.join()); assert.deepEqual(p.errs, []);
  });
  run("電話を切ると音が止まり、遅れた音声は鳴らない", async () => { const p = await open(on, "izakaya"); await p.click('[data-s="reserve"]'); await p.waitForFunction(() => window.__clips >= 2); await p.click("#hang"); const n = await p.evaluate(() => window.__clips); await p.waitForTimeout(2500); assert.equal(await p.evaluate(() => window.__clips), n); await end(p); assert.deepEqual(p.errs, []); });
  run("聞き比べページ", async () => { const p = await open(on, "izakaya/voice-ab"); assert.equal(await p.locator("#scenes section").count(), 5); assert.equal(await p.locator("#list section").count(), 4); assert.equal(await p.locator("button:disabled").count(), 0); await p.locator("#scenes button").nth(0).click(); await p.waitForFunction(() => window.__clips === 3 && !document.querySelector(".on"), null, { timeout: 15000 }); await p.locator("#scenes button").nth(1).click(); await p.waitForFunction(() => window.__clips === 6 && !document.querySelector(".on"), null, { timeout: 15000 }); await p.locator("#list button").nth(1).click(); await p.waitForFunction(() => window.__local.length >= 1); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(p.errs, []); });
  await Promise.all(jobs);
  assert.ok(on.api.length && on.api.every((b) => Object.keys(b).join() === "text,tenant,intent")); console.log("動的な文の例:", [...new Set(on.api.map((b) => b.text))].slice(0, 12)); console.log("APIへ送った字数 / 通話:", on.api.reduce((a, b) => a + b.text.length, 0));
  await br.close(); for (const s of [on, off, down]) { s.server.close(); fs.rmSync(s.dist, { recursive: true }); } process.exit();
})();
