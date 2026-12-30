import { ITEMS, localOf, region, REGION_OF, type Item } from "../core/regions.ts";
import { bagSize, levelOf, localIn, questOf, type Hero } from "../core/rpg.ts";
import { friendly, ITEM_ICON, itemChip, journal, localLook, quests, reward, step, whereLine } from "./rpg.ts";
import { BOARD, CITIES, goal, leadsTo, place, placeId, START, steps, toGo, walk } from "../core/board.ts";
import { canPhoto, canTurn, canUse, talks, eventNow, exits, fare, HOT_COINS, HOT_RARITY, MAX_INCOME, maxPlay, noTrick, PHOTO_COST, PHOTO_SET, rides, standing, TRICK, TRICK_ROUND, type NoTrick } from "../core/game.ts";
import { CAP, isSpecial, PITY, type Special } from "../core/special.ts";
import type { Action, Card, GameState, Mode, Player, Ride, SpaceKind, Trick } from "../core/types.ts";
import { PERK, PLACES } from "../core/world.ts";
import { lang, num, pct, nth, t } from "../i18n.ts";
import { minis } from "../store.ts";
import { BRANCH, KIND, MODE, type Glyph } from "../view/look.ts";
import { CHARA } from "../view/travelers.ts";
import { soundOn, toggle } from "../audio.ts";
import { h, ic, icon, type Child } from "./dom.ts";
import { capText, chip, help, odds, pityText, TRICK_ICON, TRICK_NAME, trickRule, trickText, who } from "./guide.ts";
import { miniList } from "./minigame.ts";
import { btn, modal, sheet } from "./modal.ts";
import type { Look } from "../avatar.ts";
import { isYou, lookOf, nameOf, placeName, turnOf } from "./names.ts";
import { dailySheet, passportSheet } from "./panels.ts";

/** What has been replayed on screen so far, not the live game state */
export interface Shown { coins: number; stamps: string[]; photos: string[]; hand: Card[]; pass: boolean; tired: boolean; pos: number; frozen: string[]; cold: boolean; bomb: boolean; shield: boolean; revenge: number | null; hero: Hero }
export interface Pictures { faces: string[]; sight: (key: string) => string; snap: (chara: number, key: string, look?: Look) => string; portrait: (look: Look) => string }
/** What the buttons can ask the 3D view to do */
export interface Wish { ends: (n: number | null) => void; ride: (r: Ride | null) => void; look: (key: string | number | null) => void; map: (on: boolean) => void; speed: () => boolean; quit: () => void }

export const looks = (id: string) => (id.startsWith("place:") ? KIND[BOARD[placeId(id.slice(6))].kind] : KIND[id.split(":")[0] as SpaceKind]);
const NO: Record<NoTrick, () => string> = { round: () => t("from round {n}", { n: TRICK_ROUND }), used: () => t("already used this turn"), self: () => "", behind: () => t("not ahead of you"), shield: () => t("safe for now"), poor: () => t("has no coins"), blocked: () => t("already limited"), coins: () => t("not enough coins"), right: () => t("no right to it") };
export const EMOJI = ["👏", "😂", "😱", "😭", "🔥", "🙏"];
const stop = (s: string) => s + (lang() === "ja" ? "。" : ".");
/** The colored bars at the edges of a window belong to the traveler */
const tint = (p: Player) => CHARA[p.chara].color;

