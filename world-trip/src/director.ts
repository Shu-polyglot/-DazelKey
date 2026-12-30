import * as THREE from "three";
import { sfx } from "./audio.ts";
import { BOARD, goal, leadsTo, placeId, START } from "./core/board.ts";
import { eventNow, exits, FIRST_HAND, TRICK } from "./core/game.ts";
import { miniOf } from "./core/mini.ts";
import { PLACES } from "./core/world.ts";
import type { Action, GameEvent, GameState, Player, Result } from "./core/types.ts";
import type { Session } from "./session/session.ts";
import { localOf, ITEMS } from "./core/regions.ts";
import { localIn, questOf } from "./core/rpg.ts";
import { ITEM_ICON, levelText, localLook, reward } from "./ui/rpg.ts";
import { h, ic } from "./ui/dom.ts";
import { chip, effects, RARITY } from "./ui/guide.ts";
import { Hud, type Pictures, type Shown } from "./ui/hud.ts";
import { endScreen } from "./ui/end.ts";
import { miniResult, runMini, type Row } from "./ui/minigame.ts";
import { toast } from "./ui/modal.ts";
import { isYou, lookOf, nameOf, placeName, turnOf } from "./ui/names.ts";
import { L } from "./mini/engines.ts";
import { num, pct, t } from "./i18n.ts";
import { discover, minis, passport, saveHero, visit } from "./store.ts";
import { BoardView } from "./view/board.ts";
import type { Dice } from "./view/dice.ts";
import { BRANCH } from "./view/look.ts";
import { SPOT } from "./view/paths.ts";
import { SHOT, type Shot, type Stage } from "./view/stage.ts";
import { lean, scene, type Tokens } from "./view/tokens.ts";
import { reachable } from "./core/reach.ts";
import { CHARA } from "./view/travelers.ts";

