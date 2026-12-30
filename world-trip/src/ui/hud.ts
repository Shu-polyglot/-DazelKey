import { BOARD, CITIES, goal, leadsTo, place, placeId, START, steps } from "../core/board.ts";
import { eventOf, type Answer, type Effect } from "../core/events.ts";
import { BONUS_COINS, canPhoto, canTurn, exits, fare, HOT_COINS, MAX_INCOME, maxPlay, PHOTO_COST, PHOTO_SET, rides } from "../core/game.ts";
import type { Action, Card, GameState, Mode, Player, Ride, SpaceKind } from "../core/types.ts";
import { PERK, PLACES } from "../core/world.ts";
import { BRANCH, drawFace, KIND, MODE, type Glyph } from "../view/look.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, toggle } from "../audio.ts";
import { h, ic, icon, type Child } from "./dom.ts";

/** What has been replayed on screen so far, not the live game state */
export interface Shown { coins: number; stamps: string[]; photos: string[]; hand: Card[]; pass: boolean; tired: boolean; pos: number; hots: number }
export interface Pictures { faces: string[]; sight: (key: string) => string; snap: (chara: number, key: string) => string }
/** What the buttons can ask the 3D view to do */
export interface Wish { ends: (n: number | null) => void; ride: (r: Ride | null) => void; look: (key: string | number | null) => void; map: (on: boolean) => void; follow: () => void; speed: () => boolean; quit: () => void }

const tap = <T extends unknown[]>(f: (...a: T) => void) => (...a: T) => { sfx.tap(); f(...a); };
const btn = (cls: string, on: () => void, kids: Child[], more: Record<string, unknown> = {}) => h("button", { class: cls, type: "button", onclick: tap(on), ...more }, ...kids);
const chip = (g: Glyph, text: string, cls = "") => h("span", { class: "chip " + cls }, ic(g), text);
const s1 = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** The promise on a button, drawn from the same data the rules use */
export function effects(f: Effect): HTMLElement[] {
  const o: HTMLElement[] = []; if (f.c) o.push(chip("coin", (f.c > 0 ? "+" : "−") + Math.abs(f.c), f.c > 0 ? "gold" : "bad")); if (f.d) o.push(chip("card", "+" + f.d, "ink")); if (f.w) o.push(chip("walk", f.w > 0 ? `Go ${f.w}` : `Back ${-f.w}`, f.w > 0 ? "go" : "bad"));
  if (f.fly) o.push(chip("plane", f.fly === "goal" ? "Free flight" : "Mystery flight", "plane")); if (f.photo) o.push(chip("camera", "Free photo", "ink")); if (f.pass) o.push(chip("pass", "Free ride", "go")); if (f.take) o.push(chip("coin", `+${f.take} from the leader`, "gold")); if (f.all) o.push(chip("all", `Others +${f.all}`, "")); if (f.z) o.push(chip("tired", "1 card next turn", "bad")); if (!o.length) o.push(h("span", { class: "chip" }, "Nothing")); return o;
}
const odds = (a: Answer) => a.out.length === 1 ? h("span", { class: "fx" }, ...effects(a.out[0].fx)) : h("span", { class: "odds" }, ...a.out.map((x, i) => h("span", { class: "fx " + (i ? "lose" : "win") }, h("b", {}, `${Math.round(x.p * 100)}%`), ...effects(x.fx))));
export const looks = (id: string) => (id.startsWith("place:") ? KIND[BOARD[placeId(id.slice(6))].kind] : KIND[id.split(":")[0] as SpaceKind]);

