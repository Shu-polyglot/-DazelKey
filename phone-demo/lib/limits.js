// 回数と文字数の上限。サーバーが複数に分かれても効くよう、Vercel の Runtime Cache に数を置く
const local = new Map();
const memory = {
  async get(k) { const v = local.get(k); return v && v.until > Date.now() ? v.n : undefined; },
  async set(k, n, { ttl }) { if (local.size > 5000) local.clear(); local.set(k, { n, until: Date.now() + ttl * 1000 }); },
};
function shared() {
  const ctx = globalThis[Symbol.for("@vercel/request-context")]?.get?.();
  if (!ctx?.cache && !process.env.RUNTIME_CACHE_ENDPOINT) return null;
  return require("@vercel/functions").getCache({ namespace: "tts-limit" });
}
const cap = (name, fallback) => { const n = Number(process.env[name]); return process.env[name] && n >= 0 ? n : fallback; };

/* 使ってよければ null、だめなら理由を返す。先に数えてから生成する（失敗した分も数える＝多めに数える） */
let queue = Promise.resolve(); // 同時に届いた分を数え漏らさないよう、一件ずつ数える
const reserve = (...a) => (queue = queue.then(() => count(...a)));
async function count(ip, chars, store = shared()) {
  if (!store) { if (process.env.VERCEL_ENV) return "counter"; store = memory; } // 数えられないときは生成しない
  const now = new Date(), day = `day:${now.toISOString().slice(0, 10)}`, month = `month:${now.toISOString().slice(0, 7)}`, minute = `ip:${ip}:${Math.floor(now / 60000)}`;
  try {
    const [m, d, mo] = (await Promise.all([minute, day, month].map((k) => store.get(k)))).map((x) => Number(x) || 0);
    if (m >= cap("TTS_RATE_PER_MINUTE", 30)) return "rate";
    if (d + chars > cap("TTS_DAILY_CHARS", 2500) || mo + chars > cap("TTS_MONTHLY_CHARS", 70000)) return "budget";
    await Promise.all([store.set(minute, m + 1, { ttl: 120 }), store.set(day, d + chars, { ttl: 90000 }), store.set(month, mo + chars, { ttl: 2764800 })]);
    return null;
  } catch (e) { return "counter"; }
}
module.exports = { reserve, memory };
