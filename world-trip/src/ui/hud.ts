import { ITEMS, localOf, REGION_OF, type Item } from "../core/regions.ts";
import { bagSize, levelOf, localIn, MAX_LEVEL, questOf, xpFor, type Hero } from "../core/rpg.ts";
import { friendly, ITEM_ICON, itemChip, journal, localLook, quests, reward, step, whereIs, whereLine } from "./rpg.ts";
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
import { lookOf, nameOf, placeName, turnOf } from "./names.ts";
import { dailySheet, passportSheet } from "./panels.ts";

/** What has been replayed on screen so far, not the live game state */
export interface Shown { coins: number; stamps: string[]; photos: string[]; hand: Card[]; pass: boolean; tired: boolean; pos: number; frozen: string[]; cold: boolean; bomb: boolean; shield: boolean; revenge: number | null; hero: Hero }
export interface Pictures { faces: string[]; sight: (key: string) => string; snap: (chara: number, key: string, look?: Look) => string; portrait: (look: Look) => string }
/** What the buttons can ask the 3D view to do */
/** One panel with everything that just happened to one traveler */
export interface Line { icon: Glyph; text: string; chips?: HTMLElement[]; tone?: "good" | "bad" | "gold" | "note" }
export interface Report { p: number; title: string; tone: "good" | "bad" | "gold" | ""; lines: Line[]; pic?: Node | null; coins: [number, number]; xp: [number, number] | null }
export interface Wish { wait: (sec: number) => Promise<void>; hurry: () => void; ends: (n: number | null) => void; ride: (r: Ride | null) => void; look: (key: string | number | null) => void; map: (on: boolean) => void; speed: () => boolean; quit: () => void }

export const looks = (id: string) => (id.startsWith("place:") ? KIND[BOARD[placeId(id.slice(6))].kind] : KIND[id.split(":")[0] as SpaceKind]);
const NO: Record<NoTrick, () => string> = { round: () => t("from round {n}", { n: TRICK_ROUND }), used: () => t("already used this turn"), self: () => "", behind: () => t("not ahead of you"), shield: () => t("safe for now"), poor: () => t("has no coins"), blocked: () => t("already limited"), coins: () => t("not enough coins"), right: () => t("no right to it") };
export const EMOJI = ["👏", "😂", "😱", "😭", "🔥", "🙏"];
const stop = (s: string) => s + (lang() === "ja" ? "。" : ".");
/** The colored bars at the edges of a window belong to the traveler */
const tint = (p: Player) => CHARA[p.chara].color;

