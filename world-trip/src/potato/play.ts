import * as THREE from "three";
import { applause, musicNow, setMusic, sfx, sting } from "../audio.ts";
import { nth, t } from "../i18n.ts";
import type { Rival } from "../mini/index.ts";
import { Hero } from "../platform/hero.ts";
import { HZ } from "../platform/rules.ts";
import { IDLE, type Input } from "../platform/sim.ts";
import { rig } from "../store.ts";
import { h, ic, icon } from "../ui/dom.ts";
import { howto } from "../ui/howto.ts";
import { btn, modal } from "../ui/modal.ts";
import type { Stage } from "../view/stage.ts";
import { limbs } from "../view/travelers.ts";
import { arena } from "./arena.ts";
import { alone, result, type TossDrive } from "./drive.ts";
import { hands } from "./hands.ts";
import { FIELD, ID, TIME } from "./rules.ts";
import { alive, places, type Happening } from "./sim.ts";

/* One match on the screen. Who moves it on, this device or the room on the server, is drive.ts; this file shows it and passes on what the hands do. */
const time = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3();
const bombPic = () => { const i = h("i", { class: "hbomb", "aria-hidden": "true" }); i.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="8" fill="#2A2E45" stroke="#fff" stroke-width="2"/><path d="M15 7l2-2.500q2-2 4 0" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><circle cx="21" cy="5" r="2.200" fill="#FFC83D"/></svg>'; return i; };
export const match = (root: HTMLElement, stage: Stage, field: Rival[], me: number, seed: number) => show(root, stage, field, me, alone(field.length, me, seed));
export function show(root: HTMLElement, stage: Stage, field: Rival[], me: number, drive: TossDrive): Promise<number[]> {
  return new Promise((done) => {
    const m = drive.m, world = arena(stage.lite, stage.scene.environment), cam = new THREE.PerspectiveCamera(55, 1, 0.1, 160), heroes = field.map((f, i) => new Hero(f.chara, f.look, f.name, f.color, i === me)); heroes.forEach((x) => x.into(world.scene));
    const was = musicNow(), blown = new Map<number, number>(), spot = new THREE.Vector3(), from = new THREE.Vector3(); let yaw = m.bodies[me].yaw, tip = 0.42, who = me, gone = false, paused = false, last = performance.now(), ended = 0, shake = 0, fx = m.bodies[me].x, fz = m.bodies[me].z, fresh = true, lost = false, said = "", deaf = 0, out = 0, beat = 0, hot = 0, held = -1, fly = 1; setMusic("tense");
    /* ---- on the screen: few things, all at the edge ---- */
    const clock = h("b", {}, time(TIME.game)), count = h("b", {}, String(field.length)), faces = field.map((f) => h("span", { class: "pf", style: `--c:${f.color}`, role: "img", "aria-label": f.name }, h("img", { src: f.face, alt: "" }), h("em", {}), bombPic())), note = h("div", { class: "pnote", role: "status" }), big = h("div", { class: "pcount", role: "status" }), news = h("div", { class: "hnews", role: "status" }), eye = h("div", { class: "peye", hidden: true }, h("b", {})), edge = h("div", { class: "hedge", hidden: true, "aria-hidden": "true" }, h("i", {}), h("b", {}, "BOMB")), hint = h("div", { class: "hhint" }, t("Click: the mouse turns the view"));
    const area = h("div", { class: "pgame hgame", tabindex: -1, "aria-label": "HOT POTATO" }, h("div", { class: "hred" }), h("div", { class: "hleft" }, btn("pmenu", () => menu(), [icon.menu()], { "aria-label": t("Menu"), "data-tap": "" }), h("div", { class: "halive", role: "img", "aria-label": t("Still in") }, ic("person"), count)), h("div", { class: "pclock hclock" }, clock), h("div", { class: "pfaces hfaces" }, ...faces), note, big, news, eye, edge, hint, h("div", { class: "pline", role: "status" }, t("Weak connection"))); root.append(area); area.focus({ preventScroll: true });
    const H = hands(area, t("Move"), () => menu(), () => !paused && !ended); H.sense = rig.sense(); H.catch(); stage.quality(rig.quality());
    const again = (e: HTMLElement) => { e.classList.remove("on"); void e.offsetWidth; e.classList.add("on"); }, say = (x: string, cls = "") => { note.className = "pnote " + cls; note.textContent = x; again(note); }, tell = (x: string) => { if (said === x) return; said = x; big.textContent = x; if (x) again(big); else big.classList.remove("on"); };
    say(H.touch ? t("Left thumb: run. Right thumb: view.") : t("WASD: run. Mouse: view."), "pn-how");
    const mark = () => { const P = places(m); count.textContent = String(alive(m).length); faces.forEach((f, i) => { const o = m.bodies[i].out >= 0; f.classList.toggle("pout", o); f.classList.toggle("hhas", m.holder === i); f.querySelector("em")!.textContent = o || m.over ? nth(P[i]) : ""; f.setAttribute("aria-label", `${field[i].name}: ${o ? nth(P[i]) : m.holder === i ? t("has the bomb") : t("still in")}`); }); area.classList.toggle("hmine", m.holder === me); };
    /* ---- the menu stops the match only when nobody else is playing ---- */
    const menu = () => {
      if (paused || ended || gone) return; paused = true; H.free(); let box: HTMLElement; const back = () => { box.remove(); paused = false; last = performance.now(); area.focus({ preventScroll: true }); H.catch(); }, pick = <T,>(name: string, L: [T, string][], now: () => T, set: (v: T) => void) => { const row = h("div", { class: "psegs", role: "group", "aria-label": name }), fill = () => row.replaceChildren(...L.map(([v, n]) => btn("pseg", () => { set(v); fill(); (row.children[L.findIndex((x) => x[0] === v)] as HTMLElement).focus(); }, [n], { "aria-pressed": String(now() === v) }))); fill(); return h("div", { class: "pset" }, h("b", {}, name), row); };
      box = modal(root, t("Menu"), "pbox", h("h2", {}, t(drive.waits ? "Paused" : "Menu")), pick(t("Look speed"), [[0.6, t("Slow")], [1, t("Normal")], [1.6, t("Fast")]], () => rig.sense(), (v) => { rig.setSense(v); H.sense = v; }), pick(t("Picture"), [["auto", t("Auto")], ["high", t("High")], ["low", t("Light")]] as ["auto" | "high" | "low", string][], () => rig.quality(), (v) => { rig.setQuality(v); stage.quality(v); }), howto(ID), h("div", { class: "row" }, btn("second", () => { back(); H.free(); drive.quit(); if (drive.rush) drive.rush(); else finish(); }, [t("Give up")]), btn("main", back, [t("Keep playing")], { "data-close": "" })));
    };
    /* ---- what happens ---- */
    const sway = (p: number) => { fly = held < 0 ? 1 : 0; from.copy(spot); held = p; }, shout = (top: string, sub: string) => { news.replaceChildren(h("b", {}, top), h("span", {}, sub)); again(news); };
    const happen = (L: Happening[]) => {
      for (const e of L) {
        if (e.t === "give") { sway(e.p); beat = 0; sfx.horn(); const b = m.bodies[e.p]; world.puff(b.x, 1.2, b.z, 10, "#FF5A4A", 2.4, 0.12); if (e.p === me) { navigator.vibrate?.([40, 40, 40]); say(t("You have the bomb! Pass it on!"), "pn-hot"); } else say(t("{n} has the bomb!", { n: field[e.p].name }), m.bodies[me].out < 0 ? "" : "pn-bad"); }
        else if (e.t === "pass") { sway(e.q); heroes[e.p].hop(); heroes[e.q].hit(); const a = m.bodies[e.p], b = m.bodies[e.q]; world.puff((a.x + b.x) / 2, 1, (a.z + b.z) / 2, 9, "#FFE45C", 3, 0.11); sfx.pass(); if (e.q === me) { shake = 0.16; navigator.vibrate?.([30, 30, 60]); say(t("You have the bomb! Pass it on!"), "pn-hot"); } else if (e.p === me) { navigator.vibrate?.(25); say(t("Passed on! Run!"), "pn-good"); } }
        else if (e.t === "boom") { const [x, , z] = drive.at[e.p]; world.boom(x, 0.8, z); held = -1; blown.set(e.p, 0); heroes[e.p].tag.visible = false; const d = Math.hypot(x - fx, z - fz); shake = Math.max(shake, 0.6 - d * 0.03); sfx.boom(); navigator.vibrate?.(e.p === me ? [90, 40, 160] : 60); shout(t("BOOM!"), e.p === me ? t("You are out!") : t("{n} is out!", { n: field[e.p].name })); note.classList.remove("on"); }
        else if (e.t === "phase" && e.phase === "sudden") { area.classList.add("hsudden"); sfx.horn(); say(t("Sudden death! Short fuses!"), "pn-hot"); } mark();
      }
      if (m.over && !ended) {
        ended = performance.now(); paused = false; held = -1; root.querySelector(".pbox")?.closest(".modal")?.remove(); H.free(); mark(); const w = alive(m)[0] ?? places(m).indexOf(1), P = places(m); who = w; if (m.bodies[w].out < 0) heroes[w].cheer = true; eye.hidden = true; area.classList.add("pdone"); tell(""); news.classList.remove("on"); sting("result"); applause(w === me); if (w === me) sfx.win();
        news.replaceChildren(); note.className = "pnote hwin"; note.style.setProperty("--c", field[w].color); note.replaceChildren(h("img", { src: field[w].face, alt: "" }), h("span", {}, w === me ? null : h("small", {}, t("Champion")), h("b", {}, w === me ? t("You win!") : field[w].name), ...(w === me ? [] : [h("em", {}, t("You: {k} place", { k: nth(P[me]) }))]))); again(note); setTimeout(finish, 4200);
      }
    };
    const input = (): Input => { if (ended || paused) return IDLE; const [x, y] = H.move(), s = Math.sin(yaw), c = Math.cos(yaw); return { x: s * y - c * x, z: c * y + s * x, jump: false }; };
    /* ---- the picture ---- */
    const update = (_dt: number, w: number, hh: number) => {
      const now = performance.now(), real = Math.min(1, (now - last) / 1000); last = now; if (gone) return; const tall = hh > w, [tx, ty] = H.turn(real); yaw += tx; tip = Math.max(0.14, Math.min(1.1, tip + ty)); const still = paused && drive.waits, dt = still ? 0 : real;
      if (!still) happen(drive.run(real, input)); if (gone) return; const pos = drive.at, tk = (ended ? m.tick : drive.time()) / HZ, quiet = drive.silence(); area.classList.toggle("pweak", !ended && quiet > 1.2); deaf = quiet > 1.2 ? deaf + real : 0; if (!ended && deaf > 12) { lost = true; finish(); return; }
      // somebody who is out follows the bomb; a match against the computer is over soon after
      if (!ended && m.bodies[me].out >= 0) { out ||= now; if (drive.rush && now - out > 3500) { drive.rush(); return; } if (now - out > 1600) { const q = m.holder >= 0 ? m.holder : m.bodies[who].out < 0 ? who : (alive(m)[0] ?? who); if (q !== who) { who = q; } eye.hidden = false; eye.firstElementChild!.textContent = t("Watching {n}", { n: field[who].name }); } }
      const [X, , Z] = pos[who], ease = fresh ? 1 : 1 - Math.exp(-(who === me ? 13 : 4) * real); fx += (X - fx) * ease; fz += (Z - fz) * ease; fresh = false; if (ended) yaw += real * 0.55;
      const intro = Math.max(0, 1 - tk / (TIME.go - 3)), q = intro * intro * (3 - 2 * intro), wide = tall ? 9 : 7.6, dist = (ended ? 5 : wide) + q * 14, pitch = (ended ? 0.24 : tip + (tall ? 0.14 : 0)) * (1 - q) + 0.68 * q, a = yaw + q * 2.2; shake = Math.max(0, shake - real * 0.9); const j = () => (Math.random() - 0.5) * shake, lift = ended ? 1.15 : 1;
      cam.fov = tall ? 64 : 52; cam.aspect = w / hh; cam.position.set(fx * (1 - q) - Math.sin(a) * Math.cos(pitch) * dist + j(), lift + Math.sin(pitch) * dist + j(), fz * (1 - q) - Math.cos(a) * Math.cos(pitch) * dist); cam.lookAt(fx * (1 - q), lift, fz * (1 - q)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      world.sun.target.position.set(fx * (1 - q), 0, fz * (1 - q)); world.sun.position.set(world.sun.target.position.x - 7, 24, world.sun.target.position.z + 9);
      heroes.forEach((o, i) => {
        const [x, , z] = pos[i], b = m.bodies[i], k = blown.get(i); if (b.out >= 0) {
          // blown up: a high somersault, and gone in a cloud
          const s = k ?? 0; if (k !== undefined) blown.set(i, k + dt); o.tag.visible = false; if (k === undefined || s > 1.7) { o.update(b, x, -20, z, null, dt, 9); return; } const n = Math.hypot(x, z) || 1, y = 8.5 * s - 5 * s * s; o.update({ ...b, vx: 0, vz: 0, vy: 1, ground: false }, x + (x / n) * s * 3.4, Math.max(0, y), z + (z / n) * s * 3.4, null, dt, 9); o.body.rotation.x = -s * 9; o.body.position.y = 0; if (s + dt > 1.7) { world.puff(o.root.position.x, 0.8, o.root.position.z, 12, "#ffffff", 2.6, 0.24); sfx.hop(0); } else if (Math.random() < dt * 40) world.puff(o.root.position.x, y + 0.6, o.root.position.z, 1, "#6b7083", 0.6, 0.26); return;
        }
        o.update(b, x, 0, z, 0, dt, cam.position.distanceTo(V.set(x, 0, z))); o.tag.position.y += held === i && i !== me ? 0.1 : 0;
        if (held === i) { const l = limbs(o.body); l.arms.forEach((arm, n) => arm.quaternion.slerp(Q.setFromEuler(E.set(-1.35, 0, (n ? -1 : 1) * 0.12)), 0.94)); l.elbows.forEach((e) => e.quaternion.slerp(Q.setFromEuler(E.set(-0.2, 0, 0)), 0.9)); }
      });
      /* the bomb: in the hands, blinking and beeping faster and faster. How long it still takes is nowhere to be read */
      if (held >= 0 && m.bodies[held].out < 0) {
        const o = heroes[held], r = o.root.rotation.y; fly = Math.min(1, fly + dt / 0.14); V.set(o.root.position.x + Math.sin(r) * 0.66, 0.98 + Math.sin(tk * 9) * 0.02, o.root.position.z + Math.cos(r) * 0.66); spot.copy(from).lerp(V, fly); spot.y += Math.sin(fly * Math.PI) * 0.7; const k = m.heat / 15, every = 0.95 - 0.83 * k ** 0.8; beat -= dt; hot = Math.max(0, hot - dt / Math.min(0.3, every * 0.62)); if (beat <= 0) { beat = every; hot = 1; const near = Math.max(0.25, 1 - Math.hypot(spot.x - fx, spot.z - fz) / 15); sfx.beep(k, held === me ? 1 : near * 0.75); } world.bomb(spot, hot, held === me ? 2.55 : 3.05, edge.hidden ? Math.min(1, cam.position.distanceTo(spot) / 7) : 0); area.style.setProperty("--hot", String(hot));
      } else { world.bomb(null, 0, 0); area.style.setProperty("--hot", "0"); }
      world.update(dt, a, w / hh, q > 0.02 ? 0 : dist - 0.4); if (ended && Math.random() < real * 16) world.puff(fx + (Math.random() - 0.5) * 4, 3.6, fz + (Math.random() - 0.5) * 4, 3, ["#FF6B6B", "#FFD34E", "#4CC3F0", "#7ED957"][Math.floor(Math.random() * 4)], 1.4, 0.1);
      // the bomb is behind me or beside the picture: a sign at the edge says where
      const far = held >= 0 && held !== me && who === me && q < 0.01 && !ended; if (far) { V.copy(spot).setY(1.2).applyMatrix4(cam.matrixWorldInverse); const behind = V.z > -0.1, z = Math.max(0.1, Math.abs(V.z)), f = 1 / Math.tan((cam.fov * Math.PI) / 360); let x = (V.x / z) * (f / cam.aspect), y = (V.y / z) * f; if (behind) { y = -1; x = Math.sign(V.x || 1) * Math.min(1, Math.abs(V.x) / 2.5); } const off = behind || Math.abs(x) > 1 || Math.abs(y) > 1; edge.hidden = !off; if (off) { const cx = Math.max(-1, Math.min(1, x)), cy = behind ? -1 : Math.max(-1, Math.min(1, y)), px = w / 2 + cx * (w / 2 - 44), py = hh / 2 - cy * (hh / 2 - (cy < 0 ? (H.touch && tall ? 210 : 60) : 110)); edge.style.transform = `translate(${px}px,${py}px)`; (edge.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(cx * w, cy * hh)}rad)`; } } else edge.hidden = true;
      hint.hidden = H.touch || H.caught() || paused || !!ended || tk < 1; if (!ended) { const s = m.phase === "sudden" ? t("Sudden death") : time(Math.ceil(TIME.game - Math.max(0, tk - TIME.go))); if (clock.textContent !== s) clock.textContent = s; }
      const c = TIME.go - tk; if (c > 0 && c <= 3) { const n = String(Math.ceil(c)); if (said !== n) { tell(n); sfx.count(); } } else if (c <= 0 && c > -0.7) { if (said !== "GO!") { tell("GO!"); sfx.go(); } } else if (said) tell("");
    };
    const sleep = () => { if (document.hidden && drive.waits) menu(); }; document.addEventListener("visibilitychange", sleep);
    const finish = () => { if (gone) return; gone = true; document.removeEventListener("visibilitychange", sleep); if (stage.stand?.scene === world.scene) stage.stand = null; H.close(); area.remove(); root.querySelector(".pbox")?.closest(".modal")?.remove(); world.close(); drive.close(); heroes.forEach((x) => x.close()); stage.quality("auto"); if (was) setMusic(was); done(lost ? [] : result(drive)); };
    stage.stand = { scene: world.scene, camera: cam, update }; mark(); (window as unknown as { HP?: unknown }).HP = new URLSearchParams(location.search).has("debug") ? { m, drive, H, heroes, cam, FIELD, get yaw() { return yaw; }, set yaw(v: number) { yaw = v; }, happen } : undefined;
  });
}
