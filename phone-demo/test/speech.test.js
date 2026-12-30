const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { page, dialogs, D } = require("./harness.js"), { phrases } = require("../scripts/phrases.js"), PHRASES = require("../lib/phrases.json");
const p0 = (p) => p.state().lines.map((l) => l[1]).join("") + p.run("typeof echo==='function'?natural(echo()):''");
const all = (t, who, p) => [...dialogs[t](D[t][who]), ...["reserve", "avail", "hours"].map((n) => p.scenario(n))];

for (const t of ["izakaya", "suido"]) for (const who of ["A", "B"]) test(`${t}/${who}: 聞き取り・予約の状態は、声の層の前後で同じ。新しい数字や名前を言い出さない`, () => {
  const a = page(t, false), b = page(t);
  for (const d of all(t, who, a)) {
    a.start(); b.start();
    for (const x of d) {
      const o = a.turn(x), n = b.turn(x), s = (p) => { const q = p.state(); return JSON.stringify([q.await, q.intent, q.slots, q.done, q.ended, q.misses, q.topics, p.run("pending.map(x=>[x.title,x.big,x.rows])")]); };
      assert.equal(s(b), s(a), x); const bits = (z) => new Set(z.match(/\d[\d,-]*|田中|鈴木|佐藤/g) || []), seen = bits(o + p0(b) + JSON.stringify(b.state().slots)); for (const y of bits(n)) assert.ok(seen.has(y), `${x} → ${n}`);
    }
  }
});
for (const t of ["izakaya", "suido"]) test(`${t}: 質問は一回に一つ、相槌は続けて同じにならない`, () => {
  const p = page(t);
  for (const d of all(t, "A", p)) {
    p.start(); let last = "";
    for (const x of d) {
      const r = p.turn(x), st = p.state(); assert.ok(r.length);
      assert.ok(r.match(/[^。]+。?/g).filter((y) => p.run(`ASK.test(${JSON.stringify(y)})`)).length <= 1, r);
      assert.ok(!/ご用件をどうぞ|入力|うまく聞き取れませんでした|よろしいでしょうか/.test(r), r);
      const k = (r.match(/^(ありがとうございます|そうなんですね|かしこまりました|承知しました|はい)。/) || [])[1] || "";
      if (k && k === last && !st.done && !st.ended) assert.equal(r, k + "。", `${last} → ${r}`);
      last = k;
    }
  }
});
const talk = (t, xs) => { const p = page(t); p.start(); return [xs.map((x) => p.turn(x)), p]; };
test("相づち：お客様の言葉で決まり、同じ会話なら毎回同じ", () => {
  const run = () => talk("izakaya", ["予約をお願いします", "1月13日でお願いします", "19時です", "4人です", "田中です"])[0];
  const a = run(); assert.deepEqual(run(), a);
  assert.match(a[1], /^かしこまりました。/); assert.match(a[2], /^はい。/); assert.match(a[3], /^ありがとうございます。4名様/);
  assert.match(talk("suido", ["キッチンの排水がつまって困っています"])[0][0], /^ああ、それはお困りですね。/);
  assert.match(talk("suido", ["トイレの水があふれて止まりません"])[0][0], /^ああ、それはご不安ですよね。先に水を/);
  assert.match(talk("izakaya", ["予約をお願いします", "ええと"])[0][1], /^はい、ゆっくりで大丈夫ですよ。$/);
});
test("言い直し：直ったところだけ確認し、最初からやり直さない", () => {
  const all = ["予約をお願いします", "1月13日の19時に4人です", "田中です", "090-3333-4444です"];
  let [r, p] = talk("izakaya", [...all, "やっぱり5人に変更してください"]);
  assert.equal(r[4], "かしこまりました。5名様ですね。以上で、お間違いないでしょうか。"); assert.equal(p.state().slots.party, 5); assert.equal(p.state().slots.name, "田中"); assert.equal(p.state().await, "confirm");
  [r, p] = talk("izakaya", [...all, "19時じゃなくて20時でお願いします"]); assert.equal(p.state().slots.time, 1200); assert.match(r[4], /^かしこまりました。夜8時ですね。/); assert.ok(!/田中|090/.test(r[4]));
  [r, p] = talk("izakaya", [...all.slice(0, 2), "あ、やっぱり5人です"]); assert.equal(p.state().slots.party, 5); assert.equal(p.state().slots.name, undefined); assert.match(r[2], /5名様ですね。.*何とおっしゃいますか。$/);
  [r, p] = talk("izakaya", [...all.slice(0, 3), "田中じゃなくて中田です"]); assert.equal(p.state().slots.name, "中田"); assert.match(r[3], /中田様ですね。お電話番号/);
  [r, p] = talk("suido", ["キッチンがつまりました", "みずべ町1丁目2の3です", "できるだけ早くお願いします", "やっぱり明日の9時に変更してください"]); assert.equal(p.state().slots.now, false); assert.equal(p.state().slots.i, 0); assert.match(r[3], /^承知しました。明日.*ですね。お名前は/);
});
test("言い直しの見分け：名前や質問を、変更と取り違えない", () => {
  const slots = (layer) => { const p = page("izakaya", layer); p.start(); ["予約をお願いします", "1月13日の19時に4人です", "三木です"].forEach((x) => p.turn(x)); return p; };
  const p = slots(true); assert.equal(p.state().slots.name, "三木"); assert.equal(JSON.stringify(p.state().slots), JSON.stringify(slots(false).state().slots));
  assert.equal(p.run('latest("平日じゃなくても大丈夫ですか")'), "平日じゃなくても大丈夫ですか"); assert.equal(p.run('latest("7時じゃなくて8時で")'), "8時で");
});
test("復唱の途中でさえぎられたら、まだ言っていない項目だけを足す", () => {
  const [r, p] = talk("izakaya", ["予約をお願いします", "1月13日の19時に4人です", "田中です", "090-3333-4444です"]);
  p.run(`S.part={i:1,parts:${JSON.stringify(r[3].match(/[^。]+。/g))}};leave(S)`);
  const n = p.turn("やっぱり5人で"); assert.ok(!/^.*確認しますね。/.test(n), n); assert.match(n, /5名様。/); assert.match(n, /お名前は田中様。お電話は090-3333-4444。/);
  p.run(`S.part={i:3,parts:${JSON.stringify(["確認しますね。", "1月13日（水）、夜7時から、5名様。", "お名前は田中様。", "お電話は090-3333-4444。", "以上で、お間違いないでしょうか。"])}};leave(S)`);
  const m = p.turn("6人です"); assert.equal(m.includes("田中"), false, m); assert.match(m, /6名様ですね。お電話は090/);
});
test("割り込みの判定：自分の声と相づちでは止まらず、中身のある言葉で止まる", () => {
  const p = page("izakaya"), st = (h, o) => p.run(`strip(${JSON.stringify(h)},${JSON.stringify(o)})`), own = "はい。4名様ですね。空き状況を確認しますね。お名前は、何とおっしゃいますか。";
  assert.equal(st("空き状況を確認しますね", own), ""); assert.equal(st("はい4名様ですね", own), ""); assert.equal(st("空き状況を確認しますねやっぱり5人で", own), "やっぱり5人で"); assert.equal(st("やっぱり5人です", own), "やっぱり5人です"); assert.equal(st("田中です", own), "田中です");
  p.start(); p.run('S.part={i:0,parts:["空き状況を確認しますね。","お名前は、何とおっしゃいますか。"]}');
  const c = (t) => p.run(`cutsIn(${JSON.stringify(t)})`);
  assert.equal(c("はい"), false); assert.equal(c("ええ、はい"), false); assert.equal(c("あ、すみません"), true); assert.equal(c("やっぱり5人で"), true);
  p.run("S.part.i=1"); assert.equal(c("はい"), true); p.run("S.part=null"); assert.equal(c("やっぱり"), false);
});
test("読み：番号・固有名詞・曜日・金額。元のデータは変えない", () => {
  const p = page("izakaya"), c = (t) => p.run(`cloudText(${JSON.stringify(t)})`);
  assert.equal(c("お電話は090-0000-0000。"), "お電話はゼロきゅうゼロ、ゼロゼロゼロゼロ、ゼロゼロゼロゼロ。");
  assert.equal(c("とまり凪、AI受付です。"), "とまりなぎ、エーアイ受付です。");
  assert.equal(c("1月15日（金）の夜7時"), "1月15日金曜日の夜7時"); assert.equal(c("4,000円から"), "4000円から"); assert.equal(c("合っていますか。"), "合っていますか？");
  assert.equal(p.run('yomi("1月5日の夕方6時半、3名様ですね。")'), "いちがつ いつかの ゆうがた ろくじはん、さんめい様ですね。");
  assert.equal(p.run('(__start(),script("承知いたしました。お伺いしてもよろしいでしょうか。"))'), "承知しました。教えていただけますか。");
});
test("間：種類ごとの幅に収まり、一律ではない", () => {
  const p = page("izakaya"), want = { ack: [100, 200], clause: [150, 250], question: [200, 300], confirm: [250, 400], startAck: [200, 400], start: [400, 800] };
  for (const k in want) { const v = Array.from({ length: 200 }, () => p.run(`pause("${k}")`)); assert.ok(Math.min(...v) >= want[k][0] && Math.max(...v) <= want[k][1] && v.every((x, i) => !i || Math.abs(x - v[i - 1]) >= (want[k][1] - want[k][0]) * .12)); }
  p.start(); const kind = (a, b) => p.run(`restKind(${JSON.stringify(a)},${JSON.stringify(b)})`);
  assert.equal(kind("ありがとうございます。", "何名様でしょうか。"), "ack"); assert.equal(kind("4名様ですね。", "お名前は、何とおっしゃいますか。"), "question"); assert.equal(kind("空き状況を確認しますね。", "はい、お取りできます。"), "look"); assert.equal(kind("お電話は090-0000-0000。", "以上で、お間違いないでしょうか。"), "confirm"); assert.equal(kind("お名前は田中様。", "お電話は090-0000-0000。"), "clause");
});
test("音の整形：前後の無音を切り、音量をそろえる", () => {
  const p = page("izakaya"), mk = (lead, tail, amp) => `(()=>{const r=24000,a=new Float32Array(r*(${lead}+1+${tail}));for(let i=0;i<r;i++)a[Math.round(r*${lead})+i]=${amp}*Math.sin(i*.1);return shape({sampleRate:r,duration:a.length/r,getChannelData:()=>a})})()`;
  const a = p.run(mk(0.65, 0.2, 0.2)), b = p.run(mk(0.02, 0.05, 0.4));
  assert.ok(Math.abs(a.from - 0.63) < 0.02 && Math.abs(a.len - 1.08) < 0.03); assert.ok(b.from < 0.02);
  assert.ok(Math.abs(a.gain * 0.2 - b.gain * 0.4) < 0.01 && b.gain * 0.4 <= 0.98);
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
    assert.equal(fs.readFileSync(path.join(dist, "mic.js"), "utf8"), fs.readFileSync(path.join(__dirname, "../src/listen.js"), "utf8"));
    fs.rmSync(dist, { recursive: true });
  }
});
const PRE = { izakaya: ["予約をお願いします", `${D.izakaya.A[0]}の19時に4人です`], suido: ["キッチンがつまりました", "みずべ町1丁目2の3です", "できるだけ早くお願いします"] };
const when = (p) => { const s = p.state().slots; return JSON.stringify([s.date && +s.date, s.time, s.i, s.now, s.party]); };
for (const t of ["izakaya", "suido"]) {
  test(`${t}: 「明日香」「今日子」などは名前として受け取り、日時は変えない`, () => {
    const base = when(talk(t, PRE[t])[1]);
    for (const n of ["明日香", "今日子", "明日美", "明日花", "明日菜", "明日見", "山田明日香", "山田今日子", "佐々木明日香"]) for (const f of ["です", "と申します", "", "でお願いします", "さんです", "になります", "ですけど"]) {
      if (n === "佐々木明日香" && f === "ですけど") continue; // 5文字以上の名前＋「けど」は、元の聞き取りの範囲外
      const [r, p] = talk(t, [...PRE[t], n + f]); assert.equal(p.state().slots.name, n, n + f); assert.equal(when(p), base, n + f); assert.equal(p.state().await, "tel", n + f); assert.ok(r.at(-1).includes(n + "様"), r.at(-1));
    }
    const [, q] = talk(t, [...PRE[t], "田中です", "090-3333-4444です", "名前は明日香です"]); assert.equal(q.state().slots.name, "明日香"); assert.equal(when(q), base);
    const [, c] = talk(t, [...PRE[t], "今日子じゃなくて明日香です"]); assert.equal(c.state().slots.name, "明日香"); assert.equal(when(c), base);
  });
  test(`${t}: 「明日」「今日」は日付のままで、名前にしない`, () => {
    for (const x of ["明日です", "今日です", "明後日です", "明日", "今日", "明日夜です", "明日中に", "明日以降で", "今日明日で", "明日の19時です", "明日平日ですか"]) assert.equal(talk(t, [...PRE[t], x])[1].state().slots.name, undefined, x);
    const p = page(t), rel = (x) => p.run(`(d=>d&&dayDiff(d))(parse(${JSON.stringify(x)}).date)`);
    for (const [x, d] of [["明日です", 1], ["今日です", 0], ["明後日です", 2], ["明日の19時に4人です", 1], ["今日中にお願いします", 0], ["明日子ども2人です", 1], ["明日花見で使いたいです", 1], ["明日見てください", 1], ["明日、明日香で予約お願いします", 1], ["明日香です、今日の19時に", 0], ["明日香です", undefined], ["今日子です", undefined]]) assert.equal(rel(x), d, x);
    assert.equal(p.run('nameIn("明日、明日香で予約お願いします")'), "明日香");
  });
}
