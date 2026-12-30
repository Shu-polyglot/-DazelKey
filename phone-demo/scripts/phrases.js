// 二組の異なるお客様で同じ会話を回し、どちらでも同じだった文だけを定型文として lib/phrases.json に書く
const fs = require("fs"), path = require("path"), { page, dialogs, D } = require("../test/harness.js");
const GREET = { izakaya: "お電話ありがとうございます。とまり凪、AI受付です。ご用件をどうぞ。", suido: "お電話ありがとうございます。とめ吉、AI受付です。どうされましたか。" };
// 聞き比べ：[場面, 変更前の台本, 変更後の台本]
const SCENES = {
  izakaya: [
    ["挨拶", "お電話ありがとうございます。とまり凪、AI受付です。ご用件をどうぞ。", "お電話ありがとうございます。とまり凪、AI受付です。今日は、どのようなご用件でしょうか。"],
    ["日時を受けて、人数を聞く", "1月5日（火）、夜7時ですね。何名様ですか。", "はい。1月5日（火）、夜7時ですね。何名様でしょうか。"],
    ["空席を確かめて、お名前を聞く", "4名様ですね。お席を確認しますね。はい、ご用意できます。お名前をお願いします。", "はい。4名様ですね。空き状況を確認しますね。はい、お取りできます。お名前は、何とおっしゃいますか。"],
    ["最後の確認", "確認しますね。1月5日（火）、夜7時から、4名様。合っていますか。", "確認しますね。1月5日（火）、夜7時から、4名様。以上で、お間違いないでしょうか。"],
    ["締め", "はい。お電話ありがとうございました。失礼します。", "はい。ご来店、お待ちしております。失礼いたします。"]],
  suido: [
    ["急ぎのトラブルを受けて", "はい。それは不安ですよね。大丈夫ですよ。トイレの水が止まらないんですね。先に、水を止めましょう。", "ああ、それはご不安ですよね。先に水を止めたいので、タンクの横か床の近くにある止水栓を、時計回りに回してみてください。"],
    ["困りごとを受けて、住所を聞く", "はい。それはお困りですね。キッチンのつまりですね。ご住所を、お部屋番号までお願いします。", "ああ、それはお困りですね。キッチンのつまりですね。ご住所を、お部屋番号まで教えていただけますか。"],
    ["水が止まらないと聞いて", "かしこまりました。水が出たままだと、担当者に伝えますね。", "そうでしたか、ご不安ですよね。水が出たままだと、担当者に伝えますね。"],
    ["手配して、締める", "ありがとうございます。すぐに担当者を手配しますね。到着の目安は、担当者からお電話します。", "かしこまりました。すぐに担当者を手配しますね。到着の目安は、お電話でお知らせします。"]],
};
const AB = ["お電話ありがとうございます！ご予約ですね。ありがとうございます。何日のご予約でしょうか？", "お電話ありがとうございます。水道のトラブルですね。それはお困りですよね。状況を確認させてください。", "1月5日の夕方6時半、3名様ですね。", "すみません、もう一度教えていただけますか？"];
function collect(tenant, who) {
  const p = page(tenant), out = [];
  for (const d of dialogs[tenant](D[tenant][who])) { p.start(); for (const x of d) { if (p.state().ended) break; out.push(...p.turn(x).match(/[^。]+。?/g)); } }
  p.start(); p.run("S.greeting=true"); out.push(...p.run(`polish(${JSON.stringify(GREET[tenant])})`).match(/[^。]+。?/g));
  // 返事の先頭に付く相づちは、会話の例に出なくても必ず用意する
  p.start(); out.push(...Object.values(p.run("ACK")), "はい、ゆっくりで大丈夫ですよ。", "はい、お願いします。");
  return { out, cloud: (t) => { p.run("0"); return p.run(`cloudText(${JSON.stringify(t)})`); } };
}
function phrases(tenant) {
  const a = collect(tenant, "A"), b = new Set(collect(tenant, "B").out);
  return [...new Set([...a.out.filter((x) => b.has(x) && (/毎週/.test(x) || !/\d月|\d日(?!本)|\d名様|[^人名]様|0\d-|お受けできない/.test(x))), ...SCENES[tenant].flatMap(([, x, y]) => (x + y).match(/[^。]+。/g)), ...AB].map(a.cloud))];
}
module.exports = { phrases, AB };
if (require.main === module) {
  const r = { izakaya: phrases("izakaya"), suido: phrases("suido"), ab: AB.map((t) => [t, page("izakaya").run(`cloudText(${JSON.stringify(t)})`)]), scenes: {} };
  for (const t in SCENES) { const p = page(t), c = (x) => x.match(/[^。]+。/g).map((y) => [y, p.run(`cloudText(${JSON.stringify(y)})`)]); r.scenes[t] = SCENES[t].map(([title, x, y]) => ({ title, before: c(x), after: c(y).map(([y0, k], i, a) => [y0, k, a[i + 1] ? p.run(`restKind(${JSON.stringify(y0)},${JSON.stringify(a[i + 1][0])})`) : ""]) })); }
  fs.writeFileSync(path.join(__dirname, "../lib/phrases.json"), JSON.stringify(r, null, 0).replace(/","/g, '",\n"') + "\n");
  for (const t of ["izakaya", "suido"]) console.log(t, r[t].length, "件", r[t].join("").length, "字");
}
