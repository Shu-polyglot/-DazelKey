import type { PlayerSetup } from "../core/types.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, unlock } from "../audio.ts";
import { h } from "./dom.ts";
import { howTo } from "./hud.ts";

export function titleScreen(root: HTMLElement, faces: string[], start: (p: PlayerSetup[]) => void) {
  let me = 0, people = 1;
  const group = <T,>(name: string, opts: [T, (Node | string)[], string?][], get: () => T, set: (v: T) => void, cls = "") => { const g = h("div", { class: "opts " + cls, role: "group", "aria-label": name }), all = opts.map(([v, kids, c]) => { const b = h("button", { type: "button", style: c ? `--c:${c}` : undefined, onclick: () => { unlock(); sfx.tap(); set(v); draw(); } }, ...kids); return [v, b] as const; }), draw = () => all.forEach(([v, b]) => b.setAttribute("aria-pressed", String(get() === v))); g.append(...all.map(([, b]) => b)); draw(); return g; };
  const go = () => { unlock(); sfx.goal(); const order = [0, 1, 2, 3].map((i) => (me + i) % 4); start(order.map((c, i) => ({ chara: c, kind: i < people ? "human" : "cpu", name: i < people && people === 1 ? "You" : CHARA[c].name }))); };
  root.replaceChildren(h("main", { class: "title" }, h("div", { class: "head" }, h("h1", { "aria-label": "Hot Spot Hunt" }, ...["HOT SPOT", "HUNT"].map((w) => h("span", { class: "w", "aria-hidden": "true" }, w))), h("p", { class: "tag" }, "Stamp 6 famous cities, grab hot spots on the way, and race home first.")),
    h("div", { class: "panel" }, h("p", { class: "lab" }, "Choose your traveler"), group("Traveler", CHARA.map((c, i) => [i, [h("img", { src: faces[i], alt: "" }), h("span", {}, c.name)], c.color] as [number, Node[], string]), () => me, (v) => (me = v), "chars"),
      h("p", { class: "lab" }, "Players on this device ", h("small", {}, "the computer plays the rest")), group("Players", [1, 2, 3, 4].map((n) => [n, [String(n)]] as [number, string[]]), () => people, (v) => (people = v)),
      h("button", { class: "main", type: "button", onclick: go }, "Start the trip"), h("button", { class: "link", type: "button", onclick: () => howTo(root) }, "How to play"))));
}
