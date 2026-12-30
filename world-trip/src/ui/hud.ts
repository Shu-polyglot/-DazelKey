import { BOARD, DIST } from "../core/board.ts";
import { ITEM_NAME, ITEM_TEXT } from "../core/game.ts";
import type { Action, GameState, Item, Player } from "../core/types.ts";
import { CHARA } from "../view/pieces.ts";
import { sfx, toggle } from "../audio.ts";
import { h, icon, type Child } from "./dom.ts";

/** 画面に出している数字。ゲームの状態ではなく「再生済みの分」 */
export interface Shown { coins: number; stars: number; photos: number; items: Item[]; pos: number }
export const nextCity = (id: number): string => { let x = id; while (!BOARD[x].city) x = BOARD[x].next[0]; return BOARD[x].city!.name; };
export const starsText = (n: number) => `星${n}つ`;

export class Hud {
  private cards: HTMLElement[] = []; private top = h("div", { class: "top" }); private dest = h("div", { class: "dest", role: "status" }); private panel = h("div", { class: "panel" }); private pop = h("div", { class: "pop", "aria-live": "polite" }); private tools = h("div", { class: "tools" }); private left = h("div", { class: "round" }); private count = h("div", { class: "count" });
  private root: HTMLElement; private faces: string[];
  constructor(root: HTMLElement, faces: string[], onQuit: () => void, onSpeed: () => boolean) {
    this.root = root; this.faces = faces;
    const snd = h("button", { class: "tool", type: "button", "aria-label": "音を切る", onclick: () => { const on = toggle(); snd.replaceChildren(icon.sound(on)); snd.setAttribute("aria-label", on ? "音を切る" : "音を出す"); } }, icon.sound(true));
    const sp = h("button", { class: "tool", type: "button", "aria-pressed": "false", "aria-label": "はやおくり", onclick: () => { const f = onSpeed(); sp.classList.toggle("on", f); sp.setAttribute("aria-pressed", String(f)); } }, "×2");
    const q = h("button", { class: "tool", type: "button", "aria-label": "ゲームをやめる", onclick: async () => { if (await this.ask("ゲームをやめる？", "ここまでの旅は保存されません。", "やめる", "つづける")) onQuit(); } }, "✕");
    this.tools.append(this.left, sp, snd, q);
  }
  mount(s: GameState) {
    this.cards = s.players.map((p) => h("div", { class: "card", style: `--c:${CHARA[p.chara].color}` }, h("img", { src: this.faces[p.chara], alt: "" }), h("b", { class: "nm" }, p.name), h("span", { class: "n st" }, icon.star(), h("i", {}, "0")), h("span", { class: "n co" }, icon.coin(), h("i", {}, "0"))));
    this.top.replaceChildren(...this.cards); this.root.replaceChildren(this.top, this.tools, this.dest, this.count, this.panel, this.pop);
  }
  show(p: number, v: Shown) { const set = (c: string, n: number) => { const e = this.cards[p].querySelector(c + " i")!; if (e.textContent !== String(n)) { e.textContent = String(n); const b = e.parentElement!; b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); } }; set(".st", v.stars); set(".co", v.coins); }
  turn(p: number) { this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); }
  round(left: number) { this.left.textContent = `のこり${left}ターン`; }
  destination(id: number, from: number) { const c = BOARD[id].city!; this.dest.replaceChildren(icon.flag(), h("span", {}, "目的地 ", h("b", {}, c.name)), h("em", {}, `あと${DIST[from][id]}マス`)); }
  steps(n: number | null) { this.count.textContent = n ? String(n) : ""; this.count.classList.toggle("on", !!n); }
  clear() { this.panel.replaceChildren(); this.panel.className = "panel"; }
  /** 振る前。CPUのときは誰の番かだけ */
  waiting(p: Player) { this.panel.className = "panel wait"; this.panel.replaceChildren(h("p", { style: `--c:${CHARA[p.chara].color}` }, `${p.name}の番`)); }
  roll(p: Player, many: boolean, send: (a: Action) => void) {
    const go = (a: Action) => { sfx.tap(); this.clear(); send(a); }, home = () => {
      const bag = p.items.map((it) => h("button", { class: "item", type: "button", onclick: () => (it === "aim" ? aim() : go({ type: "roll", item: it })) }, h("b", {}, ITEM_NAME[it]), h("small", {}, ITEM_TEXT[it])));
      const b = h("button", { class: "big", type: "button", onclick: () => go({ type: "roll" }) }, "サイコロをふる"); this.panel.replaceChildren(many ? h("p", { style: `--c:${CHARA[p.chara].color}` }, `${p.name}の番`) : null!, bag.length ? h("div", { class: "bag" }, ...bag) : null!, b); [...this.panel.childNodes].forEach((n) => { if (n.nodeType === 3) n.remove(); }); b.focus({ preventScroll: true });
    }, aim = () => { sfx.tap(); this.panel.replaceChildren(h("p", {}, "どの目を出す？"), h("div", { class: "aim" }, ...[1, 2, 3, 4, 5, 6].map((v) => h("button", { type: "button", onclick: () => go({ type: "roll", item: "aim", value: v }) }, String(v)))), h("button", { class: "sub", type: "button", onclick: home }, "もどる")); };
    this.panel.className = "panel act"; home();
  }
  branch(p: Player, dest: number, send: (a: Action) => void) {
    const n = BOARD[p.pos].next, best = Math.min(...n.map((x) => DIST[x][dest])); this.panel.className = "panel act";
    this.panel.replaceChildren(h("p", {}, "どっちへ行く？"), h("div", { class: "ways" }, ...n.map((id, i) => h("button", { class: "way w" + i, type: "button", onclick: () => { sfx.tap(); this.clear(); send({ type: "branch", to: id }); } }, h("b", {}, `${nextCity(id)}方面`), h("small", {}, DIST[id][dest] === best ? `近道・あと${DIST[id][dest] + 1}マス` : `遠まわり・あと${DIST[id][dest] + 1}マス`)))));
  }
  private modal(cls: string, ...kids: Child[]) { const m = h("div", { class: "modal " + cls, role: "dialog", "aria-modal": "true" }, h("div", { class: "box" }, ...kids)); this.root.append(m); return m; }
  ask(title: string, text: string, yes: string, no: string) { return new Promise<boolean>((ok) => { const done = (v: boolean) => { sfx.tap(); m.remove(); ok(v); }, m = this.modal("ask", h("h2", {}, title), h("p", {}, text), h("div", { class: "row" }, h("button", { class: "sub", type: "button", onclick: () => done(false) }, no), h("button", { class: "ok", type: "button", onclick: () => done(true) }, yes))); (m.querySelector(".sub") as HTMLElement).focus(); }); }
  buy(p: Player, coins: number, img: string, send: (a: Action) => void) {
    const c = BOARD[p.pos].city!, done = (yes: boolean) => { sfx.tap(); m.remove(); send({ type: "buy", yes }); };
    const m = this.modal("buy", h("div", { class: "print" }, h("img", { src: img, alt: `${c.name}の${c.spot}` }), h("span", {}, c.name)), h("h2", {}, `${c.spot}で記念写真をとる？`), h("p", { class: "deal" }, icon.coin(), h("b", {}, `${c.cost}コイン`), " → ", icon.star(), h("b", {}, starsText(c.stars)), h("small", {}, `もっているコイン ${coins}`)), h("div", { class: "row" }, h("button", { class: "sub", type: "button", onclick: () => done(false) }, "やめておく"), h("button", { class: "ok", type: "button", onclick: () => done(true) }, "写真をとる")));
    (m.querySelector(".ok") as HTMLElement).focus();
  }
  /** 短いお知らせ。戻り値の関数で消す */
  say(cls: string, title: string, text = "", extra: Child = null) { const e = h("div", { class: "say " + cls }, extra, h("strong", {}, title), text ? h("span", {}, text) : null); this.pop.replaceChildren(e); return () => { if (!e.isConnected) return; e.classList.add("out"); setTimeout(() => e.remove(), 200); }; }
  floatText(t: string, good: boolean) { const e = h("div", { class: "float " + (good ? "up" : "down") }, t); this.root.append(e); setTimeout(() => e.remove(), 1300); }
}
