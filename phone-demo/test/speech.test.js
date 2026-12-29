const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { page, dialogs, D } = require("./harness.js"), { phrases } = require("../scripts/phrases.js"), PHRASES = require("../lib/phrases.json");
const core = (t) => t.replace(/^(?:(?:はい、ありがとうございます|ありがとうございます|はい|かしこまりました|なるほど)。|はい、(?=[^。]*ですね。))+/, "").replace("お困りですよね", "お困りですね");
const all = (t, who, p) => [...dialogs[t](D[t][who]), ...["reserve", "avail", "hours"].map((n) => p.scenario(n))];

for (const t of ["izakaya", "suido"]) for (const who of ["A", "B"]) test(`${t}/${who}: 聞き取り・予約の状態は、声の層の前後で同じ。文の違いは相槌だけ`, () => {
  const a = page(t, false), b = page(t);
  for (const d of all(t, who, a)) {
    a.start(); b.start();
    for (const x of d) {
      const o = a.turn(x), n = b.turn(x), s = (p) => { const q = p.state(); return JSON.stringify([q.await, q.intent, q.slots, q.done, q.ended, q.misses, q.topics, p.run("pending.map(x=>[x.title,x.big,x.rows])")]); };
      assert.equal(s(b), s(a), x); assert.equal(core(n), core(o), x);
    }
  }
});
for (const t of ["izakaya", "suido"]) test(`${t}: 質問は一回に一つ、相槌は続けて同じにならない`, () => {
  const p = page(t);
  for (const d of all(t, "A", p)) {
    p.start(); let last = "";
    for (const x of d) {
      const r = p.turn(x); assert.ok(r.length); p.run("0");
      assert.ok(r.match(/[^。]+。?/g).filter((y) => p.run(`ASK.test(${JSON.stringify(y)})`)).length <= 1, r);
      const k = (r.match(/^(はい、ありがとうございます|ありがとうございます|なるほど|かしこまりました|はい)。/) || [])[1] || "", st = p.state();
      if (k && k === last && !st.done && !st.ended) assert.ok(r === k + "。", `${last} → ${r}`);
      last = k;
    }
  }
});
test("読み：番号・固有名詞・曜日・金額。元のデータは変えない", () => {
  const p = page("izakaya"), c = (t) => p.run(`cloudText(${JSON.stringify(t)})`);
  assert.equal(c("お電話は090-0000-0000。"), "お電話はゼロきゅうゼロ、ゼロゼロゼロゼロ、ゼロゼロゼロゼロ。");
  assert.equal(c("とまり凪、AI受付です。"), "とまりなぎ、エーアイ受付です。");
  assert.equal(c("1月15日（金）の夜7時"), "1月15日金曜日の夜7時"); assert.equal(c("4,000円から"), "4000円から"); assert.equal(c("合っていますか。"), "合っていますか？");
  assert.equal(p.run('yomi("1月5日の夕方6時半、3名様ですね。")'), "いちがつ いつかの ゆうがた ろくじはん、さんめい様ですね。");
  assert.equal(p.run('soften("承知いたしました。お伺いしてもよろしいでしょうか。")'), "承知しました。教えていただけますか。");
});
test("間：種類ごとの幅に収まり、一律ではない", () => {
  const p = page("izakaya"), want = { ack: [150, 350], question: [250, 450], confirm: [300, 500], complex: [400, 800] };
  for (const k in want) { const v = Array.from({ length: 200 }, () => p.run(`pause("${k}")`)); assert.ok(Math.min(...v) >= want[k][0] && Math.max(...v) <= want[k][1] && new Set(v).size > 20); }
  p.start(); const kind = (a, b) => p.run(`restKind(${JSON.stringify(a)},${JSON.stringify(b)})`);
  assert.equal(kind("はい、ありがとうございます。", "何名様ですか。"), "ack"); assert.equal(kind("4名様ですね。", "お名前をお願いします。"), "confirm"); assert.equal(kind("お席を確認しますね。", "はい、ご用意できます。"), "complex");
});
test("定型文の一覧が最新で、お客様の情報を含まない", () => {
  for (const t of ["izakaya", "suido"]) {
    assert.deepEqual([...PHRASES[t]].sort(), [...phrases(t)].sort());
    for (const x of PHRASES[t]) { assert.ok(!/田中|鈴木|佐藤|みずべ町|さくら町|ゼロ.*ゼロ/.test(x), x); assert.ok(x.length <= 60, x); }
  }
});
test("組み込み：キーなしではクラウドを使わず、mock では定型文が全部そろう", async () => {
  const { build } = require("../speech-build.js");
  for (const env of [{}, { TTS_PROVIDER: "mock" }]) {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), "dist-")), fx = path.join(__dirname, "fixtures");
    for (const t of ["izakaya", "suido"]) { fs.mkdirSync(path.join(dist, t)); fs.copyFileSync(path.join(fx, t + ".html"), path.join(dist, t, "index.html")); }
    fs.copyFileSync(path.join(fx, "mic.js"), path.join(dist, "mic.js"));
    await build(dist, env);
    const h = fs.readFileSync(path.join(dist, "suido/index.html"), "utf8");
    assert.equal(h.includes("CLOUD=true"), !!env.TTS_PROVIDER); assert.equal(h.includes("音声合成サービスへ送る"), !!env.TTS_PROVIDER); assert.ok(!h.includes("@@"));
    if (env.TTS_PROVIDER) assert.equal(new Set(fs.readdirSync(path.join(dist, "voice"))).size, new Set([...PHRASES.izakaya.map((x) => "i" + x), ...PHRASES.suido.map((x) => "s" + x)]).size);
    assert.match(fs.readFileSync(path.join(dist, "mic.js"), "utf8"), /yieldTurn\(\);set\(true\)/);
    fs.rmSync(dist, { recursive: true });
  }
});