export interface View { stage: Stage; board: BoardView; tokens: Tokens; dice: Dice; pic: Pictures }
/** Replays what the session reports, one event at a time, moves the camera, then waits for the next choice */
export class Director {
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[]; private hops = 0; private fast = false; private v: View; private session: Session; private exit: () => void; private again: () => void; private prize: Extract<GameEvent, { t: "minigame" }> | null = null; private close = ""; private news = 0; over = false; private gains = false; private off: () => void; private ways: { ids: number[]; color: string }[] = []; private root: HTMLElement;
  constructor(root: HTMLElement, v: View, session: Session, exit: () => void, again: () => void) {
    this.root = root; this.v = v; this.session = session; this.exit = exit; this.again = again; const s = session.state, { stage, tokens, board } = v; stage.speed = 1;
    this.hud = new Hud(root, v.pic, {
      ends: (n) => board.ends(n ? reachable(this.state, n) : [], "#ffffff"), speed: () => { this.fast = !this.fast; this.pace(this.state.turn); return this.fast; }, quit: () => this.leave(),
      ride: (r) => { const p = this.state.players[this.state.turn].pos; if (!r) { board.unmark(); return; } board.rideTo(r.mode, p, r.to); const T = r.to.map((k) => SPOT[placeId(k)]), c = T.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(T.length), far = Math.max(...T.map((t) => t.distanceTo(c))); stage.shot(c, { ...SHOT.look, view: Math.max(SHOT.look.view, far * 1.25) }); },
      look: (k) => { if (k === null) this.stand(this.state.turn, SHOT.turn); else stage.map(true, typeof k === "number" ? tokens.list[k].position : SPOT[placeId(k)]); }, map: (on) => stage.map(on),
    });
    this.shown = s.players.map((p) => ({ coins: p.ledger.start, stamps: [], photos: [], hand: p.hand.slice(0, FIRST_HAND[p.id]), pass: false, tired: false, pos: START, frozen: [], cold: false, bomb: false, shield: false, revenge: null, hero: structuredClone(p.hero) })); this.hud.onLayout = (l, t, r, b) => stage.inset(l, t, r, b);
    tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos), s.players.map(lookOf)); board.signsOn = true; this.hud.mount(s, this.shown, session.seats); this.off = stage.every(() => { const a = tokens.list[s.turn < 0 ? 0 : this.state.turn]; if (a) { const [x, y] = stage.screen(a.position); this.hud.ringArrows(x, y); } });
    session.onResult = (r) => { this.keep(r.state); this.q.push(r); void this.drain(); }; void this.opening();
  }
  /** Progress of the people is saved after every action, so nothing is lost when a trip ends early */
  private keep(s: GameState) { for (const p of s.players) if (p.kind === "human") saveHero(p.id, p.hero); }
  private sky: HTMLElement | null = null;
  private weather(k?: "rain" | "snow" | "dust") { this.sky?.remove(); this.sky = k ? h("div", { class: "sky " + k, "aria-hidden": "true" }) : null; if (this.sky) this.root.prepend(this.sky); }
  get state() { return this.session.state; }
  private leave() { this.shut(); this.exit(); }
  private shut() { this.over = true; this.weather(); this.off(); this.hud.free(); const { stage, board } = this.v; stage.map(false); stage.speed = 1; board.unmark(); board.ends([]); board.hot([]); board.needs([]); }
  private pace(p: number) { this.v.stage.speed = (this.fast ? 2.2 : 1) * (this.session.seats.includes(p) ? 1 : 1.35); }
  private human(p: number) { return this.session.seats.includes(p); }
  /** the camera takes the place of a player */
  private stand(p: number, s: Shot, toward?: THREE.Vector3) { const { stage, tokens } = this.v, at = tokens.list[p].position; stage.shot(tokens.pos(p), { ...s, yaw: toward ? lean(toward.clone().sub(at)) : 0 }); }
  private async opening() { const { stage } = this.v; this.busy = true; this.hud.turn(0, 1); this.hud.busy(this.state.players[0], "Get ready"); stage.shot(SPOT[START], { view: 6, pitch: 0.75 }); await stage.wait(0.7); const off = this.hud.say("goal-say", t("Collect 6 stamps"), t("Then race back to START.")); await stage.wait(1.8); off(); this.busy = false; if (!this.over) this.session.start(); }
  private async drain() { if (this.busy) return; this.busy = true; let last: Result | undefined; while (this.q.length && !this.over) { last = this.q.shift()!; for (const e of last.events) { if (this.over) break; await this.play(e, last.state); } } this.busy = false; if (last && !this.over) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; if (s.phase === "mini") { void this.mini(s); return; } const p = s.players[s.turn], send = (a: Action) => { this.v.board.ends([]); this.v.board.unmark(); this.hud.busy(p, "On the way"); this.session.send(p.id, a); }, { board, stage } = this.v; this.hud.steps(null);
    if (!this.human(p.id)) { this.hud.busy(p, s.phase === "fork" ? "Choosing a road" : s.phase === "event" ? "Deciding" : "Thinking"); void stage.wait(s.phase === "event" ? 0.55 : s.phase === "fork" ? 0.3 : 0.55).then(() => { if (!this.over) this.session.ready(); }); return; }
    if (s.phase === "move") { board.unmark(); this.hud.move(s, send); }
    else if (s.phase === "event") this.hud.event(s, send);
    else { this.ways = exits(s).map((to, i) => ({ ids: leadsTo(p.pos, to).ids, color: BRANCH[i % 6] })); board.roadsTo(this.ways); this.hud.fork(s, (to) => { const a = SPOT[p.pos], b = SPOT[to]; return (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI; }, send); }
  }
  /** Between two rounds: everyone on this device plays the same mini-game, or lets it play itself */
  private async mini(s: GameState) {
    const id = s.mini!, people = this.session.seats, scores: (number | null)[] = s.players.map(() => null); this.v.dice.hide(); this.v.board.unmark(); this.v.board.ends([]); this.hud.steps(null); this.hud.map(false); this.root.querySelector(".modal")?.remove(); this.hud.busy(s.players[s.turn], "Mini-game time"); minis.played(id);
    if (minis.auto()) { const off = this.hud.say("turn-say", L(miniOf(id).name), t("Mini-game, played automatically")); await this.v.stage.wait(0.9); off(); } else { const r = await runMini(this.root, id, people.map((p) => this.hud.seat(p)), t("Round {n}: mini-game", { n: s.round })); people.forEach((p, i) => (scores[p] = r[i])); }
    if (!this.over) this.session.send(s.turn, { type: "mini", scores });
  }
  private who(p: number, s: GameState) { return nameOf(s.players[p]); }
  private human1(p: Player) { return p.kind === "human"; }
  /** A computer traveler says something, not every time */
  private feel(p: number, e: string, s: GameState) { if (s.players[p].kind === "cpu" && Math.random() < 0.5) this.hud.react(p, e); }
  private some(not: number, s: GameState) { const C = s.players.filter((q) => q.kind === "cpu" && q.id !== not); return C.length ? C[Math.floor(Math.random() * C.length)].id : -1; }
  /** Passport and discovery of the day: only for people, and never in the way */
  private seen(p: Player, at: number) { const c = BOARD[at].place; if (!c || !this.human1(p)) return; const fresh = visit(c.key), found = discover(c.key); if (fresh) this.news++; if (found) toast(this.root, `${t("Discovery of the day!")} ${placeName(c.key)}`); else if (fresh) toast(this.root, t("New passport stamp: {place} ({n} of {all})", { place: placeName(c.key), n: Object.keys(passport()).length, all: PLACES.length })); }
  /** The two nearest to the finish are within 3 steps of each other, and at most 40 steps from it. Uses the real distance to the finish, and speaks up only when it becomes true. */
  private race(s: GameState) { if (s.round < 2) return; const [a, b] = s.players.map((p) => ({ p, n: this.hud.left(p.id) })).sort((x, y) => x.n - y.n), key = a.n <= 40 && b.n - a.n <= 3 ? [a.p.id, b.p.id].sort().join() : ""; if (key && key !== this.close) toast(this.root, `${t("Close race!")} ${t("To the finish: {a} {x}, {b} {y}. Difference: {d}.", { a: nameOf(a.p), x: num(a.n, "step"), b: nameOf(b.p), y: num(b.n, "step"), d: num(b.n - a.n, "step") })}`); this.close = key; }
  private async play(e: GameEvent, s: GameState) {
    const { stage: st, board, tokens, dice } = this.v, hud = this.hud; if (e.t === "hotspots") { hud.hotNow = e.places; board.hot(e.places); return; }
    const v = this.shown[e.p], me = this.who(e.p, s), pl = s.players[e.p], up = () => hud.refresh(e.p);
    switch (e.t) {
      case "turn": { this.asked = null; if (e.p === 0) this.race(s); this.sync(s); this.pace(e.p); this.hops = 0; this.gains = false; dice.hide(); hud.steps(null); board.unmark(); tokens.settle(); hud.turn(e.p, e.round); hud.busy(pl, "Next up"); tokens.setActive(e.p, pl.chara); board.needs(v.stamps); board.target(goal(v.pos, [...v.stamps, ...v.frozen])); this.stand(e.p, SHOT.turn, SPOT[goal(v.pos, [...v.stamps, ...v.frozen])]); const off = this.session.seats.length > 1 && this.human(e.p) ? hud.say("turn-say", turnOf(pl)) : null; await st.wait(off ? 1 : 0.6); off?.(); break; }
      case "income": { v.coins += e.n; up(); if (this.human(e.p)) { sfx.plus(); const off = hud.say("coin-say", `+${e.n}`, t("from your photo album"), ic("camera")); await st.wait(0.75); off(); } break; }
      case "draw": { v.hand.push(...e.cards); break; }
      case "play": { const c = e.cards.map((i) => v.hand[i]); v.hand = v.hand.filter((_, i) => !e.cards.includes(i)); v.tired = false; sfx.card(); if (!this.human(e.p)) { const off = hud.say("cards-say", "", "", h("div", { class: "hand" }, ...c.map((n) => h("span", { class: "num n" + n }, String(n))))); await st.wait(0.65); off(); } hud.steps(e.total); this.stand(e.p, SHOT.walk); break; }
      case "dice": { v.tired = false; sfx.roll(); await dice.roll(e.value, () => sfx.dice()); await dice.away(); hud.steps(e.value + (e.plus ?? 0)); this.stand(e.p, SHOT.walk); break; }
      case "back": { sfx.card(); await tokens.face(e.p, SPOT[this.ahead(s, e.p)]); break; }
      case "fork": { this.stand(e.p, SHOT.fork); hud.steps(e.left); await st.wait(this.human(e.p) ? 0.25 : 0.1); break; }
      case "step": { v.pos = e.to; this.seen(pl, e.to); board.unmark(); if (!(this.hops % 3)) this.stand(e.p, SHOT.walk, SPOT[e.to]); await tokens.hop(e.p, e.from, e.to, this.hops++, (k) => board.bump(e.to, k)); board.bump(e.to, 0); hud.steps(e.left); break; }
      case "stamp": { v.stamps.push(e.city); v.frozen = v.frozen.filter((k) => k !== e.city); sfx.goal(); up(); board.needs(v.stamps); this.burst(SPOT[placeId(e.city)], 40); const off = hud.stamp(e.city, isYou(pl) ? t("You have {n} of 6 stamps", { n: v.stamps.length }) : t("{name} has {n} of 6 stamps", { name: me, n: v.stamps.length })); board.target(goal(v.pos, [...v.stamps, ...v.frozen])); { const r = this.some(e.p, s); if (r >= 0) this.feel(r, "👏", s); } await st.wait(1.2); off(); break; }
      case "coins": { v.coins += e.delta; up(); (e.delta > 0 ? sfx.plus : sfx.minus)(); if (!this.gains && e.p === s.turn && e.delta > 0) { const off = hud.say("coin-say", `+${e.delta}`, `${t("coins")}: ${v.coins - e.delta} → ${v.coins}`, ic("coin")); await st.wait(0.75); off(); } break; }
      case "land": { hud.steps(null); board.unmark(); tokens.settle(); break; }
      case "hot": { this.gains = true; this.feel(e.p, "🔥", s); sfx.goal(); this.burst(SPOT[v.pos], 70); this.closeUp(e.p, v.pos); const off = hud.say("hot-say", t("Hot spot!"), `${isYou(pl) ? t("You are first here.") : t("{n} is first here.", { n: me })} ${t(RARITY[e.rarity])}`, ic("hot"), effects({ c: e.coins, ...(v.photos.includes(e.place) ? {} : { photo: true as const }) })); await tokens.cheer(e.p, 1.3); off(); break; }
      case "photo": { v.photos.push(e.place); this.closeUp(e.p, v.pos); this.flash(); sfx.photo(); const off = hud.polaroid(e.p, e.place, e.n); await st.wait(1.35); off(); break; }
      case "pass": { v.pass = e.on; if (e.on && !this.gains) { sfx.plus(); const off = hud.say("coin-say", t("Free ride"), t("Your next bus, train, ferry or balloon."), ic("pass")); await st.wait(1.1); off(); } break; }
      case "tired": { v.tired = true; break; }
      case "event": { this.gains = false; { const x = s.event ? eventNow(s) : null; this.asked = x ? { title: x.title, labels: x.answers.map((a) => a.label) } : null; } this.weather(localOf(e.id)?.sky); this.closeUp(e.p, v.pos); await st.wait(this.human(e.p) ? 0.45 : 0.3); break; }
      case "answer": { this.gains = true; const other = e.who === undefined ? "" : this.who(e.who, s), cpu = !this.human(e.p), fx = e.fx; if (cpu && this.asked) { const off = hud.say("ask-say", t(this.asked.title), t(this.asked.labels[e.i], { who: other })); await st.wait(0.9); off(); } this.feel(e.p, e.good ? "👏" : "😱", s); (e.good ? sfx.plus : sfx.minus)(); const off = hud.say(e.good ? "good-say" : "bad-say", t(e.text, { who: other }), "", null, effects(fx)); await (e.good ? tokens.cheer(e.p, 1.05) : tokens.slump(e.p)); await st.wait(0.45); off(); this.weather(); break; }
      case "ride": { this.gains = false; board.unmark(); dice.hide(); hud.steps(null); await tokens.ride(e.p, e.mode, e.from, e.to); v.pos = e.to; this.seen(pl, e.to); up(); this.stand(e.p, SHOT.turn); await st.wait(0.25); break; }
      case "gift": { const off = hud.say("coin-say", `${t("Welcome reward")} +${e.coins}`, t("A sure gift for your first game."), ic("coin")); this.gains = true; sfx.goal(); await st.wait(1.6); off(); break; }
      case "talk": { v.hero = structuredClone(pl.hero); const l = localIn(e.region), mine = this.human(e.p), off = hud.say("folk-say", t(l.name), mine ? t({ quest: "I knew I could count on you!", tip: "Take the quiet road. Trust me.", buy: "Good choice. Safe travels!", gift: "For me? You are a true friend!" }[e.kind]) : t("{a} talks with {b}", { a: me, b: t(l.name) }), h("img", { src: this.v.pic.portrait(localLook(l)), alt: "" })); this.gains = true; sfx.plus(); await st.wait(mine ? 1.2 : 0.7); off(); break; }
      case "item": { v.hero = structuredClone(pl.hero); if (!e.on) v.tired = pl.tired; up(); if (!e.on && this.asked) { break; } const off = hud.say("coin-say", (e.on ? "+ " : "") + t(ITEMS[e.item].name), e.full ? t("The bag is full: 1 coin instead.") : e.on ? t("in the bag") : t(ITEMS[e.item].note), ic(ITEM_ICON[e.item])); sfx.plus(); this.gains = true; await st.wait(this.human(e.p) ? 1 : 0.55); off(); break; }
      case "quest": { v.hero = structuredClone(pl.hero); const q = questOf(e.id); if (e.step === "on") { up(); toast(this.root, `${t(q.name)} ${e.n}/${q.goal.n}`); break; } if (e.step === "new") { up(); const off = hud.say("quest-say", t("New quest"), `${t(q.name)}: ${t(q.text)}`, ic("quest")); await st.wait(1.3); off(); break; } v.coins += e.coins; up(); sfx.goal(); this.burst(SPOT[v.pos], 40); const off = hud.say("quest-say", t("Quest complete!"), t(q.name) + (e.bonus ? ` (${t("+{n} for the last place", { n: e.bonus })})` : ""), ic("quest"), [chip("coin", "+" + e.coins, "gold"), ...reward(q).slice(1).filter((x): x is HTMLElement => !!x)]); await st.wait(1.5); off(); break; }
      case "level": { v.hero = structuredClone(pl.hero); up(); sfx.goal(); this.burst(tokens.list[e.p].position, 50); const off = hud.say("level-say", t("Level {n}!", { n: e.level }), levelText(e.level), ic("star")); await tokens.cheer(e.p, 1.2); off(); break; }
      case "trick": {
        const a = { a: me, b: this.who(e.to, s) }, T = TRICK[e.kind], mine = this.human(e.p) || this.human(e.to), title = e.kind === "steal" ? t("{a} tries to steal from {b}", a) : e.kind === "block" ? t("{a} tries to block {b}", a) : e.kind === "revenge" ? t("{a} takes revenge on {b}", a) : t("{a} tries to pass the bomb to {b}", a); this.gains = true; this.stand(e.to, SHOT.turn); const o1 = hud.say("ask-say", title, `${pct(T.p)}${T.cost ? ` · −${T.cost} ${t("coins")}` : ""}`, ic(e.kind === "pass" ? "bomb" : "chance")); await st.wait(mine ? 1.1 : 0.7); o1();
        (e.good ? sfx.plus : sfx.minus)(); const back = e.good && e.kind !== "revenge" && this.human(e.to) ? " " + t("You may take revenge on your turn: free, {p} chance.", { p: pct(TRICK.revenge.p) }) : "", o2 = hud.say(e.good ? "good-say" : "bad-say", t(e.good ? "Success!" : "It failed."), (!e.good ? t("Nothing happens to {b}.", a) : e.kind === "block" ? t("{b} may only play 1 card on the next move.", a) : e.kind === "pass" ? t("{b} has the bomb now.", a) : t("{n} taken from {b}.", { ...a, n: num(e.coins, "coin") })) + back); this.feel(e.to, e.good ? "😭" : "😂", s); await st.wait(mine ? 1.7 : 0.9); o2(); this.sync(s); this.stand(e.p, SHOT.turn); break; }
      case "swap": { sfx.jet(); const off = hud.say("ask-say", t("{a} and {b} trade places", { a: me, b: this.who(e.to, s) })); st.shot(SPOT[e.b], SHOT.turn); await tokens.swap(e.p, e.to, e.a, e.b); v.pos = e.b; this.shown[e.to].pos = e.a; up(); hud.refresh(e.to); this.feel(e.to, "😱", s); await st.wait(0.5); off(); break; }
      case "freeze": { v.cold = true; up(); break; }
      case "frozen": { v.frozen.push(e.city); up(); const off = hud.say("ask-say", placeName(e.city), t("Frozen: the stamp arrives at the end of the next turn."), ic("freeze")); await st.wait(1.2); off(); break; }
      case "bomb": { v.bomb = e.on; up(); if (!e.on && s.players[e.p].bomb === 0 && BOARD[v.pos].kind === "rest") { sfx.plus(); const off = hud.say("good-say", t("The bomb is gone."), t("A REST space makes you safe.")); await st.wait(1); off(); } break; }
      case "boom": { v.bomb = false; v.coins -= e.coins; up(); sfx.minus(); this.closeUp(e.p, v.pos); const off = hud.say("bad-say", t("Boom!"), t("The time bomb went off."), ic("bomb"), [chip("coin", "−" + e.coins, "bad")]); this.feel(e.p, "😱", s); await st.wait(1.3); off(); break; }
      case "mini": break;
      case "minigame": this.prize = e; break;
      case "payout": {
        const m = this.prize, before = this.shown.map((x) => x.coins); this.shown.forEach((x, i) => { x.coins += e.pay[i] + (e.kind === "round" && m ? m.pay[i] : 0); hud.refresh(i); }); if (e.kind === "final" || !m) { const off = hud.say("coin-say", t("Final payout"), e.pay.map((n, i) => `${this.who(i, s)} +${n}`).join(" · "), ic("ranks")); sfx.plus(); await st.wait(1.6); off(); break; }
        this.prize = null; sfx.goal(); const w = m.ranks.indexOf(1); this.feel(w, "🔥", s); const rows: Row[] = s.players.map((p, i) => ({ seat: hud.seat(p.id), raw: m.scores[i], auto: m.auto[i], rank: m.ranks[i], pay: m.pay[i], place: e.ranks[i], bonus: e.pay[i], before: before[i], after: this.shown[i].coins })); await miniResult(this.root, m.id, m.round, rows, minis.auto() ? 4 : 9); break; }
      case "win": { hud.steps(null); dice.hide(); tokens.settle(); await this.ending(e.ranking, s); }
    }
  }
  private asked: { title: string; labels: string[] } | null = null;
  /** Things that change without an event of their own */
  private sync(s: GameState) { s.players.forEach((p, i) => { const v = this.shown[i]; v.shield = p.shield > 0; v.revenge = p.revenge; v.cold = p.freeze > 0; v.bomb = p.bomb > 0; v.hero = structuredClone(p.hero); this.hud.refresh(i); }); }
  private ahead(s: GameState, p: number) { const q = s.players[p]; return leadsTo(q.from!, q.pos).ids[2] ?? q.pos; }
  private closeUp(p: number, id: number) { void this.v.tokens.toCamera(p, 0.25); const { stage, tokens } = this.v, at = tokens.list[p].position; if (BOARD[id].place) { const c = scene(id, at); stage.shot(c, { ...SHOT.event, yaw: lean(c.clone().sub(at)) * 0.7 }); } else this.stand(p, { view: 2.5, pitch: 0.55 }); }
  private flash() { const f = h("div", { class: "flash" }); this.root.append(f); setTimeout(() => f.remove(), 400); }
  /** confetti */
  private burst(at: THREE.Vector3, n: number) {
    const { stage } = this.v, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), o = new THREE.Object3D(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.5).add(new THREE.Vector3(0, 2.6 + Math.random() * 1.8, 0)), r: Math.random() * 9 })), col = [...CHARA.map((c) => c.color), "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(1.8, (t) => { const x = t * 1.8; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.85); o.position.y += 0.5 - 1.7 * x * x; o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); });
  }
  private async ending(rank: number[], s: GameState) {
    const { stage, tokens, board } = this.v, w = s.players[rank[0]]; this.hud.map(false); tokens.setActive(-1); board.target(null); board.unmark(); stage.speed = 1; this.closeUp(w.id, START); sfx.win(); await stage.wait(0.5); this.burst(SPOT[START], 110); await tokens.cheer(w.id, 1.5); this.burst(SPOT[START], 90); await stage.wait(0.4); if (this.over) return;
    const news = this.news; endScreen(this.root, s, rank, { face: (p) => this.hud.face(p), news, again: () => { this.shut(); this.again(); }, title: () => this.leave() });
  }
}
