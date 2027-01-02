import { announce, sfx, chime, type Chime, type Word } from "../audio.ts";
import { lang, t } from "../i18n.ts";
import { plan, PACE } from "../pace.ts";
import type { Glyph } from "../view/look.ts";
import { h, ic, type Child } from "./dom.ts";

/* The curtain between two scenes. It covers the whole window, above everything else, and says one thing at a time:
   it closes, the words come one after the other, it stays, and it opens on the next scene. There is only one, and it lives longer than a trip. */
export type Mood = "round" | "turn" | "next" | "event" | "good" | "bad" | "gold" | "mini" | "calm";
export interface Scene {
  mood: Mood; title: string; /** small line above, in the English of the game */ over?: string; /** the whole sentence, only read out: on the page it is a picture among the parts */ sub?: string; glyph?: Glyph; /** a picture above the words */ art?: Node | null; /** more parts, shown one by one after the title */ parts?: Child[];
  /** seconds from the first to the last frame. 0 = waits for Next, which appears after the last part */ sec: number; next?: string; /** sec 0, but after so many seconds it goes on by itself: others are waiting */ auto?: number;
  /** colours: of the traveler, or of the region */ me?: string; /** the view is hidden now: the moment to change it */ mid?: () => void; /** stays closed, because another scene follows at once */ more?: boolean; /** a button to make this turn go faster */ hurry?: () => void; /** what the announcer calls out together with the title */ voice?: Word; /** a name for the measurements */ id?: string;
}
const CHIME: Record<Mood, Chime> = { round: "bell", turn: "turn", next: "soft", event: "soft", good: "good", bad: "low", gold: "gold", mini: "bell", calm: "soft" };
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

