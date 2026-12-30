// 書き出し済みの dist/ に、声の層（src/speech.js）を重ね、定型文の音声を先に作っておく
const fs = require("fs"), path = require("path"), vm = require("vm");
const { TENANTS, config, cacheKey, synthesize } = require("./lib/tts.js");
const PHRASES = require("./lib/phrases.json");
const AB = PHRASES.ab;
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error("speech: 差し込み位置が見つかりません: " + a); return s.replace(a, () => b); };
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8");
const NOTE = "AIの声をつくるため、返答の文章（お話しになったお名前や番号を含みます）を音声合成サービスへ送る場合があります。";

async function pregenerate(tenant, dist, env = process.env) {
  const c = config(tenant, env); if (!c) return {};
  const ext = c.type === "audio/wav" ? "wav" : "mp3", store = path.join(__dirname, "node_modules/.cache/tts"), out = path.join(dist, "voice"), map = {};
  fs.mkdirSync(store, { recursive: true }); fs.mkdirSync(out, { recursive: true });
  let budget = Number(env.TTS_BUILD_CHARS || 6000), made = 0;
  for (const text of PHRASES[tenant]) {
    const name = `${cacheKey(c, text)}.${ext}`, file = path.join(store, name);
    if (!fs.existsSync(file)) {
      if ((budget -= text.length) < 0) { console.warn("speech: 事前生成の上限に達しました"); break; }
      // 一件目から失敗するなら設定の誤り。公開は止めず、ブラウザの音声で動かす
      try { fs.writeFileSync(file, await synthesize(c, text, env)); made++; } catch (e) { console.warn(`speech: 事前生成に失敗 (${c.provider} ${e.status || e.name})`); break; }
    }
    fs.copyFileSync(file, path.join(out, name)); map[text] = `/voice/${name}`;
  }
  console.log(`speech: ${tenant} 定型文 ${Object.keys(map).length}/${PHRASES[tenant].length} 件（新規 ${made} 件）`);
  return map;
}
async function build(dist = "dist", env = process.env) {
  const js = read("src/speech.js"), done = {};
  for (const f of ["index.html", "izakaya/index.html", "suido/index.html"]) {
    const file = path.join(dist, f); if (!fs.existsSync(file)) continue;
    let h = fs.readFileSync(file, "utf8");
    const tenant = h.includes("会話の進行（水道修理）") ? "suido" : h.includes("会話の進行（居酒屋）") ? "izakaya" : null; if (!tenant) continue;
    const cloud = !!config(tenant, env), clips = done[tenant] || (done[tenant] = await pregenerate(tenant, dist, env));
    const code = js.replace("@@TENANT@@", tenant).replace("@@CLIPS@@", () => JSON.stringify(clips)).replace("@@CLOUD@@", String(cloud));
    const tag = '</script>\n<script src="/mic.js"></script>';
    h = once(h, tag, code + tag);
    if (cloud) h = once(h, "実在の個人情報は入力しないでください。", NOTE + "実在の個人情報は入力しないでください。");
    new vm.Script(h.match(/<script>([\s\S]*?)<\/script>/)[1]);
    fs.writeFileSync(file, h);
    // 聞き比べのページ（業種ごと）
    const ab = path.join(path.dirname(file), "voice-ab"), items = AB.map(([text, key]) => ({ text, key }));
    const shape = js.slice(js.indexOf("/*SHAPE"), js.indexOf("/*END*/"));
    fs.mkdirSync(ab, { recursive: true });
    fs.writeFileSync(path.join(ab, "index.html"), once(once(once(read("src/voice-ab.html"), "@@SHAPE@@", shape), "@@LINES@@", JSON.stringify({ rate: TENANTS[tenant].speed, items, scenes: PHRASES.scenes[tenant] })), "@@CLIPS@@", JSON.stringify(clips)));
  }
  if (!Object.keys(done).length) throw new Error("speech: 対象のページがありません");
  const mic = path.join(dist, "mic.js");
  if (!fs.existsSync(mic)) throw new Error("speech: mic.js がありません");
  fs.writeFileSync(mic, read("src/listen.js"));
}
module.exports = { build };
if (require.main === module) build().catch((e) => { console.error(e); process.exit(1); });
