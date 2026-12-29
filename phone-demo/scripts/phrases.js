// 二組の異なるお客様で同じ会話を回し、どちらでも同じだった文だけを定型文として lib/phrases.json に書く
const fs = require("fs"), path = require("path"), { page, dialogs, D } = require("../test/harness.js");
const GREET = { izakaya: ["お電話ありがとうございます。", "とまり凪、AI受付です。", "ご用件をどうぞ。"], suido: ["お電話ありがとうございます。", "とめ吉、AI受付です。", "どうされましたか。"] };
const AB = ["お電話ありがとうございます！ご予約ですね。ありがとうございます。何日のご予約でしょうか？", "お電話ありがとうございます。水道のトラブルですね。それはお困りですよね。状況を確認させてください。", "1月5日の夕方6時半、3名様ですね。", "すみません、もう一度教えていただけますか？"];
function collect(tenant, who) {
  const p = page(tenant), out = [];
  for (const d of dialogs[tenant](D[tenant][who])) { p.start(); for (const x of d) { if (p.state().ended) break; out.push(...p.turn(x).match(/[^。]+。?/g)); } }
  p.start();
  return { out, cloud: (t) => { p.run("0"); return p.run(`cloudText(${JSON.stringify(t)})`); } };
}
function phrases(tenant) {
  const a = collect(tenant, "A"), b = new Set(collect(tenant, "B").out);
  return [...new Set([...GREET[tenant], ...a.out.filter((x) => b.has(x) && (/毎週/.test(x) || !/\d月|\d日(?!本)|\d名様|[^人名]様|0\d-|お受けできない/.test(x))), ...AB].map(a.cloud))];
}
module.exports = { phrases, AB };
if (require.main === module) {
  const r = { izakaya: phrases("izakaya"), suido: phrases("suido"), ab: AB.map((t) => [t, page("izakaya").run(`cloudText(${JSON.stringify(t)})`)]) };
  fs.writeFileSync(path.join(__dirname, "../lib/phrases.json"), JSON.stringify(r, null, 0).replace(/","/g, '",\n"') + "\n");
  for (const t of ["izakaya", "suido"]) console.log(t, r[t].length, "件", r[t].join("").length, "字");
}