class Curtain {
  private el = h("div", { class: "curtain", role: "dialog", "aria-modal": "true", "aria-live": "polite" }); private closed = false; private run = 0; private skip: (() => void) | null = null; private from: HTMLElement | null = null;
  /** how fast the game runs. Changes count at once, also in the middle of a scene. */
  speed: () => number = () => 1;
  /** nothing of the game can be seen */
  get covers() { return this.closed; }
  get busy() { return this.el.isConnected; }
  constructor() { this.el.addEventListener("click", (e) => { if (!(e.target as Element).closest("button")) this.skip?.(); }); this.el.addEventListener("keydown", (e) => { if (e.key === "Tab") { const all = [...this.el.querySelectorAll<HTMLElement>("button")]; e.preventDefault(); all[(all.indexOf(document.activeElement as HTMLElement) + 1) % all.length]?.focus(); } }); }
  /** Real seconds, stretched or pressed by the speed of the game */
  private pass(sec: number, id: number, tap?: Promise<void>, floor = 0): Promise<void> {
    let left = sec, old = performance.now(), real = 0, over = false; void tap?.then(() => (over = true));
    return new Promise((ok) => { const go = () => { const n = performance.now(); left -= ((n - old) / 1000) * this.speed(); real += (n - old) / 1000; old = n; if (id !== this.run || over || (left <= 0 && real >= floor)) ok(); else setTimeout(go, Math.max(8, Math.min(60, Math.max(left / this.speed(), floor - real) * 1000))); }; void tap?.then(go); go(); });
  }
  private shield(on: boolean) { const u = document.getElementById("ui"); if (u) u.inert = on; }
  /** Shows one scene from closing to opening */
  async play(s: Scene): Promise<void> {
    const id = ++this.run, el = this.el, quick = calm(), was = this.closed && el.isConnected, still = s.sec === 0, words: HTMLElement[] = [], put = (c: string, ...k: Child[]) => { const x = h("div", { class: "part " + c }, ...k); words.push(x); return x; };
    if (!was) this.from = document.activeElement as HTMLElement | null;
    const head = put("lead", s.art ? h("div", { class: "art" }, s.art) : s.glyph ? h("i", { class: "g" }, ic(s.glyph)) : null, h("strong", { style: lang() === "ja" ? `font-size:clamp(24px,calc(68vw / ${Math.max(6, s.title.length)}),72px)` : undefined }, s.title), h("i", { class: "rule", "aria-hidden": "true" }));  for (const x of s.parts ?? []) if (x) put("more", x);
    const P = plan(still ? 0 : s.sec, words.length, quick), gap = still ? 0.8 : P.gap, foot = h("div", { class: "foot" }), page = h("div", { class: "page" }, s.sub ? h("p", { class: "sr" }, s.sub) : null, ...words), bg = h("div", { class: "bg", "aria-hidden": "true" }, h("i", { class: "ring" }), h("i", { class: "ring b" }), s.mood === "gold" ? h("div", { class: "sparks" }, ...Array.from({ length: 22 }, (_, i) => h("i", { style: `left:${(i * 37 + 11) % 100}%;animation-delay:${((i * 0.37) % 3).toFixed(2)}s;animation-duration:${3 + ((i * 7) % 5) * 0.5}s` }))) : null);
    el.className = `curtain m-${s.mood}${was ? " held" : ""}${quick ? " still" : ""}`; el.style.setProperty("--me", s.me ?? "#ffe08a"); el.dataset.scene = s.id ?? s.mood; el.dataset.phase = "close"; el.setAttribute("aria-label", s.title); if (!was) el.style.setProperty("--in", `${Math.max(0.2, P.shut / this.speed())}s`); el.replaceChildren(bg, page, foot); document.body.append(el); this.shield(true);
    if (s.hurry) foot.append(this.button("faster", () => { s.hurry!(); (foot.querySelector(".faster") as HTMLElement | null)?.classList.add("on"); }, [ic("play"), ic("play")], t("Faster")));
    el.tabIndex = -1; el.focus({ preventScroll: true }); const t0 = performance.now(), floor = PACE.least;
    await this.pass(P.shut, id, undefined, was ? 0 : 0.22); if (id !== this.run) return; el.dataset.phase = "full"; this.closed = true; s.mid?.(); chime(CHIME[s.mood]); if (s.voice) announce(s.voice);
    for (const [i, w] of words.entries()) { if (i) await this.pass(gap, id); if (id !== this.run) return; w.classList.add("on"); if (i > 1) sfx.tick(); w.scrollIntoView?.({ block: "nearest" }); }
    void head; let go: () => void = () => {}; const tap = new Promise<void>((ok) => (go = ok));
    if (still) { await this.pass(Math.max(0.7, PACE.result - PACE.open - 0.1 - P.shut - gap * (words.length - 1)), id); if (id !== this.run) return; const b = this.button("main" + (s.auto ? " auto" : ""), go, [s.next ?? t("Next")]); if (s.auto) b.style.setProperty("--auto", `${s.auto}s`); foot.replaceChildren(b); el.dataset.phase = "wait"; b.focus({ preventScroll: true }); if (s.auto) { await Promise.race([tap, new Promise((ok) => setTimeout(ok, s.auto! * 1000))]); if (id !== this.run) return; } else await tap; }
    else { // everything is on screen: from here a tap may go on
      const hold = P.rest + (s.more ? P.open : 0); await this.pass(Math.min(0.9, hold), id); if (id !== this.run) return; this.skip = go; el.dataset.phase = "rest"; await this.pass(Math.max(0, hold - 0.9), id, tap, Math.max(0, floor - P.open - (performance.now() - t0) / 1000)); }
    this.skip = null; if (id !== this.run) return; if (s.more) return; await this.open(quick ? PACE.still : PACE.open);
  }
  private button(cls: string, on: () => void, kids: Child[], label?: string) { return h("button", { type: "button", class: cls, "aria-label": label, onclick: (e: Event) => { e.stopPropagation(); sfx.tap(); on(); } }, ...kids); }
  /** Opens on whatever is behind it now */
  async open(sec = calm() ? PACE.still : PACE.open) {
    if (!this.el.isConnected) return; const id = ++this.run, v = Math.min(2.4, this.speed()); this.closed = false; this.el.dataset.phase = "open"; this.el.style.setProperty("--out", `${sec / v}s`); this.el.classList.add("out"); this.shield(false); await this.pass((sec / v) * this.speed(), id); if (id === this.run) this.gone();
  }
  /** The trip is over or was left: away at once */
  clear() { this.run++; this.gone(); }
  private gone() { this.closed = false; this.skip = null; this.el.remove(); this.el.replaceChildren(); this.shield(false); if (this.from?.isConnected && !document.querySelector(".modal")) this.from.focus({ preventScroll: true }); this.from = null; }
}
export const curtain = new Curtain();