export function modal(root: HTMLElement, label: string, cls: string, ...kids: Child[]) { const m = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": label }, h("div", { class: "box " + cls }, ...kids)); root.append(m); (m.querySelector("button") as HTMLElement | null)?.focus({ preventScroll: true }); return m; }
export function howTo(root: HTMLElement) {
  sfx.tap(); const R: [SpaceKind, string][] = [["city", "Get here or pass through: you get the stamp."], ["stop", "Has its own story and a souvenir photo."], ["bonus", `Take ${BONUS_COINS} coins.`], ["chance", "Something happens. You choose what to do."], ["market", "Swap coins for speed."], ["rest", "Fill up your hand."], ["festival", "A party with prizes."]], line = (g: Glyph, t: string, x: string) => h("li", {}, h("i", { class: "g" }, ic(g)), h("span", {}, h("b", {}, t + " "), x));
  const m = modal(root, "How to play", "how", h("h2", {}, "How to play"), h("p", { class: "lead" }, "Stamp all 6 cities, in any order. Then be first back at START. The bar at the top shows what is missing; tap a city to see where it is."),
    h("ul", { class: "rules" }, line("card", "Cards", "Play up to 3 to walk exactly that far. You get 2 new ones every turn."), line("die", "Die", "Roll 1 to 6 instead and keep your cards."), line("walk", "Forks", "At every place you pick the road, or stop there."), line("train", "Rides", "Pay with coins. After a bus, train or ferry you still move."), line("camera", "Photos", `${PHOTO_COST} coins each. Every photo pays you 1 coin per turn, up to ${MAX_INCOME}. Every ${PHOTO_SET}rd one is a free ride.`), line("hot", "Hot spots", `Three places glow with a red beam. First to stop there gets ${HOT_COINS} coins and a free photo. Then the beam moves.`)),
    h("h3", {}, "Spaces"), h("ul", { class: "spaces" }, ...R.map(([k, t]) => { const c = drawFace(k, 128); c.setAttribute("aria-hidden", "true"); return h("li", {}, c, h("span", {}, t)); })), h("p", { class: "tip" }, "Drag to look around, pinch or scroll to zoom. Follow brings the camera back to the traveler."), btn("main", () => m.remove(), ["Got it"]));
}

export class Hud {
  private root: HTMLElement; private pic: Pictures; private wish: Wish; private players: Player[] = []; private cards: HTMLElement[] = []; shown: Shown[] = []; private active = 0; private seats: readonly number[] = [];
  private top = h("div", { class: "top" }); private goals = h("div", { class: "goals" }); private tools = h("div", { class: "tools" }); private pop = h("div", { class: "pop", "aria-live": "polite" }); private field = h("div", { class: "field" }); private dock = h("section", { class: "dock", "aria-label": "Your choices" }); private round = h("span", {}); private back3d: HTMLElement; private roundNo = 1;
  private count = h("div", { class: "count", "aria-hidden": "true" }); private arrows: { b: HTMLElement; a: number }[] = []; private keep: (() => void) | null = null; private mapOn = false; private mapBtn: HTMLElement; private fast = false; onLayout: (l: number, t: number, r: number, b: number) => void = () => {}; private ro: ResizeObserver;
  constructor(root: HTMLElement, pic: Pictures, wish: Wish) {
    this.root = root; this.pic = pic; this.wish = wish; this.mapBtn = btn("tool", () => this.map(!this.mapOn), [icon.map(), h("small", {}, "Map")]);
    this.tools.append(this.mapBtn, btn("tool", () => this.album(this.seats.includes(this.active) ? this.active : (this.seats[0] ?? 0)), [ic("camera"), h("small", {}, "Album")]), btn("tool", () => this.menu(), [icon.menu(), h("small", {}, "Menu")])); this.back3d = btn("follow", () => this.wish.follow(), [icon.aim(), "Follow"]); this.back3d.hidden = true; this.field.append(this.count, this.pop, this.back3d);
    this.ro = new ResizeObserver(() => this.layout()); addEventListener("resize", this.relayout);
  }
  /** the player is looking around by hand */
  free3d(on: boolean) { this.back3d.hidden = !on || this.mapOn; }
  private relayout = () => this.layout();
  free() { this.ro.disconnect(); removeEventListener("resize", this.relayout); }
  mount(s: GameState, shown: Shown[], seats: readonly number[]) {
    this.players = s.players; this.shown = shown; this.seats = seats; this.cards = s.players.map((p) => h("div", { class: "who", style: `--c:${CHARA[p.chara].color}` }, h("img", { src: this.pic.faces[p.chara], alt: "" }), h("b", { class: "nm" }, p.name), h("span", { class: "st" }, ic("city"), h("i", {}, "0")), h("span", { class: "co" }, ic("coin"), h("i", {}, "0"))));
    this.top.replaceChildren(...this.cards); this.root.replaceChildren(this.field, this.top, this.goals, this.tools, this.dock); for (const e of [this.dock, this.goals, this.top]) this.ro.observe(e); s.players.forEach((p) => this.refresh(p.id)); this.layout();
  }
  /** Tells the camera which part of the screen is free */
  private layout() {
    const d = this.dock.getBoundingClientRect(), t = this.top.getBoundingClientRect(), g = this.goals.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = W > H; const l = side ? t.right + 6 : 0, T = side ? 8 : g.bottom + 4, r = side ? W - d.left : 0, b = side ? 8 : H - d.top; if (!d.width) return; this.field.style.cssText = `left:${l}px;top:${T}px;right:${r}px;bottom:${b}px`; this.onLayout(l, T, r, b);
  }
  private kick(e: Element | null) { if (!e) return; e.classList.remove("hit"); void (e as HTMLElement).offsetWidth; e.classList.add("hit"); }
  /** show the numbers of a player, and give changed ones a little jump */
  refresh(p: number) {
    const v = this.shown[p], c = this.cards[p]; for (const [q, n] of [[".st i", v.stamps.length], [".co i", v.coins]] as [string, number][]) { const e = c.querySelector(q)!; if (e.textContent !== String(n)) { if (q === ".co i" && c.isConnected && this.seen[p]) { const d = n - Number(e.textContent), f = h("em", { class: "delta" + (d < 0 ? " minus" : "") }, (d < 0 ? "−" : "+") + Math.abs(d)); c.querySelectorAll(".delta").forEach((x) => x.remove()); c.append(f); setTimeout(() => f.remove(), 1300); } e.textContent = String(n); this.kick(e.parentElement); } } this.seen[p] = true; c.setAttribute("aria-label", `${this.players[p].name}: ${v.stamps.length} of 6 stamps, ${s1(v.coins, "coin")}`); if (p === this.active) this.passport();
  }
  private seen: boolean[] = [];
  /** the hunt: which cities are stamped, which one is closest now. Tap one to see it on the map. */
  private passport() { const v = this.shown[this.active], had = this.goals.childElementCount, all = v.stamps.length === 6, near = BOARD[goal(v.pos, v.stamps)].place!.key, see = (k: string) => { this.map(true); this.wish.look(k); }; this.round.replaceChildren(h("b", {}, `${v.stamps.length}/6`), `Round ${this.roundNo}`); this.round.className = "round"; this.goals.replaceChildren(this.round, ...CITIES.map((k) => btn("goal" + (v.stamps.includes(k) ? " on" : "") + (k === near ? " next" : ""), () => see(k), [ h("img", { src: this.pic.sight(k), alt: "" }), h("b", {}, place(k).code), v.stamps.includes(k) ? icon.check() : null], { "aria-label": `${place(k).name}: ${v.stamps.includes(k) ? "stamped" : k === near ? "next stamp" : "stamp missing"}. Show on the map` })), btn("goal home" + (all ? " now" : ""), () => see("start"), [ic("start"), h("b", {}, "START")], { "aria-label": "START. Show on the map" })); if (!had) this.layout(); }
  turn(p: number, round: number) { this.active = p; this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); this.roundNo = round; this.root.style.setProperty("--me", CHARA[this.players[p].chara].color); this.passport(); }
  steps(n: number | null) { this.count.textContent = n ? String(n) : ""; this.count.classList.toggle("on", !!n); }

  /* ---- dock ---- */
  private set(cls: string, ...kids: Child[]) { this.clearArrows(); this.dock.className = "dock " + cls; this.dock.replaceChildren(...kids.filter((x): x is Node => !!x)); this.dock.scrollTop = 0; }
  /** hides everything but the header, so the whole board can be seen */
  private fold() { const b = btn("back fold", () => { const f = this.dock.classList.toggle("folded"); b.setAttribute("aria-label", f ? "Show choices" : "Hide choices"); b.setAttribute("aria-expanded", String(!f)); }, [icon.fold()], { "aria-label": "Hide choices", "aria-expanded": "true" }); return b; }
  private head(p: Player, title: string, sub: Child, ...right: Child[]) { return h("header", {}, h("img", { src: this.pic.faces[p.chara], alt: "" }), h("div", { class: "tt" }, h("h2", {}, title), sub), h("span", { class: "right" }, ...right)); }
  private back(label: string, on: () => void) { return btn("back", on, [icon.close()], { "aria-label": label }); }
  /** while the game is moving: whose turn it is and what they are doing */
  busy(p: Player, text: string) { this.show(() => this.set("idle", this.head(p, p.name === "You" ? "Your turn" : `${p.name}'s turn`, null, h("span", { class: "doing" }, text)))); }
  private show(f: () => void) { this.keep = f; if (!this.mapOn) f(); }

  move(s: GameState, send: (a: Action) => void) { this.show(() => this.drawMove(s, send)); }
  private drawMove(s: GameState, send: (a: Action) => void, sel: number[] = []) {
    const p = s.players[s.turn], g = goal(p.pos, p.stamps), d = steps(p.pos, g), R = rides(s), max = maxPlay(p), go = (a: Action) => { this.wish.ends(null); send(a); }, main = btn("main", () => go({ type: "play", cards: sel }), []), hand = h("div", { class: "hand", role: "group", "aria-label": "Your cards" });
    const draw = () => { const n = sel.reduce((t, i) => t + p.hand[i], 0); hand.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(sel.includes(i)))); main.textContent = n ? `Move ${n}` : max === 1 ? "Pick 1 card" : "Pick 1–3 cards"; (main as HTMLButtonElement).disabled = !n; this.wish.ends(n || null); };
    hand.append(...p.hand.map((v, i) => btn("num n" + v, () => { sel = sel.includes(i) ? sel.filter((x) => x !== i) : max === 1 ? [i] : sel.length < max ? [...sel, i] : [...sel.slice(1), i]; draw(); }, [String(v)], { "aria-label": `Card ${v}` })));
    const c = BOARD[g].place!, open = R.length && R.some((r) => fare(p, r) <= p.coins); this.wish.ride(null);
    this.set("move", this.head(p, p.name === "You" ? "Your turn" : `${p.name}'s turn`, h("p", { class: "aim" }, p.tired ? h("em", {}, "Tired: 1 card. ") : null, s.rode ? "Move on, or stay here." : h("span", {}, g === START ? "Race home to " : "Next stamp ", h("b", {}, c.kind === "start" ? "START" : c.name), `, ${s1(d, "step")}`)), p.pass ? chip("pass", "Free ride", "go") : null, chip("coin", String(p.coins), "gold"), this.fold()), hand,
      h("div", { class: "row" }, main, btn("mini", () => go({ type: "roll" }), [h("i", { class: "pips" }), "Roll"], { "aria-label": "Roll the die, 1 to 6" }),
        s.rode ? btn("mini", () => go({ type: "stop" }), [ic("stop"), "Stay"]) : null, R.length ? btn("mini ride" + (open ? "" : " dim"), () => this.travel(s, send), [ic("plane"), "Travel"]) : null, canTurn(s) ? btn("mini", () => go({ type: "back" }), [icon.arrow(180), "Turn"], { "aria-label": "Turn around" }) : null)); draw();
  }
  private badges(p: Player, s: GameState, k: string) { return [place(k).kind === "city" && !p.stamps.includes(k) ? h("i", { class: "bd stamp", title: "Stamp" }, ic("city")) : null, s.hot.includes(k) ? h("i", { class: "bd hot", title: "Hot spot" }, ic("hot")) : null, k !== "start" && !p.photos.includes(k) && !s.hot.includes(k) ? h("i", { class: "bd cam", title: "New photo" }, ic("camera")) : null, k === "start" && p.stamps.length === 6 ? h("i", { class: "bd home", title: "Home" }, ic("start")) : null]; }
  private travel(s: GameState, send: (a: Action) => void) { this.wish.ends(null); this.show(() => this.drawTravel(s, send)); }
  private drawTravel(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], R = rides(s), modes = [...new Set(R.map((r) => r.mode))]; let mode: Mode = modes.find((m) => R.some((r) => r.mode === m && fare(p, r) <= p.coins)) ?? modes[0], pick: Ride | null = null; const tabs = h("div", { class: "tabs", role: "group", "aria-label": "How to travel" }), list = h("div", { class: "dests", role: "group", "aria-label": "Where to" }), note = h("p", { class: "note" }), main = btn("main", () => { this.wish.ends(null); send({ type: "ride", i: R.indexOf(pick!) }); }, []);
    const draw = () => {
      const mine = R.filter((r) => r.mode === mode), wind = mode === "balloon"; if (wind || mine.length === 1) pick = mine[0]; const c = fare(p, mine[0]), ok = c <= p.coins; this.dock.style.setProperty("--m", MODE[mode].color); note.textContent = PERK[mode].note + ".";
      tabs.replaceChildren(...modes.map((m) => { const f = fare(p, R.find((r) => r.mode === m)!); return btn("tab", () => { if (mode !== m) { mode = m; pick = null; this.wish.ride(null); draw(); } }, [ic(m), h("b", {}, PERK[m].name), h("small", {}, f ? ic("coin") : null, f ? String(f) : "Free")], { style: `--m:${MODE[m].color}`, "aria-pressed": String(m === mode) }); }));
      list.replaceChildren(...(wind ? mine[0].to.map((k) => h("span", { class: "dest" }, place(k).name, ...this.badges(p, s, k))) : mine.map((r) => btn("dest", () => { pick = r; draw(); }, [r.to[0] === "start" ? "START" : place(r.to[0]).name, ...this.badges(p, s, r.to[0])], { "aria-pressed": String(pick === r) }))));
      main.replaceChildren(...(!ok ? [`Needs ${s1(c, "coin")}`] : !pick ? ["Choose where to go"] : [wind ? "Take off" : `${PERK[mode].name} to ${pick.to[0] === "start" ? "START" : place(pick.to[0]).name}`, h("small", {}, c ? ic("coin") : null, c ? String(c) : "Free")])); (main as HTMLButtonElement).disabled = !ok || !pick; if (pick) this.wish.ride(pick);
    };
    this.set("travel", this.head(p, "Travel", note, chip("coin", String(p.coins), "gold"), this.back("Back", () => { this.wish.ride(null); this.wish.look(null); this.move(s, send); })), tabs, list, h("div", { class: "row" }, main)); draw();
  }
  /** One button per road. The arrow on the map and in the list have the same color and direction. */
  fork(s: GameState, dir: (id: number) => number, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], w = s.walk!, g = goal(p.pos, p.stamps), E = exits(s).map((to, i) => ({ to, i, end: leadsTo(p.pos, to), a: dir(to) })), best = Math.min(...E.map((e) => (g === START || CITIES.includes(BOARD[g].place!.key) ? steps(e.to, g) : 0)));
      this.set("fork", this.head(p, "Which way?", h("p", { class: "aim" }, w.fresh ? "Pick a road." : "Pick a road, or stop here."), h("span", { class: "chip ink" }, ic("walk"), `${w.left} left`), this.fold()),
        h("div", { class: "ways" }, ...E.map((e) => btn("way", () => send({ type: "go", to: e.to }), [h("i", { class: "ar", style: `--b:${BRANCH[e.i % 6]}` }, icon.arrow(e.a)), h("span", {}, h("b", {}, e.end.id === START ? "START" : e.end.place.name), h("small", {}, s1(e.end.steps, "step"), steps(e.to, g) === best ? h("u", {}, g === START ? "way home" : `to ${BOARD[g].place!.code}`) : null)), h("span", { class: "bds" }, ...this.badges(p, s, e.end.place.key))])), w.fresh ? null : btn("way stay", () => send({ type: "stop" }), [h("i", { class: "ar" }, ic("stop")), h("span", {}, h("b", {}, "Stop here"), h("small", {}, w.quiet ? "end your turn" : BOARD[p.pos].place!.name)), h("span", { class: "bds" }, ...(w.quiet ? [] : this.badges(p, s, BOARD[p.pos].place!.key)))])));
      this.arrows = E.map((e) => { const b = btn("arrow", () => send({ type: "go", to: e.to }), [icon.arrow(e.a)], { style: `--b:${BRANCH[e.i % 6]}`, "aria-label": `Go to ${e.end.place.name}` }); this.field.append(b); return { b, a: e.a }; }); // keep neighbours apart
      const A = [...this.arrows].sort((x, y) => x.a - y.a); for (let k = 0; k < 30; k++) A.forEach((x, i) => { if (A.length < 2) return; const y = A[(i + 1) % A.length], d = (((y.a - x.a) % 360) + 360) % 360; if (d < 46) { x.a -= (46 - d) / 2; y.a += (46 - d) / 2; } });
    });
  }
  /** keeps the arrows around the traveler; x, y in screen pixels */
  ringArrows(x: number, y: number) { if (!this.arrows.length) return; const f = this.field.getBoundingClientRect(), r = Math.min(112, Math.min(f.width, f.height) * 0.36); for (const { b, a } of this.arrows) { const t = (a * Math.PI) / 180; const top = Math.max(4, document.querySelector(".goals")!.getBoundingClientRect().bottom - f.top + 4), Y = Math.max(top, Math.min(f.height - 52, y - f.top - Math.cos(t) * r - 24)), clear = innerWidth <= innerHeight && Y < 190 ? 112 : 52; b.style.transform = `translate(${Math.max(4, Math.min(f.width - clear, x - f.left + Math.sin(t) * r - 24))}px,${Y}px)`; } }
  private clearArrows() { for (const { b } of this.arrows) b.remove(); this.arrows = []; }
  event(s: GameState, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], id = s.event!, e = eventOf(id), k = looks(id), c = BOARD[p.pos].place; this.dock.style.setProperty("--k", k.color); this.dock.style.setProperty("--ki", k.ink); const gl: Glyph = id.startsWith("place:") ? "stop" : id.startsWith("chance") ? "chance" : id.startsWith("market") ? "market" : id.startsWith("rest") ? "rest" : "festival";
      this.set("event", h("header", {}, h("i", { class: "g" }, ic(c?.kind === "start" ? "start" : c?.kind === "city" ? "city" : gl)), h("div", { class: "tt" }, h("h2", {}, e.title), h("p", { class: "note" }, e.text)), h("span", { class: "right" }, chip("coin", String(p.coins), "gold"), this.fold())),
        canPhoto(s) ? btn("photo", () => send({ type: "photo" }), [ic("camera"), h("span", {}, h("b", {}, "Souvenir photo"), h("small", {}, p.photos.length < MAX_INCOME ? "Pays 1 coin every turn" : `${PHOTO_SET - (p.photos.length % PHOTO_SET)} more for a free ride`)), chip("coin", "−" + PHOTO_COST, "gold")]) : null,
        h("div", { class: "answers" }, ...e.answers.map((a, i) => btn("answer", () => send({ type: "choose", i }), [h("span", { class: "l" }, h("b", {}, a.label), a.cost ? chip("coin", "−" + a.cost, a.cost > p.coins ? "bad" : "pay") : null), odds(a)], { disabled: a.cost > p.coins }))));
    });
  }

  /* ---- map ---- */
  map(on: boolean) {
    if (on === this.mapOn) return; this.mapOn = on; this.mapBtn.classList.toggle("on", on); this.clearArrows(); this.wish.map(on); this.back3d.hidden = true; if (!on) { this.keep?.(); return; }
    const jump = (k: string | number, kids: Child[], cls = "") => btn("dest " + cls, () => this.wish.look(k), kids), hot = this.hotNow; this.set("map", h("header", {}, h("i", { class: "g" }, icon.map()), h("div", { class: "tt" }, h("h2", {}, "World map"), h("p", { class: "note" }, "Drag, pinch, or tap a stamp or a name.")), h("span", { class: "right" }, this.back("Close map", () => this.map(false)))), h("h3", {}, "Hot spots now"), h("div", { class: "dests" }, ...hot.map((k) => jump(k, [place(k).name, h("i", { class: "bd hot" }, ic("hot"))]))), h("h3", {}, "Travelers"), h("div", { class: "dests" }, ...this.players.map((p) => jump(p.id, [h("img", { src: this.pic.faces[p.chara], alt: "" }), p.name]))));
  }
  hotNow: string[] = [];

  /* ---- album, menu ---- */
  private album(who: number) {
    this.root.querySelector(".modal")?.remove(); const v = this.shown[who], p = this.players[who], n = v.photos.length, m = modal(this.root, "Photo album", "album", h("header", {}, h("h2", {}, "Photo album"), this.back("Close album", () => m.remove())), h("div", { class: "tabs" }, ...this.players.map((q) => btn("tab face", () => this.album(q.id), [h("img", { src: this.pic.faces[q.chara], alt: "" }), h("b", {}, q.name), h("small", {}, String(this.shown[q.id].photos.length))], { style: `--m:${CHARA[q.chara].color}`, "aria-pressed": String(q.id === who) }))),
      h("p", { class: "note" }, n ? `${s1(n, "photo")}. ${s1(Math.min(n, MAX_INCOME), "coin")} every turn. ${s1(PHOTO_SET - (n % PHOTO_SET), "more photo")} for the next free ride.` : `No photos yet. Stop at a place and take one for ${PHOTO_COST} coins, or win one at a hot spot.`),
      h("div", { class: "pics" }, ...[...PLACES.slice(1)].sort((a, b) => Number(v.photos.includes(b.key)) - Number(v.photos.includes(a.key))).map((c) => { const on = v.photos.includes(c.key); return h("figure", { class: on ? "" : "none" }, on ? btn("zoom", () => { const z = modal(this.root, `${p.name} in ${c.name}`, "big", h("img", { src: this.pic.snap(p.chara, c.key), alt: "" }), h("h2", {}, c.name), h("p", {}, c.sight), btn("main", () => z.remove(), ["Back to the album"])); }, [h("img", { src: this.pic.snap(p.chara, c.key), alt: `${p.name} at ${c.sight}` })], { "aria-label": `Look at the photo of ${c.name}` }) : h("i", {}, ic("camera")), h("figcaption", {}, h("b", {}, c.name), h("small", {}, c.sight))); })));
  }
  private menu() {
    const snd = btn("item", () => { snd.lastChild!.textContent = toggle() ? "On" : "Off"; }, ["Sound", h("em", {}, this.sound ? "On" : "Off")]); snd.addEventListener("click", () => (this.sound = !this.sound)); const sp = btn("item", () => { this.fast = this.wish.speed(); sp.lastChild!.textContent = this.fast ? "×2" : "×1"; }, ["Speed", h("em", {}, this.fast ? "×2" : "×1")]);
    const m = modal(this.root, "Menu", "menu", h("h2", {}, "Paused"), btn("main", () => m.remove(), ["Keep playing"]), btn("item", () => { m.remove(); howTo(this.root); }, ["How to play"]), snd, sp, btn("item leave", () => { m.remove(); const q = modal(this.root, "Quit game", "", h("h2", {}, "Quit this trip?"), h("p", {}, "Your progress will be lost."), h("div", { class: "row" }, btn("second", () => q.remove(), ["Keep playing"]), btn("main", () => this.wish.quit(), ["Quit"]))); }, ["Quit game"]));
  }
  private sound = true;

  /* ---- messages ---- */
  /** Short message over the map. Call the returned function to remove it. */
  say(cls: string, title: string, text = "", extra: Child = null, chips: HTMLElement[] = []) { const e = h("div", { class: "say " + cls }, extra, h("div", {}, h("strong", {}, title), text ? h("span", {}, text) : null, chips.length ? h("p", { class: "fx" }, ...chips) : null)); this.pop.replaceChildren(e); return () => { if (!e.isConnected) return; e.classList.add("out"); setTimeout(() => e.remove(), 180); }; }
  stamp(k: string, who: string, n: number) { return this.say("stamp-say", place(k).name, `${who} ${n} of 6 stamps`, h("div", { class: "seal" }, h("img", { src: this.pic.sight(k), alt: "" }), h("em", {}, place(k).code))); }
  polaroid(chara: number, k: string, n: number) { const e = h("div", { class: "say snap" }, h("img", { src: this.pic.snap(chara, k), alt: "" }), h("strong", {}, place(k).name), h("span", {}, n % PHOTO_SET ? `Photo ${n}` : `Photo ${n}: free ride!`)); this.pop.replaceChildren(e); return () => { e.classList.add("out"); setTimeout(() => e.remove(), 180); }; }
}
