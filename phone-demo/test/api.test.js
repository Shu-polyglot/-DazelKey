const test = require("node:test"), assert = require("node:assert"), http = require("http");
const { config, tune, cacheKey, synthesize, PROVIDERS } = require("../lib/tts.js"), { reserve } = require("../lib/limits.js"), handler = require("../api/tts.js");
const KEYS = ["TTS_PROVIDER", "TTS_ENABLED", "TTS_DAILY_CHARS", "TTS_RATE_PER_MINUTE", "VERCEL_ENV", "GOOGLE_TTS_API_KEY"];
const env = (o = {}) => { KEYS.forEach((k) => delete process.env[k]); Object.assign(process.env, o); };
async function call(body, { method = "POST", origin = "https://demo.test", ip = "1.1.1.1" } = {}) {
  const h = {}, req = { method, headers: { host: "demo.test", origin, "x-real-ip": ip }, body }; let out;
  const res = { statusCode: 200, setHeader: (k, v) => (h[k.toLowerCase()] = v), end: (b) => (out = b) };
  await handler(req, res); return { status: res.statusCode, h, body: out };
}
const ok = { text: "はい、ご用意できます。", tenant: "izakaya", intent: "answer" };
test("入力の検証", async () => {
  env({ TTS_PROVIDER: "mock" });
  assert.equal((await call(ok)).status, 200);
  for (const b of [{ ...ok, tenant: "x" }, { ...ok, tenant: "__proto__" }, { ...ok, intent: "x" }, { ...ok, text: "あ".repeat(301) }, { ...ok, text: "" }, { ...ok, text: "hello" }, { ...ok, text: "見て https://a.test" }, { ...ok, text: "<b>はい</b>" }, { ...ok, text: 1 }, null, "{"]) assert.equal((await call(b)).status, 400, JSON.stringify(b));
  assert.equal((await call(ok, { origin: "https://evil.test" })).status, 403); assert.equal((await call(ok, { origin: "" })).status, 403);
  assert.equal((await call(ok, { method: "PUT" })).status, 405);
});
test("provider や url を渡しても無視する。キーは返らない", async () => {
  env({ TTS_PROVIDER: "mock", GOOGLE_TTS_API_KEY: "SECRET" });
  const r = await call({ ...ok, provider: "google", url: "https://evil.test", voice: "x" }); assert.equal(r.status, 200); assert.equal(r.h["content-type"], "audio/wav");
  const g = await call(null, { method: "GET" }); assert.deepEqual(JSON.parse(g.body), { enabled: true }); assert.ok(!JSON.stringify(r.h).includes("SECRET"));
});
test("定型文は再利用し、名前や番号の文は残さない", async () => {
  env({ TTS_PROVIDER: "mock" }); await call(ok); assert.equal((await call(ok)).h["x-tts-cache"], "hit");
  const p = { ...ok, text: "お名前は田中様。", intent: "confirmation" }; await call(p); const r = await call(p); assert.equal(r.h["x-tts-cache"], "miss"); assert.equal(r.h["cache-control"], "no-store");
});
test("止める設定・本番の mock・キー不足・上限", async () => {
  env({ TTS_PROVIDER: "mock", TTS_ENABLED: "false" }); assert.equal((await call(ok)).status, 503);
  env({ TTS_PROVIDER: "mock", VERCEL_ENV: "production" }); assert.equal((await call(ok)).status, 503);
  env({ TTS_PROVIDER: "google" }); assert.equal((await call(ok)).status, 503);
  env({ TTS_PROVIDER: "mock", TTS_DAILY_CHARS: "1" }); assert.equal((await call({ ...ok, text: "お名前は鈴木様。" })).status, 429);
  env({ TTS_PROVIDER: "mock", TTS_RATE_PER_MINUTE: "2" }); const s = []; for (let i = 0; i < 4; i++) s.push((await call({ ...ok, text: `お名前は佐藤${i}様。` }, { ip: "9.9.9.9" })).status); assert.deepEqual(s, [200, 200, 429, 429]);
  env({ TTS_PROVIDER: "mock", VERCEL_ENV: "preview" }); assert.equal((await call({ ...ok, text: "お名前は高橋様。" })).status, 503); // 共有の数が取れなければ生成しない
  env({ TTS_DAILY_CHARS: "25" }); const m = new Map(), slow = { get: async (k) => m.get(k), set: async (k, v) => { m.set(k, v); } }; assert.deepEqual(await Promise.all([1, 2, 3].map(() => reserve("p", 10, slow))), [null, null, "budget"]);
  const bad = { get: async () => { throw Error("x"); }, set: async () => {} }; env(); assert.equal(await reserve("a", 5, bad), "counter");
});
test("提供元の選択：商用ライセンスの確認、保存のキー", () => {
  const e = { TTS_PROVIDER: "elevenlabs", ELEVENLABS_API_KEY: "k", TTS_VOICE_IZAKAYA: "v" };
  assert.equal(config("izakaya", e), null); const c = config("izakaya", { ...e, TTS_COMMERCIAL_LICENSE: "true" }); assert.equal(c.voice, "v");
  assert.equal(config("izakaya", { TTS_PROVIDER: "constructor" }), null);
  for (const o of [{ provider: "x" }, { model: "x" }, { voice: "x" }, { speed: 2 }]) assert.notEqual(cacheKey(c, "あ"), cacheKey({ ...c, ...o }, "あ")); assert.notEqual(cacheKey(c, "あ"), cacheKey(c, "い"));
});
test("各社への要求の形（通信は偽物）", async () => {
  const real = global.fetch, seen = []; global.fetch = async (u, o) => { seen.push([u, o]); return new Response(u.includes("google") ? JSON.stringify({ audioContent: Buffer.from("AUDIO").toString("base64") }) : "AUDIO"); };
  try {
    const E = { GOOGLE_TTS_API_KEY: "g", ELEVENLABS_API_KEY: "e", CARTESIA_API_KEY: "c", AZURE_SPEECH_KEY: "a", AZURE_SPEECH_REGION: "japaneast", TTS_VOICE_SUIDO: "v1", TTS_COMMERCIAL_LICENSE: "true" };
    for (const p of ["google", "elevenlabs", "cartesia", "azure"]) { const x = { ...E, TTS_PROVIDER: p }; assert.equal((await synthesize(config("suido", x), "はい&。", x)).toString(), "AUDIO"); }
  } finally { global.fetch = real; }
  assert.equal(JSON.parse(seen[0][1].body).audioConfig.speakingRate, 0.98); assert.match(seen[1][0], /text-to-speech\/v1\?/); assert.equal(JSON.parse(seen[2][1].body).generation_config.speed, 0.98); assert.match(seen[3][1].body, /rate="-2%">はい&#38;。/);
  for (const [u] of seen) assert.ok(!/[?&]key=/.test(u));
  global.fetch = async () => new Response("no", { status: 429 }); try { await assert.rejects(PROVIDERS.google.synthesize({ text: "あ", voice: "v", speed: 1, env: {} })); } finally { global.fetch = real; }
});
test("話し方：日時と最終確認はゆっくり。間のタグは Chirp 3 HD の復唱だけ", () => {
  const g = config("izakaya", { TTS_PROVIDER: "google", GOOGLE_TTS_API_KEY: "k" }), s = config("suido", { TTS_PROVIDER: "google", GOOGLE_TTS_API_KEY: "k" });
  assert.equal(tune(g, "お電話ありがとうございます！").speed, 1.06); assert.equal(tune(g, "1月13日水曜日ですね。").speed, 1.03); assert.equal(tune(s, "ああ、それはお困りですね。").speed, 0.98); assert.equal(tune(s, "以上で、お間違いないでしょうか？").speed, 0.95);
  assert.equal(tune(g, "1月13日水曜日、夜7時から、4名様。").markup, "1月13日水曜日、[pause short]夜7時から、[pause short]4名様。"); assert.equal(tune(g, "1月13日水曜日、夜7時、4名様ですね。").markup, null);
  assert.equal(tune({ ...g, provider: "azure" }, "1月13日水曜日、夜7時から、4名様。").markup, null);
});
