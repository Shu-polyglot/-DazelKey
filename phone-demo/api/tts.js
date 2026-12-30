// POST /api/tts {text, tenant, intent} → 音声。GET は動作状況だけ（キーも提供元の名前も返さない）
const { TENANTS, INTENTS, MAX_CHARS, config, tune, cacheKey, synthesize } = require("../lib/tts.js");
const { reserve } = require("../lib/limits.js");
const PHRASES = require("../lib/phrases.json");

const fixed = Object.fromEntries(Object.keys(TENANTS).map((t) => [t, new Set(PHRASES[t])]));
const clips = new Map(); // 定型文だけ。名前や番号を含みうる文は入れない

module.exports = async function handler(req, res) {
  const t0 = Date.now();
  res.setHeader("Cache-Control", "no-store");
  const fail = (code, error) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify({ error })); };
  if (req.method === "GET") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify({ enabled: Object.keys(TENANTS).some((t) => config(t)) })); }
  if (req.method !== "POST") return fail(405, "method");
  let host = ""; try { host = new URL(req.headers.origin).host; } catch (e) {}
  if (!host || host !== req.headers.host) return fail(403, "origin");
  let b; try { b = req.body; if (typeof b === "string") b = JSON.parse(b); } catch (e) { return fail(400, "json"); }
  if (!b || typeof b !== "object") return fail(400, "json");
  const { text, tenant, intent } = b;
  if (typeof tenant !== "string" || !Object.hasOwn(TENANTS, tenant)) return fail(400, "tenant");
  if (!INTENTS.includes(intent)) return fail(400, "intent");
  if (typeof text !== "string" || !text.trim() || text.length > MAX_CHARS || /[\u0000-\u001f<>]|https?:/.test(text) || !/[ぁ-んァ-ヶ一-龠]/.test(text)) return fail(400, "text");
  const c = config(tenant);
  if (!c) return fail(503, "disabled");

  const key = cacheKey(c, text), keep = fixed[tenant].has(text);
  let audio = keep && clips.get(key), hit = !!audio;
  if (!audio) {
    const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "local").split(",")[0].trim();
    const no = await reserve(ip, (tune(c, text).markup || text).length);
    if (no) { console.log(JSON.stringify({ tts: no, tenant, intent, chars: text.length })); return fail(no === "counter" ? 503 : 429, no); }
    try { audio = await synthesize(c, text); if (!audio.length) throw new Error("empty"); }
    catch (e) { console.error(JSON.stringify({ tts: "failed", provider: c.provider, status: e.status || e.name, tenant, ms: Date.now() - t0 })); return fail(502, "provider"); }
    if (keep) clips.set(key, audio);
  }
  const ms = Date.now() - t0;
  console.log(JSON.stringify({ tts: "ok", provider: c.provider, tenant, intent, chars: text.length, hit, ms })); // 本文は記録しない
  res.setHeader("Content-Type", c.type); res.setHeader("Server-Timing", `tts;dur=${ms}`); res.setHeader("X-TTS-Cache", hit ? "hit" : "miss");
  res.end(audio);
};
