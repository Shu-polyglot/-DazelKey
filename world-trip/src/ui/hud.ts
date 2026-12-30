import { ahead, CITIES, ORDER, BOARD } from "../core/board.ts";
import { FARE, flightTo } from "../core/game.ts";
import type { Action, CityKey, GameState, Player, SpaceKind } from "../core/types.ts";
import { drawFace } from "../view/board.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, toggle } from "../audio.ts";
import { h, icon, type Child } from "./dom.ts";

/** Numbers on screen: what has been replayed so far, not the live game state */
export interface Shown { tickets: number; stamps: CityKey[]; pos: number }
const RULES: [SpaceKind, string][] = [["city", "Pass a city to get its stamp."], ["bonus", "Get 1 ticket."], ["chance", "Draw a surprise card."], ["rest", "Your next roll gets +2."], ["festival", "You get 2 tickets, everyone else gets 1."], ["start", "Bring all 6 stamps back here to win."]];
export function howTo(root: HTMLElement) {
  sfx.tap(); const m = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": "How to play" }, h("div", { class: "box how" }, h("h2", {}, "How to play"), h("p", {}, `Roll, hop around the planet and collect a stamp from all 6 cities. First traveler back at START wins. With ${FARE} tickets you can fly straight to your next stop.`),
    h("ul", {}, ...RULES.map(([k, t]) => { const c = drawFace(k, 128); c.setAttribute("aria-hidden", "true"); return h("li", {}, c, h("span", {}, t)); })), h("p", { class: "tip" }, "Drag to spin the planet. Pinch or scroll to zoom."), h("button", { class: "ok", type: "button", onclick: () => { sfx.tap(); m.remove(); } }, "Got it")));
  root.append(m); (m.querySelector(".ok") as HTMLElement).focus();
}