export class Hud {
  private root: HTMLElement; private pic: Pictures; private wish: Wish; private players: Player[] = []; private cards: HTMLElement[] = []; shown: Shown[] = []; private active = 0; private seats: readonly number[] = [];
  private top = h("div", { class: "top" }); private goals = h("div", { class: "goals" }); private tools = h("div", { class: "tools" }); private obj = btn("obj", () => this.ranks(), []); private pop = h("div", { class: "pop", "aria-live": "polite" }); private field = h("div", { class: "field" }); private dock = h("section", { class: "dock", "aria-label": t("Your choices") }); private round = h("span", { class: "round" });
  private count = h("div", { class: "count", "aria-hidden": "true" }); private arrows: { b: HTMLElement; a: number }[] = []; private keep: (() => void) | null = null; private mapOn = false; private mapBtn: HTMLElement; private fast = false; onLayout: (l: number, t: number, r: number, b: number) => void = () => {}; private ro: ResizeObserver;
  constructor(root: HTMLElement, pic: Pictures, wish: Wish) {
    this.root = root; this.pic = pic; this.wish = wish; this.mapBtn = this.tool(icon.map(), "Map", () => this.map(!this.mapOn));
    this.tools.append(this.mapBtn, this.tool(ic("camera"), "Album", () => this.album(this.focus())), this.tool(icon.menu(), "Menu", () => this.menu())); this.more.append(this.tool(ic("quest"), "Journal", () => this.journal()), this.tool(ic("ranks"), "Ranks", () => this.ranks()), this.tool(ic("smile"), "React", () => this.reactions()), this.tool(ic("chance"), "Help", () => help(this.root, "Spaces"))); this.field.append(this.count, this.pop);
    this.ro = new ResizeObserver(() => this.layout()); addEventListener("resize", this.relayout);
  }
  private more = h("div", { class: "tools more" });
  private tool(i: Node, name: string, on: () => void) { return btn("tool", on, [i, h("small", {}, t(name))]); }
  /** The person the bars talk about: whoever plays now, or played last on this device */
  private me = 0; focus() { return this.me; }
  face(p: number) { const l = lookOf(this.players[p]); return l ? this.pic.portrait(l) : this.pic.faces[this.players[p].chara]; }
  private img(p: number) { return h("img", { src: this.face(p), alt: "" }); }
  private relayout = () => this.layout();
  free() { this.ro.disconnect(); removeEventListener("resize", this.relayout); }
  mount(s: GameState, shown: Shown[], seats: readonly number[]) {
    this.players = s.players; this.shown = shown; this.seats = seats; this.me = seats[0] ?? 0; this.cards = s.players.map((p) => h("div", { class: "who", style: `--c:${CHARA[p.chara].color}` }, h("span", { class: "fc" }, this.img(p.id), h("em", { class: "rk" }, "1"), p.kind === "human" ? h("small", { class: "lv" }, "Lv1") : null), h("b", { class: "nm" }, nameOf(p)), h("span", { class: "st" }, ic("city"), h("i", {}, "0")), h("span", { class: "co" }, ic("coin"), h("i", {}, "0")), h("span", { class: "go" }, ic("start"), h("i", {}, "0")), h("span", { class: "mk" })));
    this.top.replaceChildren(...this.cards); this.root.replaceChildren(this.field, this.top, this.goals, this.obj, this.tools, this.more, this.dock); for (const e of [this.dock, this.goals, this.obj, this.top]) this.ro.observe(e); s.players.forEach((p) => this.refresh(p.id)); this.layout();
  }
  /** Tells the camera which part of the screen is free */
  private layout() {
    const d = this.dock.getBoundingClientRect(), t = this.top.getBoundingClientRect(), g = this.obj.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = W > H; const l = side ? t.right + 6 : 0, T = side ? 8 : g.bottom + 4, r = side ? W - d.left : 0, b = side ? 8 : H - d.top; if (!d.width) return; this.field.style.cssText = `left:${l}px;top:${T}px;right:${r}px;bottom:${b}px`; this.onLayout(l, T, r, b);
  }
  private kick(e: Element | null) { if (!e) return; e.classList.remove("hit"); void (e as HTMLElement).offsetWidth; e.classList.add("hit"); }
  /** show the numbers of a player, and give changed ones a little jump */
  refresh(p: number) {
    const v = this.shown[p], c = this.cards[p]; for (const [q, n] of [[".st i", v.stamps.length], [".co i", v.coins], [".go i", this.left(p)]] as [string, number][]) { const e = c.querySelector(q)!; if (e.textContent !== String(n)) { e.textContent = String(n); this.kick(e.parentElement); } } c.querySelector(".mk")!.replaceChildren(...[v.cold ? ic("freeze") : null, v.bomb ? ic("bomb") : null, v.shield ? ic("pass") : null, v.revenge !== null ? ic("chance") : null].filter((x): x is Node => !!x)); const lv = c.querySelector(".lv"); if (lv && lv.textContent !== "Lv" + levelOf(v.hero.xp)) { lv.textContent = "Lv" + levelOf(v.hero.xp); this.kick(lv); } if (p === this.active) this.passport(); this.live();
  }
  /** Steps to the finish by the shortest way through all missing cities. Frozen stamps are on their way and count. */
  left(p: number) { const v = this.shown[p]; return toGo(v.pos, [...v.stamps, ...v.frozen]); }
  places() { return standing(this.shown); }
  /** Rank badges, and the bar with the goal: real numbers from the board, nothing else */
  live() {
    if (!this.cards.length) return; const R = this.places(), v = this.shown[this.me], own = [...v.stamps, ...v.frozen], g = goal(v.pos, own), n = v.stamps.length, hot = this.hotNow.map((k) => [k, walk(v.pos, placeId(k))] as const).sort((a, b) => a[1] - b[1])[0];
    this.cards.forEach((c, i) => { const w = this.shown[i]; c.querySelector(".rk")!.textContent = String(R[i]); c.querySelector(".go i")!.textContent = String(this.left(i)); c.setAttribute("aria-label", t("{name}: place {rank}, {stamps} of 6 stamps, {coins}, {left} to go", { name: nameOf(this.players[i]), rank: R[i], stamps: w.stamps.length, coins: num(w.coins, "coin"), left: num(this.left(i), "step") })); });
    const item = (cls: string, gl: Glyph, a: string, b: string, more = {}) => h("span", { class: "ob " + cls, ...more }, ic(gl), h("span", {}, a, h("b", {}, b))); this.obj.style.setProperty("--c", CHARA[this.players[this.me].chara].color);
    this.obj.setAttribute("aria-label", t("Your goal and progress. Open the standings."));
    this.obj.replaceChildren(h("span", { class: "win" }, n === 6 ? t("Goal: you have all 6 stamps. Be first back at START!") : t("Goal: collect 6 stamps, then be first back at START")), h("span", { class: "obs" }, this.seats.length > 1 ? this.img(this.me) : null, item("s", "city", "", t("{n} of 6", { n })), g !== START ? item("n", "stop", placeName(g) + " ", num(steps(v.pos, g), "step")) : null, hot ? item("h", "hot", placeName(hot[0]) + " ", hot[1] ? num(hot[1], "step") : t("here")) : null, quests(v.hero)[0] ? item("q", "quest", "", step(quests(v.hero)[0]), { title: t(questOf(quests(v.hero)[0].id).text) }) : null, item("f", "start", t("Finish") + " ", num(this.left(this.me), "step"))));
  }
  private passport() { const v = this.shown[this.active], had = this.goals.childElementCount, all = v.stamps.length === 6; this.goals.replaceChildren(this.round, ...CITIES.map((k) => h("span", { class: "goal" + (v.stamps.includes(k) ? " on" : ""), title: t(place(k).name) }, h("img", { src: this.pic.sight(k), alt: "" }), h("b", {}, place(k).code), v.stamps.includes(k) ? icon.check() : null)), h("span", { class: "goal home" + (all ? " now" : "") }, ic("start"), h("b", {}, t("START")))); if (!had) this.layout(); }
  turn(p: number, round: number) { this.active = p; if (this.seats.includes(p)) this.me = p; this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); this.round.textContent = t("Round {n}", { n: round }); this.live(); this.root.style.setProperty("--me", CHARA[this.players[p].chara].color); this.passport(); }
  steps(n: number | null) { this.count.textContent = n ? String(n) : ""; this.count.classList.toggle("on", !!n); }

  /* ---- dock ---- */
  private set(cls: string, ...kids: Child[]) { this.clearArrows(); this.dock.className = "dock " + cls; this.dock.replaceChildren(...kids.filter((x): x is Node => !!x)); this.dock.scrollTop = 0; }
  private head(p: Player, title: string, ...right: Child[]) { return h("header", {}, this.img(p.id), h("h2", {}, title), h("span", { class: "right" }, ...right)); }
  private back(label: string, on: () => void) { return btn("back", on, [icon.close()], { "aria-label": label }); }
  /** while the game is moving: whose turn it is and what they are doing */
  busy(p: Player, text: string) { this.show(() => this.set("idle", this.head(p, turnOf(p), h("span", { class: "doing" }, t(text))), this.seats.includes(p.id) ? null : h("p", { class: "next" }, this.until(p.id)))); }
  /** How long until a person on this device plays */
  private until(p: number) { const N = this.players.length; for (let d = 1; d <= N; d++) { const q = this.players[(p + d) % N]; if (!this.seats.includes(q.id)) continue; return isYou(q) ? (d === 1 ? t("Just watch. You are next.") : t("Just watch. Your turn comes after {n} more.", { n: d - 1 })) : d === 1 ? t("Just watch. {who} is next.", { who: nameOf(q) }) : t("Just watch. {who} comes after {n} more.", { who: nameOf(q), n: d - 1 }); } return ""; }
  private show(f: () => void) { this.keep = f; if (!this.mapOn) f(); }

  move(s: GameState, send: (a: Action) => void) { this.show(() => this.drawMove(s, send)); }
  private drawMove(s: GameState, send: (a: Action) => void, sel: number[] = []) {
    const p = s.players[s.turn], g = goal(p.pos, [...p.stamps, ...p.frozen]), d = steps(p.pos, g), R = rides(s), max = maxPlay(p), go = (a: Action) => { this.wish.ends(null); send(a); }, main = btn("main", () => go({ type: "play", cards: sel }), []), hand = h("div", { class: "hand", role: "group", "aria-label": t("Your cards") });
    const draw = () => { const n = sel.reduce((t, i) => t + p.hand[i], 0); hand.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(sel.includes(i)))); main.textContent = n ? t("Move {n}", { n: p.boost ? `${n} + ${p.boost}` : n }) : t("Pick cards"); (main as HTMLButtonElement).disabled = !n; this.wish.ends(n ? n + p.boost : null); };
    hand.append(...p.hand.map((v, i) => btn("num n" + v, () => { sel = sel.includes(i) ? sel.filter((x) => x !== i) : max === 1 ? [i] : sel.length < max ? [...sel, i] : [...sel.slice(1), i]; draw(); }, [String(v)], { "aria-label": t("Card {n}", { n: v }) })));
    const c = BOARD[g].place!, open = R.length && R.some((r) => fare(p, r) <= p.coins); this.wish.ride(null);
    this.set("move", this.head(p, turnOf(p), p.pass ? chip("pass", t("Free ride"), "go") : null, chip("coin", String(p.coins), "gold")), h("p", { class: "next" }, s.rode ? t("Next: move on, or stay here.") : p.tired ? t("Next: pick 1 card and move, or roll the die.") : t("Next: pick up to {n} cards and move, or roll the die.", { n: max })), this.state(p), whereLine(p.pos, s.month),
      h("p", { class: "aim" }, h("span", {}, g === START ? t("Race home:") : t("Best next stamp:"), " ", h("b", {}, placeName(c.key)), ` ${num(d, "step")}`), p.tired ? h("em", { class: "warn" }, t("1 card only")) : null), hand,
      h("div", { class: "row" }, main, btn("second", () => go({ type: "roll" }), [h("i", { class: "pips" }), t("Roll 1–6"), p.boost ? h("small", {}, "+" + p.boost) : null])),
      h("div", { class: "row wrap" }, s.rode ? btn("second", () => go({ type: "stop" }), [ic("stop"), t("Stay here")]) : null, R.length ? btn("second ride" + (open ? "" : " dim"), () => this.travel(s, send), [ic("plane"), t("Travel"), h("small", {}, num(new Set(R.flatMap((r) => r.to)).size, "place"))]) : null, canTurn(s) ? btn("second", () => go({ type: "back" }), [icon.arrow(180), t("Turn around")]) : null, btn("second bagb" + (p.hero.items.some((k) => canUse(s, k)) ? "" : " dim"), () => { this.wish.ends(null); this.show(() => this.drawBag(s, send)); }, [ic("bag"), t("Bag"), h("small", {}, `${p.hero.items.length}/${bagSize(p.hero)}`)]), this.trickButton(s, send))); draw();
  }
  /** The bag: one item per turn, before you move */
  private drawBag(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], I = [...new Set(p.hero.items)], late = (k: Item) => (k === "gear" ? t("in bad weather") : k === "sweets" ? t("while talking") : s.used ? t("1 item per turn") : t("no use right now")); this.dock.style.setProperty("--k", "#8a5cf0");
    this.set("bag", this.head(p, `${t("Bag")} ${p.hero.items.length}/${bagSize(p.hero)}`, this.back(t("Back"), () => this.move(s, send))), h("p", { class: "note" }, t("You can use 1 item per turn, before you move.")),
      I.length ? h("div", { class: "answers" }, ...I.map((k) => { const ok = canUse(s, k), n = p.hero.items.filter((x) => x === k).length; return btn("answer it", () => send({ type: "use", item: k }), [h("i", { class: "g" }, ic(ITEM_ICON[k])), h("span", { class: "l" }, h("b", {}, t(ITEMS[k].name) + (n > 1 ? ` ×${n}` : "")), h("small", {}, t(ITEMS[k].note))), h("span", { class: "chip " + (ok ? "go" : "") }, ok ? t("Use") : late(k))], { disabled: !ok, "data-item": k }); })) : h("p", { class: "note" }, t("Empty. Locals, markets, quests and events have things for you.")));
  }
  /** A short talk with the local. One choice, then the story of the place goes on. */
  private drawTalk(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], k = REGION_OF[p.pos], l = localIn(k), n = p.hero.friends[k] ?? 0, T = talks(s); this.dock.style.setProperty("--k", "#14b3a4"); this.dock.style.setProperty("--ki", "#fff");
    this.set("event talk", h("header", {}, h("img", { class: "npc", src: this.pic.portrait(localLook(l)), alt: "" }), h("h2", {}, t(l.name), h("small", { class: "kind" }, `${t(l.job)} · ${t(region(k).name)}`)), h("span", { class: "right" }, chip("coin", String(p.coins), "gold"), this.back(t("Back"), () => this.event(s, send)))), h("p", { class: "line" }, t(friendly(p.hero, k) ? l.friend : l.hello)),
      h("div", { class: "answers" }, ...T.map((x, i) => btn("answer", () => send({ type: "talk", i }), [h("span", { class: "l" }, h("b", {}, x.kind === "quest" ? `${t("Can I help?")} ${t(x.quest!.name)}` : x.kind === "tip" ? t("Any tips for the road?") : x.kind === "buy" ? t("What do you sell?") : t("I brought you sweets!")), x.kind === "quest" ? h("small", {}, t(x.quest!.text)) : x.kind === "buy" ? h("small", {}, t(ITEMS[x.item!].note)) : null, x.cost ? chip("coin", "−" + x.cost, x.cost > p.coins ? "bad" : "pay") : null, x.kind === "gift" ? itemChip("sweets", "pay", "−") : null),
        h("span", { class: "fx" }, ...(x.quest ? reward(x.quest) : []), x.cards ? chip("card", "+" + x.cards, "ink") : null, x.coins ? chip("coin", "+" + x.coins, "gold") : null, x.item ? itemChip(x.item, "ink", "+") : null)], { disabled: x.cost > p.coins, "data-talk": x.kind }))), h("p", { class: "note" }, n ? t("You talked {n} times. From {m} on you are friends: better tips, lower prices.", { n, m: 3 }) : t("You can talk once per stop. It costs no time.")));
  }
  private journal() { const S = this.seats.length ? this.seats : [this.me]; journal(this.root, S.map((i) => ({ name: nameOf(this.players[i]), face: this.face(i), hero: this.shown[i].hero })), this.pic.portrait, Math.max(0, S.indexOf(this.me))); }
  /** What is going on with this traveler: bomb, ice, protection */
  private state(p: Player) { const x = [p.bomb ? chip("bomb", t("Bomb goes off in {n}, this one included", { n: num(p.bomb, "turn") }), "bad") : null, p.freeze ? chip("freeze", p.frozen.length ? t("{n} frozen, arrives at the end of this turn", { n: num(p.frozen.length, "stamp") }) : t("New stamps arrive later"), "bad") : null, p.boost ? chip("walk", t("+{n} steps on this move", { n: p.boost }), "go") : null, p.shield ? chip("pass", t("Safe from tricks: {n}", { n: num(p.shield, "turn") }), "go") : null].filter((x): x is HTMLElement => !!x); return x.length ? h("p", { class: "fx state" }, ...x) : null; }

  /* ---- tricks: steal, block, revenge, pass the bomb ---- */
  private trickButton(s: GameState, send: (a: Action) => void) {
    const can = (["revenge", "pass", "steal", "block"] as Trick[]).filter((k) => s.players.some((q) => noTrick(s, k, q.id) === null)), hot = can.includes("revenge") ? "revenge" : can.includes("pass") ? "pass" : null;
    return btn("second trick" + (can.length ? "" : " dim") + (hot ? " hotkey" : ""), () => { this.wish.ends(null); this.show(() => this.drawTricks(s, send)); }, [ic(hot ? TRICK_ICON[hot] : "chance"), hot ? t(TRICK_NAME[hot]) : t("Tricks"), h("small", {}, can.length ? t("steal, block") : s.round < TRICK_ROUND ? NO.round() : t("not now"))]);
  }
  private drawTricks(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], kinds: Trick[] = [...(p.revenge !== null ? ["revenge" as const] : []), ...(p.bomb ? ["pass" as const] : []), "steal", "block"], R = standing(s.players); this.dock.style.setProperty("--k", "#8a5cf0");
    this.set("tricks", this.head(p, t("Tricks"), chip("coin", String(p.coins), "gold"), this.back(t("Back"), () => this.move(s, send))), h("p", { class: "note" }, trickRule()),
      ...kinds.map((k) => h("section", { class: "tk", "data-trick": k }, h("p", { class: "tkh" }, h("i", { class: "g" }, ic(TRICK_ICON[k])), h("span", {}, h("b", {}, t(TRICK_NAME[k])), " ", trickText(k)), TRICK[k].cost ? chip("coin", "−" + TRICK[k].cost, "pay") : chip("coin", t("Free"), "go")), h("div", { class: "dests" }, ...s.players.filter((q) => q !== p && (k !== "revenge" || q.id === p.revenge)).map((q) => { const no = noTrick(s, k, q.id); return btn("dest", () => send({ type: "trick", kind: k, to: q.id }), [this.img(q.id), h("span", {}, nameOf(q), h("small", {}, no ? NO[no]() : `${nth(R[q.id])} · ${num(q.coins, "coin")}`))], { disabled: !!no }); })))));
  }
  private badges(p: Player, s: GameState, k: string) { return [place(k).kind === "city" && !p.stamps.includes(k) ? h("i", { class: "bd stamp", title: t("Stamp") }, ic("city")) : null, s.hot.includes(k) ? h("i", { class: "bd hot", title: t("Hot spot") }, ic("hot")) : null, k !== "start" && !p.photos.includes(k) && !s.hot.includes(k) ? h("i", { class: "bd cam", title: t("New photo") }, ic("camera")) : null, k === "start" && p.stamps.length === 6 ? h("i", { class: "bd home", title: t("Home") }, ic("start")) : null]; }
  private travel(s: GameState, send: (a: Action) => void) { this.wish.ends(null); this.show(() => this.drawTravel(s, send)); }
  private drawTravel(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], R = rides(s), modes = [...new Set(R.map((r) => r.mode))]; let mode: Mode = modes.find((m) => R.some((r) => r.mode === m && fare(p, r) <= p.coins)) ?? modes[0], pick: Ride | null = null; const tabs = h("div", { class: "tabs", role: "group", "aria-label": t("How to travel") }), list = h("div", { class: "dests", role: "group", "aria-label": t("Where to") }), note = h("p", { class: "note" }), main = btn("main", () => { this.wish.ends(null); send({ type: "ride", i: R.indexOf(pick!) }); }, []);
    const draw = () => {
      const mine = R.filter((r) => r.mode === mode), wind = mode === "balloon"; if (wind || mine.length === 1) pick = mine[0]; const c = fare(p, mine[0]), ok = c <= p.coins; this.dock.style.setProperty("--m", MODE[mode].color); note.textContent = stop(t(PERK[mode].note));
      tabs.replaceChildren(...modes.map((m) => { const f = fare(p, R.find((r) => r.mode === m)!); return btn("tab", () => { if (mode !== m) { mode = m; pick = null; this.wish.ride(null); draw(); } }, [ic(m), h("b", {}, t(PERK[m].name)), h("small", {}, f ? ic("coin") : null, f ? String(f) : t("Free"))], { style: `--m:${MODE[m].color}`, "aria-pressed": String(m === mode) }); }));
      list.replaceChildren(...(wind ? mine[0].to.map((k) => h("span", { class: "dest" }, placeName(k), ...this.badges(p, s, k))) : mine.map((r) => btn("dest", () => { pick = r; draw(); }, [placeName(r.to[0]), ...this.badges(p, s, r.to[0])], { "aria-pressed": String(pick === r) }))));
      main.replaceChildren(...(!ok ? [t("Needs {n}", { n: num(c, "coin") })] : !pick ? [t("Choose where to go")] : [wind ? t("Take off") : t("{ride} to {place}", { ride: t(PERK[mode].name), place: placeName(pick.to[0]) }), h("small", {}, c ? ic("coin") : null, c ? String(c) : t("Free"))])); (main as HTMLButtonElement).disabled = !ok || !pick; if (pick) this.wish.ride(pick);
    };
    this.set("travel", this.head(p, t("Travel"), chip("coin", String(p.coins), "gold"), this.back(t("Back"), () => { this.wish.ride(null); this.wish.look(null); this.move(s, send); })), tabs, note, list, h("div", { class: "row" }, main)); draw();
  }
  /** One button per road. The arrow on the map and in the list have the same color and direction. */
  fork(s: GameState, dir: (id: number) => number, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], w = s.walk!, g = goal(p.pos, [...p.stamps, ...p.frozen]), E = exits(s).map((to, i) => ({ to, i, end: leadsTo(p.pos, to), a: dir(to) })), best = Math.min(...E.map((e) => (g === START || CITIES.includes(BOARD[g].place!.key) ? steps(e.to, g) : 0)));
      this.set("fork", this.head(p, t("Which way?"), h("span", { class: "chip ink" }, ic("walk"), t("{n} left", { n: num(w.left, "step") }))), h("p", { class: "next" }, t("Next: pick a road. The numbers show how far the next place is.")),
        h("div", { class: "ways" }, ...E.map((e) => btn("way", () => send({ type: "go", to: e.to }), [h("i", { class: "ar", style: `--b:${BRANCH[e.i % 6]}` }, icon.arrow(e.a)), h("span", {}, h("b", {}, placeName(e.end.place.key)), h("small", {}, num(e.end.steps, "step"), steps(e.to, g) === best ? h("u", {}, g === START ? t("way home") : t("to {n}", { n: BOARD[g].place!.code })) : null)), h("span", { class: "bds" }, ...this.badges(p, s, e.end.place.key))])), w.fresh ? null : btn("way stay", () => send({ type: "stop" }), [h("i", { class: "ar" }, ic("stop")), h("span", {}, h("b", {}, t("Stop here")), h("small", {}, w.quiet ? t("end your turn") : placeName(BOARD[p.pos].place!.key))), h("span", { class: "bds" }, ...(w.quiet ? [] : this.badges(p, s, BOARD[p.pos].place!.key)))])));
      this.arrows = E.map((e) => { const b = btn("arrow", () => send({ type: "go", to: e.to }), [icon.arrow(e.a)], { style: `--b:${BRANCH[e.i % 6]}`, "aria-label": t("Go to {n}", { n: placeName(e.end.place.key) }) }); this.field.append(b); return { b, a: e.a }; }); // keep neighbours apart
      const A = [...this.arrows].sort((x, y) => x.a - y.a); for (let k = 0; k < 30; k++) A.forEach((x, i) => { if (A.length < 2) return; const y = A[(i + 1) % A.length], d = (((y.a - x.a) % 360) + 360) % 360; if (d < 46) { x.a -= (46 - d) / 2; y.a += (46 - d) / 2; } });
    });
  }
  /** keeps the arrows around the traveler; x, y in screen pixels */
  ringArrows(x: number, y: number) { if (!this.arrows.length) return; const f = this.field.getBoundingClientRect(), r = Math.min(112, Math.min(f.width, f.height) * 0.36); for (const { b, a } of this.arrows) { const t = (a * Math.PI) / 180; const top = Math.max(4, this.obj.getBoundingClientRect().bottom - f.top + 4), Y = Math.max(top, Math.min(f.height - 52, y - f.top - Math.cos(t) * r - 24)), clear = innerWidth <= innerHeight && Y < 190 ? 66 : 4; b.style.transform = `translate(${Math.max(clear, Math.min(f.width - clear - 48, x - f.left + Math.sin(t) * r - 24))}px,${Y}px)`; } }
  private clearArrows() { for (const { b } of this.arrows) b.remove(); this.arrows = []; }
  event(s: GameState, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], id = s.event!, e = eventNow(s), sp = isSpecial(id.split(":")[0] as Special), kind = id.split(":")[0] as SpaceKind, any = e.answers.some((a) => a.out.length > 1), k = looks(id), c = BOARD[p.pos].place, near = localOf(id), folk = talks(s).length ? localIn(REGION_OF[p.pos]) : null; this.dock.style.setProperty("--k", k.color); this.dock.style.setProperty("--ki", k.ink); const gl: Glyph = id.startsWith("place:") ? "stop" : (kind as Glyph);
      this.set("event", h("header", {}, h("i", { class: "g" }, ic(c?.kind === "start" ? "start" : c?.kind === "city" ? "city" : gl)), h("h2", {}, t(e.title), sp ? h("small", { class: "kind" }, t(["double", "chest", "box"].includes(kind) ? "Uncertain space" : "Harsh space")) : h("small", { class: "kind" }, near ? `${t(region(near.region).name)} · ${t(k.label)}` : t(k.label))), h("span", { class: "right" }, chip("coin", String(p.coins), "gold"))), h("p", { class: "note" }, t(e.text)), near ? h("p", { class: "why" }, ic("chart"), h("span", {}, t(near.why))) : null, whereLine(p.pos, s.month), h("p", { class: "next" }, any ? t("Next: pick one answer. The % are the real chances.") : t("Next: pick one answer.")),
        folk ? btn("photo talkb", () => this.show(() => this.drawTalk(s, send)), [h("img", { src: this.pic.portrait(localLook(folk)), alt: "" }), h("span", {}, h("b", {}, t("Talk to {n}", { n: t(folk.name) })), h("small", {}, t("{n}: quests, tips, goods", { n: t(folk.job) })))]) : null,
        canPhoto(s) ? btn("photo", () => send({ type: "photo" }), [ic("camera"), h("span", {}, h("b", {}, t("Souvenir photo")), h("small", {}, p.photos.length < MAX_INCOME ? t("Pays 1 coin every turn") : t("{n} more for a free ride", { n: PHOTO_SET - (p.photos.length % PHOTO_SET) }))), chip("coin", "−" + PHOTO_COST, "gold")]) : null,
        h("div", { class: "answers" }, ...e.answers.map((a, i) => btn("answer", () => send({ type: "choose", i }), [h("span", { class: "l" }, h("b", {}, who(a.label, s, a.who)), a.cost ? chip("coin", "−" + a.cost, a.cost > p.coins ? "bad" : "pay") : null, a.need ? itemChip(a.need, p.hero.items.includes(a.need) ? "pay" : "bad", p.hero.items.includes(a.need) ? "−" : t("needs") + " ") : null), odds(a)], { disabled: a.cost > p.coins || (!!a.need && !p.hero.items.includes(a.need)) }))),
        sp ? h("div", { class: "caps" }, h("p", {}, t("You so far: {a} of {b} lost, {c} of {d} won on special spaces.", { a: p.ext.loss, b: CAP.gameLoss, c: p.ext.gain, d: CAP.gameGain })), p.ext.bad >= PITY ? h("p", { class: "luck" }, t("Bad luck protection is active: this try cannot go wrong.")) : h("p", {}, pityText()), h("details", {}, h("summary", {}, t("All limits")), h("p", {}, capText()))) : null);
    });
  }

  /* ---- map ---- */
  map(on: boolean) {
    if (on === this.mapOn) return; this.mapOn = on; this.mapBtn.classList.toggle("on", on); this.clearArrows(); this.wish.map(on); if (!on) { this.keep?.(); return; }
    const me = this.shown[this.active], jump = (k: string | number, kids: Child[], cls = "") => btn("dest " + cls, () => this.wish.look(k), kids), hot = this.hotNow; this.set("map", h("header", {}, h("i", { class: "g" }, icon.map()), h("h2", {}, t("World map")), h("span", { class: "right" }, this.back(t("Close map"), () => this.map(false)))), h("p", { class: "note" }, t("Drag and pinch, or tap a name to look.")),
      h("h3", {}, t("Stamps")), h("div", { class: "dests" }, ...CITIES.map((k) => jump(k, [placeName(k), me.stamps.includes(k) ? icon.check() : h("i", { class: "bd stamp" }, ic("city"))], me.stamps.includes(k) ? "done" : "")), jump("start", [t("START"), h("i", { class: "bd home" }, ic("start"))])), h("h3", {}, t("Hot spots")), h("div", { class: "dests" }, ...hot.map((k) => jump(k, [placeName(k), h("small", {}, num(walk(me.pos, placeId(k)), "step")), h("i", { class: "bd hot" }, ic("hot"))]))), h("h3", {}, t("Travelers")), h("div", { class: "dests" }, ...this.players.map((p) => jump(p.id, [this.img(p.id), nameOf(p)]))));
  }
  hotNow: string[] = [];

  /* ---- album, menu ---- */
  private album(who: number) {
    this.root.querySelector(".modal")?.remove(); const v = this.shown[who], p = this.players[who], n = v.photos.length, m = modal(this.root, t("Photo album"), "album", h("header", {}, h("h2", {}, t("Photo album")), btn("back", () => m.remove(), [icon.close()], { "aria-label": t("Close album"), "data-close": true })), h("div", { class: "tabs" }, ...this.players.map((q) => btn("tab face", () => this.album(q.id), [this.img(q.id), h("b", {}, nameOf(q)), h("small", {}, String(this.shown[q.id].photos.length))], { style: `--m:${CHARA[q.chara].color}`, "aria-pressed": String(q.id === who) }))),
      h("p", { class: "note" }, n ? t("{a}. {b} every turn. {c} more for the next free ride.", { a: num(n, "photo"), b: num(Math.min(n, MAX_INCOME), "coin"), c: num(PHOTO_SET - (n % PHOTO_SET), "photo") }) : t("No photos yet. Stop at a place and take one for {n} coins, or win one at a hot spot.", { n: PHOTO_COST })),
      h("div", { class: "pics" }, ...[...PLACES.slice(1)].sort((a, b) => Number(v.photos.includes(b.key)) - Number(v.photos.includes(a.key))).map((c) => { const on = v.photos.includes(c.key); return h("figure", { class: on ? "" : "none" }, on ? h("img", { src: this.pic.snap(p.chara, c.key), alt: t("{name} at {place}", { name: nameOf(p), place: t(c.sight) }) }) : h("i", {}, ic("camera")), h("figcaption", {}, h("b", {}, t(c.name)), h("small", {}, t(c.sight)))); })));
  }
  private menu() {
    const snd = btn("item", () => { snd.lastChild!.textContent = t(toggle() ? "On" : "Off"); }, [t("Sound"), h("em", {}, t(soundOn() ? "On" : "Off"))]), mg = btn("item", () => { minis.setAuto(!minis.auto()); mg.lastChild!.textContent = t(minis.auto() ? "Auto" : "Play"); }, [t("Mini-games"), h("em", {}, t(minis.auto() ? "Auto" : "Play"))]), link = (name: string, f: () => void) => btn("item", () => { m.remove(); f(); }, [t(name)]); const sp = btn("item", () => { this.fast = this.wish.speed(); sp.lastChild!.textContent = this.fast ? "×2" : "×1"; }, [t("Speed"), h("em", {}, this.fast ? "×2" : "×1")]);
    const m = modal(this.root, t("Menu"), "menu", h("h2", {}, t("Menu")), btn("main", () => m.remove(), [t("Keep playing")], { "data-close": true }), link("How to play", () => help(this.root)), link("Travel journal", () => this.journal()), link("Passport", () => passportSheet(this.root, this.pic.sight)), link("Today's discovery", () => dailySheet(this.root, this.pic.sight)), link("All mini-games", () => miniList(this.root, this.seat(this.me))), snd, sp, mg, btn("item leave", () => { m.remove(); const q = modal(this.root, t("Quit game"), "", h("h2", {}, t("Quit this trip?")), h("p", {}, t("This trip will not be saved. Your passport and records stay.")), h("div", { class: "row" }, btn("second", () => q.remove(), [t("Keep playing")], { "data-close": true }), btn("main", () => this.wish.quit(), [t("Quit")]))); }, [t("Quit game")]));
  }
  seat(p: number) { return { name: nameOf(this.players[p]), face: this.face(p), color: tint(this.players[p]) }; }

  /* ---- standings and the race ---- */
  private ranks() {
    sheet(this.root, t("Live standings"), "ranks", (b) => { const R = this.places(), order = this.players.map((p) => p.id).sort((x, y) => R[x] - R[y] || x - y), H = this.hotNow, D = H.map((k) => this.shown.map((v) => walk(v.pos, placeId(k))));
      b.append(h("p", { class: "note" }, t("Most stamps first, then fewest steps to the finish, then photos.")), h("ol", { class: "book" }, ...order.map((i) => { const v = this.shown[i], p = this.players[i]; return h("li", { style: `--c:${tint(p)}`, "data-seat": i }, h("b", {}, String(R[i])), this.img(i), h("span", {}, nameOf(p), h("small", {}, `${t("Stamps")} ${v.stamps.length}/6 · ${t("Photos")} ${v.photos.length} · ${num(v.coins, "coin")}`), v.revenge !== null ? h("small", { class: "luck" }, t("Can take revenge on {n}", { n: nameOf(this.players[v.revenge]) })) : null), h("strong", {}, String(this.left(i)), h("small", {}, " " + t("steps to go")))); })),
        h("h3", {}, t("Race to the hot spots")), h("p", { class: "note" }, t("Steps on foot from where each traveler is now. Rides can be quicker.")), h("div", { class: "scroll" }, h("table", { class: "ledger race" }, h("thead", {}, h("tr", {}, h("th", {}, t("Hot spot")), ...order.map((i) => h("th", { scope: "col" }, this.img(i), h("small", {}, nameOf(this.players[i])))))), h("tbody", {}, ...H.map((k, j) => h("tr", {}, h("th", { scope: "row" }, placeName(k)), ...order.map((i) => h("td", { class: D[j][i] === Math.min(...D[j]) ? "best" : "" }, D[j][i] ? String(D[j][i]) : t("here")))))))),
        h("p", { class: "note" }, t("Reward: {n} coins and a free photo", { n: HOT_RARITY.map((x) => `${HOT_COINS + x.bonus} (${pct(x.p)})`).join(" / ") }))); });
  }

  /* ---- reactions ---- */
  private reactions() { const m = modal(this.root, t("Send a reaction"), "", h("h2", {}, t("Send a reaction")), h("p", {}, t("Just for fun. The computer travelers react too.")), h("div", { class: "emoji" }, ...EMOJI.map((e) => btn("", () => { m.remove(); this.react(this.me, e); const C = this.players.filter((p) => p.kind === "cpu"); if (C.length) setTimeout(() => this.react(C[Math.floor(Math.random() * C.length)].id, EMOJI[Math.floor(Math.random() * EMOJI.length)]), 700); }, [e], { "aria-label": e }))), btn("link", () => m.remove(), [t("Close")], { "data-close": true })); }
  react(p: number, e: string) { const c = this.cards[p]; if (!c?.isConnected) return; c.querySelector(".bub")?.remove(); const b = h("span", { class: "bub", role: "status", "aria-label": `${nameOf(this.players[p])}: ${e}` }, e); c.append(b); setTimeout(() => b.remove(), 2400); }

  /* ---- messages ---- */
  /** Short message over the map. Call the returned function to remove it. */
  say(cls: string, title: string, text = "", extra: Child = null, chips: HTMLElement[] = []) { const e = h("div", { class: "say " + cls }, extra, h("div", {}, h("strong", {}, title), text ? h("span", {}, text) : null, chips.length ? h("p", { class: "fx" }, ...chips) : null)); this.pop.replaceChildren(e); return () => { if (!e.isConnected) return; e.classList.add("out"); setTimeout(() => e.remove(), 180); }; }
  stamp(k: string, who: string) { return this.say("stamp-say", placeName(k), who, h("div", { class: "seal" }, h("img", { src: this.pic.sight(k), alt: "" }), h("em", {}, place(k).code))); }
  polaroid(p: number, k: string, n: number) { const e = h("div", { class: "say snap" }, h("img", { src: this.pic.snap(this.players[p].chara, k, lookOf(this.players[p])), alt: "" }), h("strong", {}, placeName(k)), h("span", {}, n % PHOTO_SET ? t("Photo {n}", { n }) : t("Photo {n}: free ride!", { n }))); this.pop.replaceChildren(e); return () => { e.classList.add("out"); setTimeout(() => e.remove(), 180); }; }
}
