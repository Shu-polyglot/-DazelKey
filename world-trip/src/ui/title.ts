import type { PlayerSetup } from "../core/types.ts";
import { CHARA } from "../view/pieces.ts";
import { sfx, unlock } from "../audio.ts";
import { h } from "./dom.ts";

export function titleScreen(root: HTMLElement, faces: string[], start: (p: PlayerSetup[], rounds: number) => void) {
  let me = 0, people = 1, rounds = 10;
  const group = <T,>(name: string, opts: [T, Node | string, string?][], get: () => T, set: (v: T) => void, cls = "") => { const g = h("div", { class: "opts " + cls, role: "group", "aria-label": name }); const draw = () => g.replaceChildren(...opts.map(([v, l, aria]) => h("button", { type: "button", "aria-pressed": String(get() === v), "aria-label": aria, onclick: () => { unlock(); sfx.tap(); set(v); draw(); } }, l))); draw(); return g; };
  const go = () => {
    unlock(); sfx.goal(); const order = [0, 1, 2, 3].map((i) => (me + i) % 4);
    start(order.map((c, i) => ({ chara: c, kind: i < people ? "human" : "cpu", name: i >= people ? CHARA[c].name : people === 1 ? "あなた" : `${i + 1}P` })), rounds);
  };
  const how = () => { sfx.tap(); const m = h("div", { class: "modal ask", role: "dialog", "aria-modal": "true" }, h("div", { class: "box how" }, h("h2", {}, "あそびかた"), h("ul", {}, ...["サイコロを振って、世界の道を進みます。", "旗の立つ目的地に、いちばん先に着くと星3つ。通りすぎても到着です。", "都市に止まったら、コインで記念写真をとれます。写真ごとに星がもらえます。", "青はコインが増え、赤は減ります。紫はイベント、オレンジはアイテム。", "東京にもどるたびに、6コインもらえます。", "最後に星がいちばん多い人の勝ち。同じならコインで決まります。", "地球は指でまわせます。2本指で拡大できます。"].map((t) => h("li", {}, t))), h("button", { class: "ok", type: "button", onclick: () => { sfx.tap(); m.remove(); } }, "とじる"))); root.append(m); (m.querySelector(".ok") as HTMLElement).focus(); };
  root.replaceChildren(h("main", { class: "title" },
    h("h1", {}, ...["ぐるっと", "ワールド"].map((w, j) => h("span", { class: "w" }, ...w.split("").map((c, i) => h("span", { style: `--i:${i + j * 4}`, class: "k" + (i % 4) }, c))))),
    h("div", { class: "menu" },
      h("p", { class: "lab" }, "だれで旅する？"), group("コマ", CHARA.map((c, i) => [i, h("img", { src: faces[i], alt: "" }), c.name] as [number, Node, string]), () => me, (v) => (me = v), "chars"),
      h("div", { class: "two" }, h("div", {}, h("p", { class: "lab" }, "あそぶ人数"), group("人数", [1, 2, 3, 4].map((n) => [n, `${n}人`] as [number, string]), () => people, (v) => (people = v))), h("div", {}, h("p", { class: "lab" }, "長さ"), group("長さ", [[5, "5ターン"], [10, "10"], [15, "15"]] as [number, string][], () => rounds, (v) => (rounds = v)))),
      h("p", { class: "note" }, "のこりの席はCPUが入ります。2人以上は1台を順番に使います。"),
      h("button", { class: "big", type: "button", onclick: go }, "旅に出る"), h("button", { class: "link", type: "button", onclick: how }, "あそびかた"))));
}