export class Hud {
  private cards: HTMLElement[] = []; private top = h("div", { class: "top" }); private panel = h("div", { class: "panel" }); private pass = h("div", { class: "pass" }); private act = h("div", { class: "act" }); private pop = h("div", { class: "pop", "aria-live": "polite" }); private tools = h("div", { class: "tools" }); private left = h("div", { class: "round" }); private count = h("div", { class: "count" });
  private root: HTMLElement; private faces: string[]; private sights: Record<CityKey, string>;
  constructor(root: HTMLElement, faces: string[], sights: Record<CityKey, string>, onQuit: () => void, onSpeed: () => boolean) {
    this.root = root; this.faces = faces; this.sights = sights;
    const snd = h("button", { class: "tool", type: "button", "aria-label": "Mute", onclick: () => { const on = toggle(); snd.replaceChildren(icon.sound(on)); snd.setAttribute("aria-label", on ? "Mute" : "Unmute"); } }, icon.sound(true));
    const sp = h("button", { class: "tool", type: "button", "aria-pressed": "false", "aria-label": "Fast forward", onclick: () => { const f = onSpeed(); sp.classList.toggle("on", f); sp.setAttribute("aria-pressed", String(f)); } }, "×2");
    this.tools.append(this.left, h("button", { class: "tool", type: "button", "aria-label": "How to play", onclick: () => howTo(this.root) }, icon.help()), sp, snd, h("button", { class: "tool", type: "button", "aria-label": "Quit game", onclick: () => this.quit(onQuit) }, icon.close())); this.panel.append(this.pass, this.act);
  }
  mount(s: GameState) {
    this.cards = s.players.map((p) => h("div", { class: "card", style: `--c:${CHARA[p.chara].color}` }, h("img", { src: this.faces[p.chara], alt: "" }), h("b", { class: "nm" }, p.name), h("span", { class: "tk" }, icon.ticket(), h("i", {}, "0")), h("span", { class: "dots" }, ...ORDER.map((k) => h("i", { "data-k": k })))));
    this.top.replaceChildren(...this.cards); this.root.replaceChildren(this.top, this.tools, this.count, this.panel, this.pop);
  }
  show(p: number, v: Shown) {
    const c = this.cards[p], n = c.querySelector(".tk i")!; if (n.textContent !== String(v.tickets)) { n.textContent = String(v.tickets); this.kick(n.parentElement!); }
    for (const d of c.querySelectorAll<HTMLElement>("[data-k]")) { const on = v.stamps.includes(d.dataset.k as CityKey); if (on && !d.classList.contains("on")) this.kick(d); d.classList.toggle("on", on); } c.setAttribute("aria-label", `${v.stamps.length} of 6 stamps, ${v.tickets} tickets`);
  }
  private kick(e: HTMLElement) { e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit"); }
  turn(p: number, round: number, v: Shown) { this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); this.left.textContent = `Round ${round}`; this.passport(v); }
  /** six stamps of the active traveler */
  passport(v: Shown) { this.pass.replaceChildren(...ORDER.map((k) => h("div", { class: "st" + (v.stamps.includes(k) ? " on" : ""), title: CITIES[k].name }, h("img", { src: this.sights[k], alt: "" }), h("b", {}, CITIES[k].code)))); this.pass.setAttribute("aria-label", `Passport: ${v.stamps.length} of 6 stamps`); }
  steps(n: number | null) { this.count.textContent = n ? String(n) : ""; this.count.classList.toggle("on", !!n); }
  clear() { this.act.replaceChildren(); }
  waiting(p: Player) { this.act.replaceChildren(h("p", { class: "who", style: `--c:${CHARA[p.chara].color}` }, `${p.name}'s turn`)); }
  roll(p: Player, send: (a: Action) => void) {
    const go = (a: Action) => { sfx.tap(); this.clear(); send(a); }, to = BOARD[flightTo(p)], can = p.tickets >= FARE, d = ahead(p.pos, to.id), name = to.city?.name ?? "START";
    const b = h("button", { class: "big", type: "button", onclick: () => go({ type: "roll" }) }, p.boost ? `Roll +${p.boost}` : "Roll"), f = h("button", { class: "fly", type: "button", disabled: !can, "aria-label": can ? `Fly to ${name} for ${FARE} tickets` : `Flying needs ${FARE} tickets`, onclick: () => go({ type: "fly" }) }, icon.plane(), h("b", {}, "Fly"), h("small", {}, icon.ticket(), `${Math.min(p.tickets, FARE)}/${FARE}`));
    this.act.replaceChildren(h("p", { class: "who", style: `--c:${CHARA[p.chara].color}` }, p.name === "You" ? "Your turn" : `${p.name}'s turn`, h("small", {}, `${name} in ${d}`)), h("div", { class: "go" }, b, f)); b.focus({ preventScroll: true });
  }
  private quit(done: () => void) { sfx.tap(); const m = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": "Quit game" }, h("div", { class: "box" }, h("h2", {}, "Quit this trip?"), h("p", {}, "Your progress will be lost."), h("div", { class: "row" }, h("button", { class: "sub", type: "button", onclick: () => { sfx.tap(); m.remove(); } }, "Keep playing"), h("button", { class: "ok", type: "button", onclick: done }, "Quit")))); this.root.append(m); (m.querySelector(".sub") as HTMLElement).focus(); }
  /** Short message. Call the returned function to remove it. */
  say(cls: string, title: string, text = "", extra: Child = null) { const e = h("div", { class: "say " + cls }, extra, h("div", {}, h("strong", {}, title), text ? h("span", {}, text) : null)); this.pop.replaceChildren(e); return () => { if (!e.isConnected) return; e.classList.add("out"); setTimeout(() => e.remove(), 200); }; }
  stamp(key: CityKey, who: string, n: number) { const c = CITIES[key]; return this.say("stamp-say", c.name, `${who} ${n}/6 stamps`, h("div", { class: "ink" }, h("img", { src: this.sights[key], alt: "" }), h("em", {}, c.code))); }
}
