import * as THREE from "three";
import { sfx } from "./audio.ts";
import { BOARD, goal, leadsTo, placeId, START } from "./core/board.ts";
import { eventOf } from "./core/events.ts";
import { exits, FIRST_HAND } from "./core/game.ts";
import type { Action, GameEvent, GameState, Result } from "./core/types.ts";
import type { Session } from "./session/session.ts";
import { h, ic } from "./ui/dom.ts";
import { effects, Hud, modal, type Pictures, type Shown } from "./ui/hud.ts";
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
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[]; private hops = 0; private fast = false; private v: View; private session: Session; private exit: () => void; over = false; private gains = false; private off: () => void; private ways: { ids: number[]; color: string }[] = []; private root: HTMLElement;
  constructor(root: HTMLElement, v: View, session: Session, exit: () => void) {
    this.root = root; this.v = v; this.session = session; this.exit = exit; const s = session.state, { stage, tokens, board } = v; stage.speed = 1;
    this.hud = new Hud(root, v.pic, {
      ends: (n) => board.ends(n ? reachable(this.state, n) : [], "#ffffff"), speed: () => { this.fast = !this.fast; this.pace(this.state.turn); return this.fast; }, quit: () => this.leave(),
      ride: (r) => { const p = this.state.players[this.state.turn].pos; if (!r) { board.unmark(); return; } board.rideTo(r.mode, p, r.to); const T = r.to.map((k) => SPOT[placeId(k)]), c = T.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(T.length), far = Math.max(...T.map((t) => t.distanceTo(c))); stage.shot(c, { ...SHOT.look, view: Math.max(SHOT.look.view, far * 1.25) }); },
      look: (k) => { if (k === null) this.stand(this.state.turn, SHOT.turn); else stage.map(true, typeof k === "number" ? tokens.list[k].position : SPOT[placeId(k)]); }, map: (on) => stage.map(on), follow: () => stage.follow(),
    });
    this.shown = s.players.map((p) => ({ coins: p.coins, stamps: [], photos: [], hand: p.hand.slice(0, FIRST_HAND[p.id]), pass: false, tired: false, pos: START, hots: 0 })); stage.follow(); stage.onFree = (f) => this.hud.free3d(f); this.hud.onLayout = (l, t, r, b) => stage.inset(l, t, r, b);
    tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos)); board.signsOn = true; this.hud.mount(s, this.shown, session.seats); this.off = stage.every(() => { const a = tokens.list[s.turn < 0 ? 0 : this.state.turn]; if (a) { const [x, y] = stage.screen(a.position); this.hud.ringArrows(x, y); } });
    session.onResult = (r) => { this.q.push(r); void this.drain(); }; void this.opening();
  }
  get state() { return this.session.state; }
  private leave() { this.over = true; this.off(); this.v.stage.onFree = () => {}; this.hud.free(); const { stage, board } = this.v; stage.map(false); stage.speed = 1; board.unmark(); board.ends([]); board.hot([]); board.needs([]); this.exit(); }
  private pace(p: number) { this.v.stage.speed = (this.fast ? 2.2 : 1) * (this.session.seats.includes(p) ? 1 : 1.35); }
  private human(p: number) { return this.session.seats.includes(p); }
  /** the camera takes the place of a player */
  private stand(p: number, s: Shot, toward?: THREE.Vector3) { const { stage, tokens } = this.v, at = tokens.list[p].position; stage.shot(tokens.pos(p), { ...s, yaw: toward ? lean(toward.clone().sub(at)) : 0 }); }
  private async opening() { const { stage } = this.v; this.busy = true; this.hud.turn(0, 1); this.hud.busy(this.state.players[0], "Get ready"); stage.shot(SPOT[START], { view: 6, pitch: 0.75 }); await stage.wait(0.7); const off = this.hud.say("goal-say", "Stamp all 6 cities", "Then be first back at START. Red beams are hot spots: coins and a free photo."); await stage.wait(2.4); off(); this.busy = false; if (!this.over) this.session.start(); }
  private async drain() { if (this.busy) return; this.busy = true; let last: Result | undefined; while (this.q.length && !this.over) { last = this.q.shift()!; for (const e of last.events) { if (this.over) break; await this.play(e, last.state); } } this.busy = false; if (last && !this.over) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; const p = s.players[s.turn], send = (a: Action) => { this.v.board.ends([]); this.v.board.unmark(); this.hud.busy(p, "On the way"); this.session.send(p.id, a); }, { board, stage } = this.v; this.hud.steps(null);
    if (!this.human(p.id)) { this.hud.busy(p, s.phase === "fork" ? "Choosing a road" : s.phase === "event" ? "Deciding" : "Thinking"); void stage.wait(s.phase === "event" ? 0.55 : s.phase === "fork" ? 0.3 : 0.55).then(() => { if (!this.over) this.session.ready(); }); return; }
    if (s.phase === "move") { board.unmark(); this.hud.move(s, send); }
    else if (s.phase === "event") this.hud.event(s, send);
    else { this.ways = exits(s).map((to, i) => ({ ids: leadsTo(p.pos, to).ids, color: BRANCH[i % 6] })); board.roadsTo(this.ways); this.hud.fork(s, (to) => { const a = SPOT[p.pos], b = SPOT[to]; return (Math.atan2(b.x - a.x, -(b.z - a.z)) * 180) / Math.PI; }, send); }
  }
  private who(p: number, s: GameState) { return s.players[p].name; }
  private async play(e: GameEvent, s: GameState) {
    const { stage: st, board, tokens, dice } = this.v, hud = this.hud; if (e.t === "hotspots") { hud.hotNow = e.places; board.hot(e.places); return; }
    const v = this.shown[e.p], me = this.who(e.p, s), pl = s.players[e.p], up = () => hud.refresh(e.p);
    switch (e.t) {
      case "turn": { this.pace(e.p); this.hops = 0; this.gains = false; dice.hide(); hud.steps(null); board.unmark(); tokens.settle(); hud.turn(e.p, e.round); hud.busy(pl, "Next up"); tokens.setActive(e.p, pl.chara); board.needs(v.stamps); board.target(goal(v.pos, v.stamps)); this.stand(e.p, SHOT.turn, SPOT[goal(v.pos, v.stamps)]); const off = this.session.seats.length > 1 && this.human(e.p) ? hud.say("turn-say", `${me}'s turn`) : null; await st.wait(off ? 1 : 0.6); off?.(); break; }
      case "income": { v.coins += e.n; up(); if (this.human(e.p)) { sfx.plus(); const off = hud.say("coin-say", `+${e.n}`, "from your photo album", ic("camera")); await st.wait(0.75); off(); } break; }
      case "draw": { v.hand.push(...e.cards); break; }
      case "play": { const c = e.cards.map((i) => v.hand[i]); v.hand = v.hand.filter((_, i) => !e.cards.includes(i)); v.tired = false; sfx.card(); if (!this.human(e.p)) { const off = hud.say("cards-say", "", "", h("div", { class: "hand" }, ...c.map((n) => h("span", { class: "num n" + n }, String(n))))); await st.wait(0.65); off(); } hud.steps(e.total); this.stand(e.p, SHOT.walk); break; }
      case "dice": { v.tired = false; sfx.roll(); await dice.roll(e.value, () => sfx.dice()); await dice.away(); hud.steps(e.value); this.stand(e.p, SHOT.walk); break; }
      case "back": { sfx.card(); await tokens.face(e.p, SPOT[this.ahead(s, e.p)]); break; }
      case "fork": { this.stand(e.p, SHOT.fork); hud.steps(e.left); await st.wait(this.human(e.p) ? 0.25 : 0.1); break; }
      case "step": { v.pos = e.to; board.unmark(); if (!(this.hops % 3)) this.stand(e.p, SHOT.walk, SPOT[e.to]); await tokens.hop(e.p, e.from, e.to, this.hops++, (k) => board.bump(e.to, k)); board.bump(e.to, 0); hud.steps(e.left); break; }
      case "stamp": { v.stamps.push(e.city); sfx.goal(); up(); board.needs(v.stamps); this.burst(SPOT[placeId(e.city)], 40); const off = hud.stamp(e.city, me === "You" ? "You have" : `${me} has`, v.stamps.length); board.target(goal(v.pos, v.stamps)); await st.wait(1.2); off(); break; }
      case "coins": { v.coins += e.delta; up(); (e.delta > 0 ? sfx.plus : sfx.minus)(); if (!this.gains && e.p === s.turn && e.delta > 0) { const off = hud.say("coin-say", `+${e.delta}`, "coins", ic("coin")); await st.wait(0.75); off(); } break; }
      case "land": { hud.steps(null); board.unmark(); tokens.settle(); break; }
      case "hot": { this.gains = true; v.hots++; up(); sfx.goal(); this.burst(SPOT[v.pos], 70); this.closeUp(e.p, v.pos); const off = hud.say("hot-say", "Hot spot!", `${me === "You" ? "You are" : `${me} is`} first here.`, ic("hot"), effects({ c: e.coins, ...(v.photos.includes(e.place) ? {} : { photo: true as const }) })); await tokens.cheer(e.p, 1.3); off(); break; }
      case "photo": { v.photos.push(e.place); this.closeUp(e.p, v.pos); this.flash(); sfx.photo(); const off = hud.polaroid(pl.chara, e.place, e.n); await st.wait(1.35); off(); break; }
      case "pass": { v.pass = e.on; if (e.on && !this.gains) { sfx.plus(); const off = hud.say("coin-say", "Free ride", "Your next bus, train, ferry or balloon.", ic("pass")); await st.wait(1.1); off(); } break; }
      case "tired": { v.tired = true; break; }
      case "event": { this.gains = false; this.closeUp(e.p, v.pos); await st.wait(this.human(e.p) ? 0.45 : 0.3); break; }
      case "answer": { this.gains = true; const x = eventOf(e.id), a = x.answers[e.i], cpu = !this.human(e.p), fx = a.out.find((o) => o.text === e.text)!.fx; if (cpu) { const off = hud.say("ask-say", x.title, a.label); await st.wait(0.9); off(); } (e.good ? sfx.plus : sfx.minus)(); const off = hud.say(e.good ? "good-say" : "bad-say", e.text, "", null, effects(fx)); await (e.good ? tokens.cheer(e.p, 1.05) : tokens.slump(e.p)); await st.wait(0.45); off(); break; }
      case "ride": { this.gains = false; board.unmark(); dice.hide(); hud.steps(null); await tokens.ride(e.p, e.mode, e.from, e.to); v.pos = e.to; this.stand(e.p, SHOT.turn); await st.wait(0.25); break; }
      case "win": { hud.steps(null); dice.hide(); tokens.settle(); await this.ending(e.ranking, s); }
    }
  }
  private ahead(s: GameState, p: number) { const q = s.players[p]; return leadsTo(q.from!, q.pos).ids[2] ?? q.pos; }
  private closeUp(p: number, id: number) { void this.v.tokens.toCamera(p, 0.25); const { stage, tokens } = this.v, at = tokens.list[p].position; if (BOARD[id].place) { const c = scene(id, at); stage.shot(c, { ...SHOT.event, yaw: lean(c.clone().sub(at)) * 0.7 }); } else this.stand(p, { view: 2.5, pitch: 0.55 }); }
  private flash() { const f = h("div", { class: "flash" }); this.root.append(f); setTimeout(() => f.remove(), 400); }
  /** confetti */
  private burst(at: THREE.Vector3, n: number) {
    const { stage } = this.v, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), o = new THREE.Object3D(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.5).add(new THREE.Vector3(0, 2.6 + Math.random() * 1.8, 0)), r: Math.random() * 9 })), col = [...CHARA.map((c) => c.color), "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(1.8, (t) => { const x = t * 1.8; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.85); o.position.y += 0.5 - 1.7 * x * x; o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); });
  }
  private async ending(rank: number[], s: GameState) {
    const { stage, tokens, board, pic } = this.v, w = s.players[rank[0]]; this.hud.map(false); tokens.setActive(-1); board.target(null); board.unmark(); stage.speed = 1; this.closeUp(w.id, START); sfx.win(); await stage.wait(0.5); this.burst(SPOT[START], 110); await tokens.cheer(w.id, 1.5); this.burst(SPOT[START], 90); await stage.wait(0.4); if (this.over) return;
    modal(this.root, "Results", "end", h("img", { class: "champ", src: pic.faces[w.chara], alt: "", style: `--c:${CHARA[w.chara].color}` }), h("h2", {}, w.name === "You" ? "You win Hot Spot Hunt!" : `${w.name} wins Hot Spot Hunt!`), h("p", {}, `${s.round} rounds`),
      h("ol", {}, ...rank.map((i, k) => { const p = s.players[i], c = CHARA[p.chara]; return h("li", { style: `--c:${c.color}` }, h("b", {}, String(k + 1)), h("img", { src: pic.faces[p.chara], alt: "" }), h("span", {}, p.name), h("i", {}, ic("city"), String(p.stamps.length)), h("i", {}, ic("hot"), String(this.shown[i].hots)), h("i", {}, ic("camera"), String(p.photos.length)), h("i", {}, ic("coin"), String(p.coins))); })), h("button", { class: "main", type: "button", onclick: () => { sfx.tap(); this.leave(); } }, "Play again"));
  }
}