export class Hud {
  private root: HTMLElement; private pic: Pictures; private wish: Wish; private players: Player[] = []; private cards: HTMLElement[] = []; shown: Shown[] = []; private active = 0; private seats: readonly number[] = [];
  /* Three layers. Core: round, travelers with their coins, place. Phase: the dock, always at the same spot. World: the veil with one short message. */
  private top = h("div", { class: "top" }); private veil = h("div", { class: "veil", role: "status", "aria-live": "polite" }); private field = h("div", { class: "field" }); private dock = h("section", { class: "dock", "aria-label": t("Your choices") }); private round = h("div", { class: "round" }); private plate = btn("plate", () => this.map(!this.mapOn), []); private bar = h("div", { class: "core" });
  private count = h("div", { class: "count", "aria-hidden": "true" }); private arrows: { b: HTMLElement; a: number }[] = []; private keep: (() => void) | null = null; private mapOn = false; private fast = false; onLayout: (l: number, t: number, r: number, b: number) => void = () => {}; private ro: ResizeObserver;
  constructor(root: HTMLElement, pic: Pictures, wish: Wish) {
    this.root = root; this.pic = pic; this.wish = wish; this.bar.append(this.round, this.plate, btn("tool", () => this.menu(), [icon.menu(), h("small", {}, t("Menu"))], { "data-link": "menu" })); this.field.append(this.count); this.veil.addEventListener("click", () => this.tapped?.());
    this.ro = new ResizeObserver(() => this.layout()); addEventListener("resize", this.relayout);
  }
  /** The person the bars talk about: whoever plays now, or played last on this device */
  private me = 0; focus() { return this.me; }
  face(p: number) { const l = lookOf(this.players[p]); return l ? this.pic.portrait(l) : this.pic.faces[this.players[p].chara]; }
  private img(p: number) { return h("img", { src: this.face(p), alt: "" }); }
  private relayout = () => this.layout();
  free() { this.ro.disconnect(); removeEventListener("resize", this.relayout); }
  mount(s: GameState, shown: Shown[], seats: readonly number[]) {
    this.players = s.players; this.shown = shown; this.seats = seats; this.me = seats[0] ?? 0; this.cards = s.players.map((p) => btn("who", () => this.ranks(), [h("span", { class: "fc" }, this.img(p.id), p.kind === "human" ? h("small", { class: "lv" }, "Lv1") : null), h("span", { class: "tx" }, h("b", { class: "nm" }, nameOf(p)), h("span", { class: "co" }, ic("coin"), h("i", {}, "0"))), p.kind === "human" ? h("span", { class: "xp" }, h("i")) : null], { style: `--c:${CHARA[p.chara].color}` }));
    this.top.replaceChildren(...this.cards); this.root.replaceChildren(this.field, this.bar, this.veil, this.top, this.dock); for (const e of [this.dock, this.bar, this.top]) this.ro.observe(e); s.players.forEach((p) => this.refresh(p.id)); this.layout();
  }
  /** Tells the camera which part of the screen is free */
  private layout() {
    const d = this.dock.getBoundingClientRect(), g = this.top.getBoundingClientRect(), W = innerWidth, H = innerHeight, side = W > H; const T = g.bottom + 4, r = side ? W - d.left : 0, b = side ? 8 : H - d.top; if (!d.width) return; this.field.style.cssText = `left:0;top:${T}px;right:${r}px;bottom:${b}px`; this.veil.style.setProperty("--r", r + "px"); this.veil.style.setProperty("--b", (side ? 0 : b) + "px"); this.onLayout(0, T, r, b);
  }
  private kick(e: Element | null) { if (!e) return; e.classList.remove("hit"); void (e as HTMLElement).offsetWidth; e.classList.add("hit"); }
  /** show the numbers of a player, and give changed ones a little jump */
  refresh(p: number) {
    const v = this.shown[p], c = this.cards[p], e = c.querySelector(".co i")!, lv = c.querySelector(".lv"), l = levelOf(v.hero.xp); if (e.textContent !== String(v.coins)) { e.textContent = String(v.coins); this.kick(e.parentElement); } if (lv && lv.textContent !== "Lv" + l) { lv.textContent = "Lv" + l; this.kick(lv); } const m = c.querySelector<HTMLElement>(".xp i"); if (m) m.style.width = this.meter(v.hero.xp) + "%"; this.live();
  }
  private meter(xp: number) { const l = levelOf(xp), a = xpFor(l); return l >= MAX_LEVEL ? 100 : ((xp - a) / (xpFor(l + 1) - a)) * 100; }
  /** Steps to the finish by the shortest way through all missing cities. Frozen stamps are on their way and count. */
  left(p: number) { const v = this.shown[p]; return toGo(v.pos, [...v.stamps, ...v.frozen]); }
  places() { return standing(this.shown); }
  /** The full numbers are read aloud and stand in the standings; on screen a traveler is a face, a name and coins */
  live() { if (!this.cards.length) return; const R = this.places(); this.cards.forEach((c, i) => { const w = this.shown[i]; c.setAttribute("aria-label", t("{name}: place {rank}, {stamps} of 6 stamps, {coins}, {left} to go", { name: nameOf(this.players[i]), rank: R[i], stamps: w.stamps.length, coins: num(w.coins, "coin"), left: num(this.left(i), "step") })); }); }
  /** The sign with the place, and a tap on it opens the map */
  where(pos: number) { const [a, b] = whereIs(pos).split(" · "), c = BOARD[pos].place; this.plate.replaceChildren(ic(c ? "stop" : "chart"), h("b", {}, c ? placeName(c.key) : a)); this.plate.setAttribute("aria-label", `${c ? placeName(c.key) : a} · ${b}. ${t("Open the map")}`); }
  turn(p: number, round: number) { this.active = p; if (this.seats.includes(p)) this.me = p; this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); this.round.replaceChildren(h("small", {}, "ROUND"), h("b", {}, String(round).padStart(2, "0"))); this.round.setAttribute("aria-label", t("Round {n}", { n: round })); this.live(); this.root.style.setProperty("--me", CHARA[this.players[p].chara].color); this.where(this.shown[p].pos); }

  /* ---- the veil: one short message in the middle, the world a little darker behind it ---- */
  private tapped: (() => void) | null = null;
  private lift(cls: string, ...kids: Child[]) { this.veil.className = "veil on " + cls; this.veil.replaceChildren(...kids.filter((x): x is Node => !!x)); }
  /** Takes the message away at once, because the player already goes on */
  unveil() { this.tapped?.(); this.tapped = null; this.veil.className = "veil"; this.veil.replaceChildren(); }
  /** ROUND 01, YOUR TURN, LEVEL UP: one phrase, long enough to read. A tap goes on. */
  async word(kind: string, over: string, title: string, sub = "", sec = 1.3, glyph?: Glyph) {
    const e = h("div", { class: "word" }, glyph ? h("i", { class: "g" }, ic(glyph)) : null, lang() === "ja" && over ? h("small", {}, over) : null, h("strong", {}, title), sub ? h("span", {}, sub) : null); this.unveil(); this.lift(kind, e); const go = new Promise<void>((ok) => (this.tapped = ok)); await Promise.race([this.wish.wait(sec), go]); if (!e.isConnected) return; this.tapped = null; this.veil.classList.add("out"); await Promise.race([this.wish.wait(0.2), new Promise((ok) => setTimeout(ok, 240))]); if (e.isConnected) this.unveil();
  }
  /** The result panel. sec = goes on by itself after that time; without it the player reads and taps. */
  async result(x: Report, sec: number | null) {
    if (this.mapOn) this.map(false);
    const [a, b] = x.coins, d = b - a, xp = x.xp && x.xp[0] !== x.xp[1] ? x.xp : null, l = xp ? [levelOf(xp[0]), levelOf(xp[1])] : [], bar = h("i"), card = h("div", { class: "report " + x.tone, role: "group", "aria-label": x.title }, h("header", {}, this.img(x.p), h("small", {}, nameOf(this.players[x.p])), h("h2", {}, x.title)), x.pic ?? null,
      h("ul", {}, ...x.lines.map((q) => h("li", { class: q.tone ?? "" }, h("i", { class: "g" }, ic(q.icon)), h("div", {}, h("span", {}, q.text), q.chips?.length ? h("p", { class: "fx" }, ...q.chips) : null)))),
      d ? h("p", { class: "bal " + (d > 0 ? "up" : "down") }, ic("coin"), h("span", {}, `${a} → `, h("b", {}, String(b))), h("em", {}, (d > 0 ? "+" : "−") + Math.abs(d))) : null, xp ? h("p", { class: "bal lvup" }, h("span", { class: "lvb" }, "Lv" + l[1]), h("span", { class: "meter" }, bar), h("em", {}, `+${xp[1] - xp[0]} XP`)) : null);
    this.unveil(); this.lift("panel-on " + x.tone, card); if (xp) { bar.style.width = (l[0] === l[1] ? this.meter(xp[0]) : 0) + "%"; setTimeout(() => (bar.style.width = this.meter(xp[1]) + "%"), 250); }
    const go = new Promise<void>((ok) => { this.tapped = ok; this.show(() => { const m = btn("main" + (sec ? " timed" : ""), ok, [t("Next")], { style: sec ? `--s:${sec}s` : undefined }); this.set("result", this.head(this.players[x.p], x.title), h("div", { class: "act" }, m)); if (!sec) m.focus({ preventScroll: true }); }); }); await (sec ? Promise.race([this.wish.wait(sec), go]) : go); this.tapped = null; this.unveil();
  }
  steps(n: number | null) { this.count.textContent = n ? String(n) : ""; this.count.classList.toggle("on", !!n); }

  /* ---- dock ---- */
  private set(cls: string, ...kids: Child[]) { this.clearArrows(); this.dock.className = "dock " + cls; this.dock.replaceChildren(...kids.filter((x): x is Node => !!x)); this.dock.scrollTop = 0; }
  private head(p: Player, title: string, ...right: Child[]) { return h("header", {}, this.img(p.id), h("h2", {}, title), h("span", { class: "right" }, ...right)); }
  private back(label: string, on: () => void) { return btn("back", on, [icon.close()], { "aria-label": label }); }
  /** While the game is moving: who, and what they do. For the computer the button makes this turn go faster. */
  busy(p: Player, text: string) { const cpu = !this.seats.includes(p.id); this.show(() => this.set("idle", this.head(p, nameOf(p), h("span", { class: "doing" }, text)), h("div", { class: "act" }, cpu ? btn("second hurry", () => this.wish.hurry(), [ic("turn"), t("Faster")]) : h("p", { class: "note" })))); }
  private show(f: () => void) { this.keep = f; if (!this.mapOn) f(); }

  move(s: GameState, send: (a: Action) => void) { this.show(() => this.drawMove(s, send)); }
  private drawMove(s: GameState, send: (a: Action) => void, sel: number[] = []) {
    const p = s.players[s.turn], g = goal(p.pos, [...p.stamps, ...p.frozen]), d = steps(p.pos, g), max = maxPlay(p), go = (a: Action) => { this.wish.ends(null); send(a); }, main = btn("main", () => go(sel.length ? { type: "play", cards: sel } : { type: "roll" }), []), hand = h("div", { class: "hand", role: "group", "aria-label": t("Your cards") });
    // one big button: without a card it rolls the die, with cards it walks that far
    const draw = () => { const n = sel.reduce((t, i) => t + p.hand[i], 0); hand.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(sel.includes(i)))); main.replaceChildren(...(n ? [ic("walk"), t("Move {n}", { n: p.boost ? `${n} + ${p.boost}` : n })] : [h("i", { class: "pips" }), t("Roll the die"), p.boost ? h("small", {}, "+" + p.boost) : ""])); this.wish.ends(n ? n + p.boost : null); };
    hand.append(...p.hand.map((v, i) => btn("num n" + v, () => { sel = sel.includes(i) ? sel.filter((x) => x !== i) : max === 1 ? [i] : sel.length < max ? [...sel, i] : [...sel.slice(1), i]; draw(); }, [String(v)], { "aria-label": t("Card {n}", { n: v }) })));
    const q = quests(p.hero)[0], tricks = (["revenge", "pass"] as Trick[]).some((k) => s.players.some((x) => noTrick(s, k, x.id) === null)); this.wish.ride(null);
    this.set("move", this.head(p, turnOf(p)), h("p", { class: "next" }, s.rode ? t("Walk on, or stay in this town.") : p.tired || max === 1 ? t("Roll the die, or pick 1 card.") : t("Roll the die, or pick cards and walk that far.")), this.state(p),
      h("p", { class: "aims" }, h("span", { class: "aim" }, ic(g === START ? "start" : "city"), h("b", {}, placeName(BOARD[g].place!.key)), num(d, "step")), q ? btn("aim qu", () => this.journal(), [ic("quest"), h("b", {}, t(questOf(q.id).name)), step(q)]) : null), hand,
      h("div", { class: "act" }, btn("second morebtn" + (tricks ? " hotkey" : ""), () => { this.wish.ends(null); this.show(() => this.drawMore(s, send)); }, [icon.menu(), t("More")]), s.rode ? btn("second stay", () => go({ type: "stop" }), [ic("stop"), t("Stay here")]) : null, main)); draw();
  }
  /** Everything else one can do before walking, one line each */
  private drawMore(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], R = rides(s), open = R.some((r) => fare(p, r) <= p.coins), can = (["revenge", "pass", "steal", "block"] as Trick[]).filter((k) => s.players.some((q) => noTrick(s, k, q.id) === null)), use = p.hero.items.some((k) => canUse(s, k)), hot = can.includes("revenge") ? "revenge" : can.includes("pass") ? "pass" : null;
    const row = (cls: string, g: Node, name: string, sub: string, on: () => void, ok = true) => btn("answer it " + cls + (ok ? "" : " dim"), on, [h("i", { class: "g" }, g), h("span", { class: "l" }, h("b", {}, name), h("small", {}, sub))]); this.dock.style.setProperty("--k", "#13697f");
    this.set("more", this.head(p, t("What else?")), h("div", { class: "answers" }, R.length ? row("ride", ic("plane"), t("Travel"), open ? t("Ride to {n}", { n: num(new Set(R.flatMap((r) => r.to)).size, "place") }) : t("not enough coins"), () => this.travel(s, send), open) : null, row("bagb", ic("bag"), t("Bag"), p.hero.items.length ? p.hero.items.map((k) => t(ITEMS[k].name)).join(lang() === "ja" ? "・" : ", ") : t("empty"), () => this.show(() => this.drawBag(s, send)), use),
      row("trick" + (hot ? " hotkey" : ""), ic(hot ? TRICK_ICON[hot] : "chance"), hot ? t(TRICK_NAME[hot]) : t("Tricks"), can.length ? t("steal, block") : s.round < TRICK_ROUND ? NO.round() : t("not now"), () => this.show(() => this.drawTricks(s, send)), !!can.length), canTurn(s) ? row("turnb", icon.arrow(180), t("Turn around"), t("walk back the way you came"), () => { this.wish.ends(null); send({ type: "back" }); }) : null, row("jour", ic("quest"), t("Quests and level"), `Lv${levelOf(p.hero.xp)} · ${t("Quests")} ${quests(p.hero).length}`, () => this.journal())), this.foot(() => this.move(s, send)));
  }
  /** The way back, where the main button is on the other screens */
  private foot(on: () => void, label = t("Back")) { return h("div", { class: "act" }, btn("second backb", on, [label])); }
  /** The bag: one item per turn, before you move */
  private drawBag(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], I = [...new Set(p.hero.items)], late = (k: Item) => (k === "gear" ? t("in bad weather") : k === "sweets" ? t("while talking") : s.used ? t("1 item per turn") : t("no use right now")); this.dock.style.setProperty("--k", "#13697f");
    this.set("bag", this.head(p, `${t("Bag")} ${p.hero.items.length}/${bagSize(p.hero)}`), h("p", { class: "note" }, t("You can use 1 item per turn, before you move.")),
      I.length ? h("div", { class: "answers" }, ...I.map((k) => { const ok = canUse(s, k), n = p.hero.items.filter((x) => x === k).length; return btn("answer it", () => send({ type: "use", item: k }), [h("i", { class: "g" }, ic(ITEM_ICON[k])), h("span", { class: "l" }, h("b", {}, t(ITEMS[k].name) + (n > 1 ? ` ×${n}` : "")), h("small", {}, t(ITEMS[k].note))), h("span", { class: "chip " + (ok ? "go" : "") }, ok ? t("Use") : late(k))], { disabled: !ok, "data-item": k }); })) : h("p", { class: "note" }, t("Empty. Locals, markets, quests and events have things for you.")), this.foot(() => this.move(s, send)));
  }
  /** A short talk with the local. One choice, then the story of the place goes on. */
  private drawTalk(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], k = REGION_OF[p.pos], l = localIn(k), n = p.hero.friends[k] ?? 0, T = talks(s); this.dock.style.setProperty("--k", "#14b3a4"); this.dock.style.setProperty("--ki", "#fff");
    this.set("event talk", h("header", {}, h("img", { class: "npc", src: this.pic.portrait(localLook(l)), alt: "" }), h("h2", {}, t(l.name), h("small", { class: "kind" }, t(l.job))), h("span", { class: "hearts right", role: "img", "aria-label": t("Friendship {n}", { n }) }, ...[0, 1, 2].map((i) => h("i", { class: i < n ? "on" : "" })))), h("p", { class: "line" }, t(friendly(p.hero, k) ? l.friend : l.hello)),
      h("div", { class: "answers" }, ...T.map((x, i) => btn("answer", () => send({ type: "talk", i }), [h("span", { class: "l" }, h("b", {}, x.kind === "quest" ? `${t("Can I help?")} ${t(x.quest!.name)}` : x.kind === "tip" ? t("Any tips for the road?") : x.kind === "buy" ? t("What do you sell?") : t("I brought you sweets!")), x.kind === "quest" ? h("small", {}, t(x.quest!.text)) : null, x.cost ? chip("coin", "−" + x.cost, x.cost > p.coins ? "bad" : "pay") : null, x.kind === "gift" ? itemChip("sweets", "pay", "−") : null),
        h("span", { class: "fx" }, ...(x.quest ? reward(x.quest) : []), x.cards ? chip("card", "+" + x.cards, "ink") : null, x.coins ? chip("coin", "+" + x.coins, "gold") : null, x.item ? itemChip(x.item, "ink", "+") : null)], { disabled: x.cost > p.coins, "data-talk": x.kind }))), this.foot(() => { this.met = this.stop(s); this.event(s, send); }, t("Maybe later")));
  }
  /** the stop where the talk was already offered */
  private met = ""; private stop(s: GameState) { return `${s.round}/${s.turn}/${s.players[s.turn].pos}`; }
  private journal() { const S = this.seats.length ? this.seats : [this.me]; journal(this.root, S.map((i) => ({ name: nameOf(this.players[i]), face: this.face(i), hero: this.shown[i].hero })), this.pic.portrait, Math.max(0, S.indexOf(this.me))); }
  /** What is going on with this traveler: bomb, ice, protection */
  private state(p: Player) { const x = [p.bomb ? chip("bomb", t("Bomb goes off in {n}, this one included", { n: num(p.bomb, "turn") }), "bad") : null, p.freeze ? chip("freeze", p.frozen.length ? t("{n} frozen, arrives at the end of this turn", { n: num(p.frozen.length, "stamp") }) : t("New stamps arrive later"), "bad") : null, p.boost ? chip("walk", t("+{n} steps on this move", { n: p.boost }), "go") : null, p.shield ? chip("pass", t("Safe from tricks: {n}", { n: num(p.shield, "turn") }), "go") : null].filter((x): x is HTMLElement => !!x); return x.length ? h("p", { class: "fx state" }, ...x) : null; }

  /* ---- tricks: steal, block, revenge, pass the bomb ---- */
  private drawTricks(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn], kinds: Trick[] = [...(p.revenge !== null ? ["revenge" as const] : []), ...(p.bomb ? ["pass" as const] : []), "steal", "block"], R = standing(s.players); this.dock.style.setProperty("--k", "#13697f");
    this.set("tricks", this.head(p, t("Tricks")),
      ...kinds.map((k) => h("section", { class: "tk", "data-trick": k }, h("p", { class: "tkh" }, h("i", { class: "g" }, ic(TRICK_ICON[k])), h("span", {}, h("b", {}, t(TRICK_NAME[k])), " ", trickText(k)), TRICK[k].cost ? chip("coin", "−" + TRICK[k].cost, "pay") : chip("coin", t("Free"), "go")), h("div", { class: "dests" }, ...s.players.filter((q) => q !== p && (k !== "revenge" || q.id === p.revenge)).map((q) => { const no = noTrick(s, k, q.id); return btn("dest", () => send({ type: "trick", kind: k, to: q.id }), [this.img(q.id), h("span", {}, nameOf(q), h("small", {}, no ? NO[no]() : `${nth(R[q.id])} · ${num(q.coins, "coin")}`))], { disabled: !!no }); })))), h("details", {}, h("summary", {}, t("Rules")), h("p", { class: "note" }, trickRule())), this.foot(() => this.move(s, send)));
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
    this.set("travel", this.head(p, t("Travel")), tabs, note, list, h("div", { class: "act" }, btn("second backb", () => { this.wish.ride(null); this.wish.look(null); this.move(s, send); }, [t("Back")]), main)); draw();
  }
  /** One button per road. The arrow on the map and in the list have the same color and direction. */
  fork(s: GameState, dir: (id: number) => number, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], w = s.walk!, g = goal(p.pos, [...p.stamps, ...p.frozen]), E = exits(s).map((to, i) => ({ to, i, end: leadsTo(p.pos, to), a: dir(to) })), best = Math.min(...E.map((e) => (g === START || CITIES.includes(BOARD[g].place!.key) ? steps(e.to, g) : 0)));
      this.set("fork", this.head(p, t("Which way?"), h("span", { class: "chip ink" }, ic("walk"), t("{n} left", { n: num(w.left, "step") }))),
        h("div", { class: "ways" }, ...E.map((e) => btn("way", () => send({ type: "go", to: e.to }), [h("i", { class: "ar", style: `--b:${BRANCH[e.i % 6]}` }, icon.arrow(e.a)), h("span", {}, h("b", {}, placeName(e.end.place.key)), h("small", {}, num(e.end.steps, "step"), steps(e.to, g) === best ? h("u", {}, g === START ? t("way home") : t("to {n}", { n: placeName(BOARD[g].place!.key) })) : null)), h("span", { class: "bds" }, ...this.badges(p, s, e.end.place.key))])), w.fresh ? null : btn("way stay", () => send({ type: "stop" }), [h("i", { class: "ar" }, ic("stop")), h("span", {}, h("b", {}, t("Stop here")), h("small", {}, w.quiet ? t("end your turn") : placeName(BOARD[p.pos].place!.key))), h("span", { class: "bds" }, ...(w.quiet ? [] : this.badges(p, s, BOARD[p.pos].place!.key)))])));
      this.arrows = E.map((e) => { const b = btn("arrow", () => send({ type: "go", to: e.to }), [icon.arrow(e.a)], { style: `--b:${BRANCH[e.i % 6]}`, "aria-label": t("Go to {n}", { n: placeName(e.end.place.key) }) }); this.field.append(b); return { b, a: e.a }; }); // keep neighbours apart
      const A = [...this.arrows].sort((x, y) => x.a - y.a); for (let k = 0; k < 30; k++) A.forEach((x, i) => { if (A.length < 2) return; const y = A[(i + 1) % A.length], d = (((y.a - x.a) % 360) + 360) % 360; if (d < 46) { x.a -= (46 - d) / 2; y.a += (46 - d) / 2; } });
    });
  }
  /** keeps the arrows around the traveler; x, y in screen pixels */
  ringArrows(x: number, y: number) { if (!this.arrows.length) return; const f = this.field.getBoundingClientRect(), r = Math.min(112, Math.min(f.width, f.height) * 0.36); for (const { b, a } of this.arrows) { const t = (a * Math.PI) / 180; const top = 4, Y = Math.max(top, Math.min(f.height - 52, y - f.top - Math.cos(t) * r - 24)), clear = 4; b.style.transform = `translate(${Math.max(clear, Math.min(f.width - clear - 48, x - f.left + Math.sin(t) * r - 24))}px,${Y}px)`; } }
  private clearArrows() { for (const { b } of this.arrows) b.remove(); this.arrows = []; }
  event(s: GameState, send: (a: Action) => void) {
    this.show(() => {
      const p = s.players[s.turn], id = s.event!, e = eventNow(s), sp = isSpecial(id.split(":")[0] as Special), kind = id.split(":")[0] as SpaceKind, k = looks(id), c = BOARD[p.pos].place, near = localOf(id); if (talks(s).length && this.met !== this.stop(s)) { this.drawTalk(s, send); return; } // first the person, then the place: one decision at a time
      this.dock.style.setProperty("--k", k.color); this.dock.style.setProperty("--ki", k.ink); const gl: Glyph = id.startsWith("place:") ? "stop" : (kind as Glyph);
      this.set("event", h("header", {}, h("i", { class: "g" }, ic(c?.kind === "start" ? "start" : c?.kind === "city" ? "city" : gl)), h("h2", {}, t(e.title))), h("p", { class: "note" }, t(e.text)),
        h("div", { class: "answers" }, ...e.answers.map((a, i) => btn("answer", () => send({ type: "choose", i }), [h("span", { class: "l" }, h("b", {}, who(a.label, s, a.who)), a.cost ? chip("coin", "−" + a.cost, a.cost > p.coins ? "bad" : "pay") : null, a.need ? itemChip(a.need, p.hero.items.includes(a.need) ? "pay" : "bad", p.hero.items.includes(a.need) ? "−" : t("needs") + " ") : null), odds(a)], { disabled: a.cost > p.coins || (!!a.need && !p.hero.items.includes(a.need)) }))),
        canPhoto(s) ? btn("photo", () => send({ type: "photo" }), [ic("camera"), h("span", {}, h("b", {}, t("Souvenir photo")), h("small", {}, p.photos.length < MAX_INCOME ? t("Pays 1 coin every turn") : t("{n} more for a free ride", { n: PHOTO_SET - (p.photos.length % PHOTO_SET) }))), chip("coin", "−" + PHOTO_COST, "gold")]) : null,
        h("details", {}, h("summary", {}, t("More about this")), whereLine(p.pos, s.month), h("p", { class: "note" }, sp ? t(["double", "chest", "box"].includes(kind) ? "Uncertain space" : "Harsh space") + ". " : "", near ? t(near.why) + " " : "", e.answers.some((a) => a.out.length > 1) ? t("The % are the real chances.") : ""), sp ? h("div", { class: "caps" }, h("p", {}, t("You so far: {a} of {b} lost, {c} of {d} won on special spaces.", { a: p.ext.loss, b: CAP.gameLoss, c: p.ext.gain, d: CAP.gameGain })), h("p", { class: p.ext.bad >= PITY ? "luck" : "" }, p.ext.bad >= PITY ? t("Bad luck protection is active: this try cannot go wrong.") : pityText()), h("p", {}, capText())) : null));
    });
  }

  /* ---- map ---- */
  map(on: boolean) { if (on && this.tapped) return;
    if (on === this.mapOn) return; this.mapOn = on; this.plate.classList.toggle("on", on); this.clearArrows(); this.wish.map(on); if (!on) { this.keep?.(); return; }
    const me = this.shown[this.active], jump = (k: string | number, kids: Child[], cls = "") => btn("dest " + cls, () => this.wish.look(k), kids), hot = this.hotNow; this.set("map", h("header", {}, h("i", { class: "g" }, icon.map()), h("h2", {}, t("World map")), h("span", { class: "right" }, this.back(t("Close map"), () => this.map(false)))),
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
    const snd = btn("item", () => { snd.lastChild!.textContent = t(toggle() ? "On" : "Off"); }, [t("Sound"), h("em", {}, t(soundOn() ? "On" : "Off"))]), mg = btn("item", () => { minis.setAuto(!minis.auto()); mg.lastChild!.textContent = t(minis.auto() ? "Auto" : "Play"); }, [t("Mini-games"), h("em", {}, t(minis.auto() ? "Auto" : "Play"))]), link = (id: string, name: string, g: Glyph, f: () => void) => btn("cell", () => { m.remove(); f(); }, [ic(g), t(name)], { "data-link": id }); const sp = btn("item", () => { this.fast = this.wish.speed(); sp.lastChild!.textContent = this.fast ? "×2" : "×1"; }, [t("Speed"), h("em", {}, this.fast ? "×2" : "×1")]);
    const m = modal(this.root, t("Menu"), "menu", h("h2", {}, t("Menu")), h("div", { class: "cells" }, link("journal", "Quests and level", "quest", () => this.journal()), link("map", "Map", "chart", () => this.map(true)), link("ranks", "Standings", "ranks", () => this.ranks()), link("album", "Album", "camera", () => this.album(this.focus())), link("passport", "Passport", "pass", () => passportSheet(this.root, this.pic.sight)), link("daily", "Today's discovery", "star", () => dailySheet(this.root, this.pic.sight)), link("react", "React", "smile", () => this.reactions()), link("minis", "All mini-games", "game", () => miniList(this.root, this.seat(this.me))), link("help", "How to play", "chance", () => help(this.root))), btn("main", () => m.remove(), [t("Keep playing")], { "data-close": true }), h("details", {}, h("summary", {}, t("Settings")), snd, sp, mg), btn("item leave", () => { m.remove(); const q = modal(this.root, t("Quit game"), "", h("h2", {}, t("Quit this trip?")), h("p", {}, t("This trip will not be saved. Your passport and records stay.")), h("div", { class: "row" }, btn("second", () => q.remove(), [t("Keep playing")], { "data-close": true }), btn("main", () => this.wish.quit(), [t("Quit")]))); }, [t("Quit game")]));
  }
  seat(p: number) { return { name: nameOf(this.players[p]), face: this.face(p), color: tint(this.players[p]) }; }

  /* ---- standings and the race ---- */
  private ranks() {
    sheet(this.root, t("Live standings"), "ranks", (b) => { const R = this.places(), order = this.players.map((p) => p.id).sort((x, y) => R[x] - R[y] || x - y), H = this.hotNow, D = H.map((k) => this.shown.map((v) => walk(v.pos, placeId(k))));
      b.append(h("p", { class: "lead" }, t("Goal: collect 6 stamps, then be first back at START")), h("div", { class: "goals" }, ...CITIES.map((k) => { const on = this.shown[this.me].stamps.includes(k); return h("span", { class: "goal" + (on ? " on" : "") }, h("img", { src: this.pic.sight(k), alt: "" }), h("b", {}, placeName(k)), on ? icon.check() : null); })), h("p", { class: "note" }, t("Most stamps first, then fewest steps to the finish, then photos.")), h("ol", { class: "book" }, ...order.map((i) => { const v = this.shown[i], p = this.players[i]; return h("li", { style: `--c:${tint(p)}`, "data-seat": i }, h("b", {}, String(R[i])), this.img(i), h("span", {}, nameOf(p), h("small", {}, `${t("Stamps")} ${v.stamps.length}/6 · ${t("Photos")} ${v.photos.length} · ${num(v.coins, "coin")}`), h("span", { class: "marks" }, v.cold ? ic("freeze") : null, v.bomb ? ic("bomb") : null, v.shield ? ic("pass") : null), v.revenge !== null ? h("small", { class: "luck" }, t("Can take revenge on {n}", { n: nameOf(this.players[v.revenge]) })) : null), h("strong", {}, String(this.left(i)), h("small", {}, " " + t("steps to go")))); })),
        h("h3", {}, t("Race to the hot spots")), h("p", { class: "note" }, t("Steps on foot from where each traveler is now. Rides can be quicker.")), h("div", { class: "scroll" }, h("table", { class: "ledger race" }, h("thead", {}, h("tr", {}, h("th", {}, t("Hot spot")), ...order.map((i) => h("th", { scope: "col" }, this.img(i), h("small", {}, nameOf(this.players[i])))))), h("tbody", {}, ...H.map((k, j) => h("tr", {}, h("th", { scope: "row" }, placeName(k)), ...order.map((i) => h("td", { class: D[j][i] === Math.min(...D[j]) ? "best" : "" }, D[j][i] ? String(D[j][i]) : t("here")))))))),
        h("p", { class: "note" }, t("Reward: {n} coins and a free photo", { n: HOT_RARITY.map((x) => `${HOT_COINS + x.bonus} (${pct(x.p)})`).join(" / ") }))); });
  }

  /* ---- reactions ---- */
  private reactions() { const m = modal(this.root, t("Send a reaction"), "", h("h2", {}, t("Send a reaction")), h("p", {}, t("Just for fun. The computer travelers react too.")), h("div", { class: "emoji" }, ...EMOJI.map((e) => btn("", () => { m.remove(); this.react(this.me, e); const C = this.players.filter((p) => p.kind === "cpu"); if (C.length) setTimeout(() => this.react(C[Math.floor(Math.random() * C.length)].id, EMOJI[Math.floor(Math.random() * EMOJI.length)]), 700); }, [e], { "aria-label": e }))), btn("link", () => m.remove(), [t("Close")], { "data-close": true })); }
  react(p: number, e: string) { const c = this.cards[p]; if (!c?.isConnected) return; c.querySelector(".bub")?.remove(); const b = h("span", { class: "bub", role: "status", "aria-label": `${nameOf(this.players[p])}: ${e}` }, e); c.append(b); setTimeout(() => b.remove(), 2400); }

  /** pictures for the result panel */
  stampPic(k: string) { return h("div", { class: "seal" }, h("img", { src: this.pic.sight(k), alt: "" }), h("em", {}, t(place(k).code))); }
  photoPic(p: number, k: string) { return h("img", { class: "polaroid", src: this.pic.snap(this.players[p].chara, k, lookOf(this.players[p])), alt: placeName(k) }); }
}
