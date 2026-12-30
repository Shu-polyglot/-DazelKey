// 音声合成の提供元を差し替える層。キーと提供元の指定はサーバーの環境変数だけで行う
const crypto = require("crypto");

const TENANTS = {
  izakaya: { style: "friendly", speed: 1.06, careful: 1.03 },
  suido: { style: "calm", speed: 0.98, careful: 0.95 },
};
const INTENTS = ["greeting", "question", "acknowledgement", "empathy", "confirmation", "closing", "answer"];
const MAX_CHARS = 300;

/* 日時・番号・住所と最終確認は、ゆっくりはっきり。最後の復唱では項目の間も空ける（タグは Chirp 3 HD だけが解釈する） */
const CAREFUL = /\d月|\d時|\d+名様|ゼロ|丁目|号室|お名前は.+様。|お間違いない/;
function tune(c, text) {
  const speed = CAREFUL.test(text) ? c.careful || c.speed : c.speed;
  const markup = c.provider === "google" && /Chirp3-HD/.test(c.voice) && /\d(日|曜日).*、.*\d名様。$/.test(text) ? text.replace(/、/g, "、[pause short]") : null;
  return { ...c, speed, markup };
}

const mp3 = async (url, headers, body) => {
  const r = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw Object.assign(new Error(`provider ${r.status}`), { status: r.status });
  return r;
};
const json = { "Content-Type": "application/json" };
const xml = (s) => s.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

// voices は試聴前の仮の声。決まったら TTS_VOICE_IZAKAYA / TTS_VOICE_SUIDO で上書きする
const PROVIDERS = {
  google: {
    keys: ["GOOGLE_TTS_API_KEY"],
    model: "chirp3-hd",
    voices: { izakaya: "ja-JP-Chirp3-HD-Leda", suido: "ja-JP-Chirp3-HD-Kore" },
    async synthesize({ text, markup, voice, speed, env }) {
      const r = await mp3("https://texttospeech.googleapis.com/v1/text:synthesize", { ...json, "X-Goog-Api-Key": env.GOOGLE_TTS_API_KEY },
        JSON.stringify({ input: markup ? { markup } : { text }, voice: { languageCode: "ja-JP", name: voice }, audioConfig: { audioEncoding: "MP3", speakingRate: speed } }));
      return Buffer.from((await r.json()).audioContent, "base64");
    },
  },
  elevenlabs: {
    keys: ["ELEVENLABS_API_KEY"],
    paidPlan: true,
    model: "eleven_flash_v2_5",
    voices: {},
    async synthesize({ text, voice, speed, model, env }) {
      const r = await mp3(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, { ...json, "xi-api-key": env.ELEVENLABS_API_KEY },
        JSON.stringify({ text, model_id: model, language_code: "ja", voice_settings: { stability: 0.5, similarity_boost: 0.75, speed } }));
      return Buffer.from(await r.arrayBuffer());
    },
  },
  cartesia: {
    keys: ["CARTESIA_API_KEY"],
    paidPlan: true,
    model: "sonic-3.5",
    voices: {},
    async synthesize({ text, voice, speed, model, env }) {
      const r = await mp3("https://api.cartesia.ai/tts/bytes", { ...json, Authorization: `Bearer ${env.CARTESIA_API_KEY}`, "Cartesia-Version": "2026-08-14" },
        JSON.stringify({ model_id: model, transcript: text, voice: { mode: "id", id: voice }, language: "ja", generation_config: { speed }, output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 } }));
      return Buffer.from(await r.arrayBuffer());
    },
  },
  azure: {
    keys: ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"],
    model: "neural",
    voices: { izakaya: "ja-JP-NanamiNeural", suido: "ja-JP-NanamiNeural" },
    async synthesize({ text, voice, speed, env }) {
      const r = await mp3(`https://${env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
        { "Content-Type": "application/ssml+xml", "Ocp-Apim-Subscription-Key": env.AZURE_SPEECH_KEY, "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3", "User-Agent": "phone-demo" },
        `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="${xml(voice)}"><prosody rate="${Math.round((speed - 1) * 100)}%">${xml(text)}</prosody></voice></speak>`);
      return Buffer.from(await r.arrayBuffer());
    },
  },
  // 配線の確認用。声ではなく短い無音に近い音を返す。本番では選べない
  mock: {
    keys: [],
    model: "mock",
    type: "audio/wav",
    voices: { izakaya: "mock", suido: "mock" },
    async synthesize({ text }) {
      const rate = 8000, n = Math.round(rate * Math.min(3, 0.15 + text.length * 0.03)), b = Buffer.alloc(44 + n * 2);
      b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
      b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40);
      for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i * 0.17) * 1500), 44 + i * 2);
      return b;
    },
  },
};

/* 使える設定がそろっているときだけ返す。欠けていれば null（＝ブラウザの音声で動く） */
function config(tenant, env = process.env) {
  const p = Object.hasOwn(PROVIDERS, env.TTS_PROVIDER || "") && PROVIDERS[env.TTS_PROVIDER];
  if (!p || env.TTS_ENABLED === "false" || !Object.hasOwn(TENANTS, tenant)) return null;
  if (env.TTS_PROVIDER === "mock" && env.VERCEL_ENV === "production") return null;
  // 無料枠に商用ライセンスがない提供元は、有料プランだと明示されるまで動かさない
  if (p.paidPlan && env.TTS_COMMERCIAL_LICENSE !== "true") return null;
  if (p.keys.some((k) => !env[k])) return null;
  if (env.AZURE_SPEECH_REGION && !/^[a-z0-9]+$/.test(env.AZURE_SPEECH_REGION)) return null;
  const voice = env[`TTS_VOICE_${tenant.toUpperCase()}`] || p.voices[tenant];
  if (!voice) return null;
  return { provider: env.TTS_PROVIDER, model: env.TTS_MODEL || p.model, voice, speed: TENANTS[tenant].speed, careful: TENANTS[tenant].careful, type: p.type || "audio/mpeg" };
}
const cacheKey = (c, text) => { const x = tune(c, text); return crypto.createHash("sha256").update(JSON.stringify([c.provider, c.model, c.voice, x.speed, x.markup || text])).digest("hex").slice(0, 32); };
const synthesize = (c, text, env = process.env) => PROVIDERS[c.provider].synthesize({ ...tune(c, text), text, env });

module.exports = { TENANTS, INTENTS, MAX_CHARS, PROVIDERS, config, tune, cacheKey, synthesize };
