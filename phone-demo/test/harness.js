// 公開中のページ（test/fixtures）に声の層を重ね、画面なしで会話だけを動かす
const fs = require("fs"), path = require("path"), vm = require("vm");
function page(tenant, layer = true) {
  const h = fs.readFileSync(path.join(__dirname, `fixtures/${tenant}.html`), "utf8");
  let js = h.match(/<script>([\s\S]*?)<\/script>/)[1];
  if (layer) js += fs.readFileSync(path.join(__dirname, "../src/speech.js"), "utf8").replace("@@TENANT@@", tenant).replace("@@CLIPS@@", "{}").replace("@@CLOUD@@", "false");
  const el = () => new Proxy(function () {}, { get: (t, k) => k in t ? t[k] : k === Symbol.toPrimitive ? () => "" : k === "children" || k === "childNodes" ? [] : (t[k] = el()), set: (t, k, v) => (t[k] = v, true), apply: () => el() });
  const ctx = { console, setTimeout, clearTimeout, setInterval() {}, performance, AbortController, fetch: () => Promise.reject(Error("no net")), innerWidth: 1200, scrollTo() {}, navigator: {}, matchMedia: () => ({ matches: true }), document: { getElementById: el, querySelectorAll: () => [], createElement: el, addEventListener() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(js, ctx);
  const run = (code) => vm.runInContext(code, ctx);
  // 一往復ずつ、画面と声を通さずに進める
  ctx.__say = null;
  run(`function __start(){S=newState();S.live=true;S.busy=false;S.greeting=false;pending=[];booked={};return S}
  function __turn(x){S.greeting=false;S.lines.push(["me",x]);const r=polish((typeof respond==="function"?respond:answer)(x));S.lines.push(["ai",r]);return r}`);
  return { run, start: () => run("__start()"), turn: (x) => { ctx.__say = x; return run("__turn(typeof __say==='function'?__say():__say)"); }, scenario: (n) => { ctx.__n = n; return run("SCN[__n]()"); }, state: () => run("S") };
}
// 日付は、いつ実行しても通るように、2週間以上先の水曜・木曜（年末年始を除く）から選ぶ
const wday = (w) => { const d = new Date(); d.setDate(d.getDate() + 14); while (d.getDay() !== w || (d.getMonth() === 11 && d.getDate() > 30) || (d.getMonth() === 0 && d.getDate() < 4)) d.setDate(d.getDate() + 1); return `${d.getMonth() + 1}月${d.getDate()}日`; };
const D = { izakaya: { A: [wday(3), "19時", "4人", "田中", "090-3333-4444"], B: [wday(4), "18時半", "7人", "鈴木", "080-1111-2222"] }, suido: { A: ["みずべ町1丁目2の3、101号室", "明日の9時", "", "田中", "090-3333-4444"], B: ["さくら町5丁目6の7", "明後日の15時", "", "鈴木", "080-1111-2222"] } };
const dialogs = {
  izakaya: ([d, t, n, name, tel]) => [
    ["予約をお願いしたいのですが", `${d}です`, `${t}です`, `${n}です`, `${name}です`, `${tel}です`, "はい、合っています。えびアレルギーの者が一人います", "大丈夫です、ありがとうございます"],
    ["予約をお願いします", `${d}の${t}に${n}です`, `${name}です`, `${tel}です`, "人数を変更したいです", "5人です", "はい、お願いします", "大丈夫です"],
    ["予約お願いします", "ええと", "うーん", `${d}です`, "あの", `${t}です`, "えっと", `${n}です`, "?", `${name}です`, "?", `${tel}です`, "違います", "時間を変更したいです", `${t}です`, "日にちが違います", `${d}です`, "名前が違います", `${name}です`, "番号が違います", `${tel}です`, "はい", "駐車場はありますか", "カードは使えますか", "コースはありますか", "子どもも行けますか", "場所はどこですか", "大丈夫です"],
    ["営業時間を教えてください", "定休日はいつですか", "はい", `${d}は空いていますか`, "いえ、確認だけです", "担当者と話したいです", `${name}です`, `${tel}です`, "大丈夫です"],
    ["空席はありますか", `${d}です`, "お願いします", `${t}です`, `${n}です`, "この番号で"], ["12月31日に予約したいです"], ["あなたはロボットですか", "キャンセルしたいです", `${name}です`, `${tel}です`], ["遅れそうです"], ["予約の変更をお願いします"], ["ああ", "いい", "うう", `${name}です`], [`${d}の${t}、${n}で入れますか`, "お願いします"], ["今日の3時に2人で予約", "2月30日で"], ["予約します", "やっぱりやめます", "いえ"], ["150日後に予約したいです"], ["25人で予約したいです"],
  ],
  suido: ([a, w, , name, tel]) => [
    ["トイレの水が止まらなくて、床まで濡れています", "止水栓を閉めたら、止まりました", `${a}です`, "できるだけ早くお願いします", `${name}です`, `${tel}です`, "はい、合っています。インターホンが壊れているので電話してください", "大丈夫です、ありがとうございます"],
    ["キッチンの排水がつまって流れません", `${a}です`, `${w}ごろに来てもらえますか`, `${name}です`, `${tel}です`, "違います", "日時を変更したいです", `${w}ごろ`, "住所が違います", `${a}です`, "名前が違います", `${name}です`, "番号が違います", `${tel}です`, "はい、お願いします", "大丈夫です"],
    ["お風呂で水漏れです", "止水栓がわかりません", "無理です", `${a}です`, "ええと", "早めに", "?", `${name}です`, "?", `${tel}です`, "うーん", "はい", "ありがとう"],
    ["キッチンから水漏れです", "わかりません", "止まりました"], ["トイレがつまりました"], ["修理をお願いします", "ええと", "お湯が出ません", "?", `${a}です`], ["水漏れです", "ええと", "洗面所です", "うん？"],
    ["修理の料金はいくらですか", "夜中でも来てもらえますか", "カードは使えますか", "賃貸でも頼めますか", "対応エリアはどこまでですか", "はい", "うーん", "大丈夫です"],
    ["ガスのにおいがします"], ["あなたはロボットですか", "担当者と話したいです", `${name}です`, `${tel}です`], ["もしもし"], ["まだ来ないんですが"], ["先日の修理の件です"], ["蛇口を交換したいです", "キッチンです", `${a}です`, "2月30日で"], ["ああ", "いい", "うう"], ["水漏れです", "やっぱりやめます"],
  ],
};
module.exports = { page, dialogs, D };
