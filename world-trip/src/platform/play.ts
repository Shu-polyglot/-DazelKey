import * as THREE from "three";
import { applause, sfx, setMusic, sting, musicNow } from "../audio.ts";
import { nth, t } from "../i18n.ts";
import { rig } from "../store.ts";
import type { Stage } from "../view/stage.ts";
import { h, icon } from "../ui/dom.ts";
import { hands } from "../ui/hands.ts";
import { howto } from "../ui/howto.ts";
import { btn, modal } from "../ui/modal.ts";
import type { Rival } from "../mini/index.ts";
import { alone, result, type Drive } from "./drive.ts";
import { Hero } from "./hero.ts";
import { island } from "./island.ts";
import { HZ, TIME } from "./rules.ts";
import { IDLE, lasted, places, tileAt, type Happening, type Input } from "./sim.ts";

/* One match on the screen. Who moves it on, this device or the room on the server, is drive.ts; this file shows it and passes on what the hands do. */
const PHASE: Record<string, string> = { free: "Push the others!", crumble: "The island is breaking!", rush: "Faster and faster!", last: "The last tiles!" };
const time = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
export const match = (root: HTMLElement, stage: Stage, field: Rival[], me: number, seed: number) => show(root, stage, field, me, alone(field.length, me, seed));
export function show(root: HTMLElement, stage: Stage, field: Rival[], me: number, drive: Drive): Promise<number[]> {
  return new Promise((done) => {
    const m = drive.m, world = island(stage.lite, stage.scene.environment, m.tiles), cam = new THREE.PerspectiveCamera(55, 1, 0.1, 160), heroes = field.map((f, i) => new Hero(f.chara, f.look, f.name, f.color, i === me)); heroes.forEach((x) => x.into(world.scene));
    const was = musicNow(), watch = { who: me }, outs: number[] = []; let yaw = m.bodies[me].yaw, tip = 0.5, gone = false, paused = false, last = performance.now(), ended = 0, shake = 0, fx = 0, fy = 0, fz = 0, fresh = true, lost = false, said = "", lateJump = false, warnT = 0, deaf = 0; setMusic("tense");
    /* ---- on the screen ---- */
    const big = h("b", {}, time(TIME.end)), face = field.map((f) => h("span", { class: "pf", style: `--c:${f.color}`, role: "img", "aria-label": f.name }, h("img", { src: f.face, alt: "" }), h("em", {}))), note = h("div", { class: "pnote", role: "status" }), count = h("div", { class: "pcount", role: "status" }), eye = h("div", { class: "peye", hidden: true }), area = h("div", { class: "pgame", tabindex: -1, "aria-label": "PLATFORM SURVIVAL" }, h("div", { class: "ptop" }, h("div", { class: "pclock" }, big, h("i", {})), h("div", { class: "pfaces" }, ...face)), btn("pmenu", () => menu(), [icon.menu()], { "aria-label": t("Menu"), "data-tap": "" }), note, count, eye, h("div", { class: "pline", role: "status" }, t("Weak connection"))); root.append(area); area.focus({ preventScroll: true });
    const bar = area.querySelector<HTMLElement>(".pclock i")!, H = hands(area, t("Hold an arrow: move. Tap: jump"), () => menu(), () => !paused && !ended, rig.mouse()); H.sense = rig.sense();
    const say = (x: string, cls = "") => { note.className = "pnote " + cls; note.textContent = x; void note.offsetWidth; note.classList.add("on"); }, tell = (x: string) => { if (said === x) return; said = x; count.textContent = x; count.classList.remove("on"); if (x) { void count.offsetWidth; count.classList.add("on"); } };
    const how = () => (H.touch ? t("Hold an arrow: move. Tap: jump") : H.mouse === "steer" ? t("Run to the cursor. Click: jump.") : t("WASD: run. Mouse: look. Space: jump.")); say(how(), "pn-how"); const look = () => area.classList.toggle("steer", H.mouse === "steer"); look();
    /* where the cursor points on the ground: a ring there, and the way to it */
    const spot = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: field[me].color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); spot.renderOrder = 3; spot.visible = false; world.scene.add(spot); let near = true;
    const goal = (): [number, number] | null => {
      const a = H.aim(), b = m.bodies[me]; spot.visible = false; if (!a || b.out >= 0) return null; const r = area.getBoundingClientRect(), v = new THREE.Vector3(((a[0] - r.left) / r.width) * 2 - 1, 1 - ((a[1] - r.top) / r.height) * 2, 0.5).unproject(cam).sub(cam.position).normalize(), [X, , Z] = drive.at[me] ?? [b.x, b.y, b.z], Y = Math.max(0, b.ground ? b.y : Math.min(b.y, 0.9));
      let x: number, z: number; const k = v.y < -0.02 ? (Y - cam.position.y) / v.y : Infinity; if (k < 30) { x = cam.position.x + v.x * k - X; z = cam.position.z + v.z * k - Z; spot.visible = true; spot.position.set(x + X, Y + 0.05, z + Z); } else { x = v.x * 30; z = v.z * 30; }
      // close to the cursor the traveler stands still; to start again it takes a little more, so a resting finger does not make it tremble
      const d = Math.hypot(x, z); near = near ? d < 0.8 : d < 0.5; if (near) return [0, 0]; const s = Math.min(1, Math.max(0.16, (d - 0.42) * 1.05)) / d; return [x * s, z * s];
    };
    stage.quality(rig.quality());
    /* ---- the menu stops the match only when nobody else is playing ---- */
    const menu = () => {
      if (paused || ended) return; paused = true; H.free(); let box: HTMLElement; const back = () => { box.remove(); paused = false; last = performance.now(); area.focus({ preventScroll: true }); }, pick = <T,>(name: string, L: [T, string][], now: () => T, set: (v: T) => void) => { const row = h("div", { class: "psegs", role: "group", "aria-label": name }); const fill = () => row.replaceChildren(...L.map(([v, n]) => btn("pseg", () => { set(v); fill(); (row.children[L.findIndex((x) => x[0] === v)] as HTMLElement).focus(); }, [n], { "aria-pressed": String(now() === v) }))); fill(); return h("div", { class: "pset" }, h("b", {}, name), row); };
      box = modal(root, t("Menu"), "pbox", h("h2", {}, t(drive.waits ? "Paused" : "Menu")), H.touch ? "" : pick(t("Mouse and trackpad"), [["steer", t("Run to the cursor")], ["look", t("Turn the view")]] as ["steer" | "look", string][], () => rig.mouse(), (v) => { rig.setMouse(v); H.mouse = v; look(); }), pick(t("Look speed"), [[0.6, t("Slow")], [1, t("Normal")], [1.6, t("Fast")]], () => rig.sense(), (v) => { rig.setSense(v); H.sense = v; }), pick(t("Picture"), [["auto", t("Auto")], ["high", t("High")], ["low", t("Light")]] as ["auto" | "high" | "low", string][], () => rig.quality(), (v) => { rig.setQuality(v); stage.quality(v); }), howto("platform_survival"), h("div", { class: "row" }, btn("second", () => { back(); drive.quit(); if (drive.rush) drive.rush(); else finish(); }, [t("Give up")]), btn("main", back, [t("Keep playing")], { "data-close": "" })));
    };
    eye.append(h("b", {}));
    /* ---- what the hands do, and what happens ---- */
    let aimed: [number, number] | null = null; const input = (): Input => { if (ended || paused) { spot.visible = false; return IDLE; } const g = aimed; if (g) { const jump = lateJump; lateJump = false; return { x: g[0], z: g[1], jump }; } const [x, y] = H.move(), s = Math.sin(yaw), c = Math.cos(yaw), jump = lateJump; lateJump = false; return { x: s * y - c * x, z: c * y + s * x, jump }; };
    const happen = (L: Happening[]) => {
      for (const e of L) {
        if (e.t === "out") { outs.push(e.p); mark(); } const b = "p" in e ? m.bodies[e.p] : null, near = b ? Math.max(0, 1 - Math.hypot(b.x - fx, b.z - fz) / 16) : 1;
        if (e.t === "jump") { heroes[e.p].hop(); if (e.p === me) sfx.leap(); world.puff(b!.x, b!.y + 0.05, b!.z, 5, "#ffffff", 1.3, 0.09); } else if (e.t === "land") { heroes[e.p].land(1); if (near > 0.4) sfx.hop(e.p === me ? m.tick % 6 : 0); world.puff(b!.x, b!.y + 0.05, b!.z, 7, "#fff6df", 1.7, 0.12); }
        else if (e.t === "bump") { if (e.hard > 3.2) { heroes[e.p].hit(); heroes[e.q].hit(); const q = m.bodies[e.q]; world.puff((b!.x + q.x) / 2, b!.y + 0.7, (b!.z + q.z) / 2, 8, "#FFE45C", 3, 0.11); if (e.p === me || e.q === me) { sfx.bonk(); shake = Math.max(shake, 0.16); navigator.vibrate?.(25); } } }
        else if (e.t === "stomp") { heroes[e.p].hop(); heroes[e.q].land(1.5); heroes[e.q].hit(); world.puff(b!.x, b!.y, b!.z, 10, "#FF9CCF", 2.6, 0.12); if (e.p === me || e.q === me) { sfx.boing(); shake = Math.max(shake, 0.12); } }
        else if (e.t === "warn") { const q = m.tiles[e.i]; if (Math.hypot(q.x - m.bodies[me].x, q.z - m.bodies[me].z) < 1.5 && performance.now() - warnT > 160) { warnT = performance.now(); sfx.alarm(); } } else if (e.t === "drop") { const q = m.tiles[e.i], d = Math.hypot(q.x - fx, q.z - fz); world.puff(q.x, q.y - 0.2, q.z, 7, "#e6c9a0", 2.2, 0.17); if (d < 9) { sfx.crack(); if (d < 4) shake = Math.max(shake, 0.07); } }
        else if (e.t === "out") { sfx.fall(); world.puff(b!.x, -7, b!.z, 26, "#ffffff", 5, 0.55); if (e.p === me) { shake = 0.3; navigator.vibrate?.([40, 30, 90]); say(t("You fell!"), "pn-bad"); } else if (!m.over) say(t("{n} fell!", { n: field[e.p].name })); }
        else if (e.t === "phase" && PHASE[e.phase]) { if (e.phase !== "free") sfx.horn(); say(t(PHASE[e.phase]), e.phase === "free" ? "" : "pn-hot"); }
      }
      if (m.over && !ended) { ended = performance.now(); paused = false; H.free(); mark(); const P = places(m), win = P.map((p, i) => (p === 1 ? i : -1)).filter((i) => i >= 0); win.forEach((i) => { if (m.bodies[i].out < 0) heroes[i].cheer = true; }); watch.who = m.bodies[me].out < 0 ? me : (win.find((i) => m.bodies[i].out < 0) ?? me); eye.hidden = true; area.classList.add("pdone"); tell(""); sting("result"); applause(P[me] === 1); say(P[me] === 1 ? t(win.length > 1 ? "You made it!" : "You win!") : t("{k} place", { k: nth(P[me]) }), P[me] === 1 ? "pn-win" : "pn-end"); if (P[me] === 1) sfx.win(); setTimeout(finish, 3600); }
    };
    const mark = () => { const L = lasted(m), P = places(m); face.forEach((f, i) => { const out = m.bodies[i].out >= 0; f.classList.toggle("pout", out); f.querySelector("em")!.textContent = out || m.over ? nth(P[i] + (m.over ? 0 : 0)) : ""; f.setAttribute("aria-label", `${field[i].name}: ${out ? `${nth(P[i])}, ${time(L[i] / HZ)}` : t("still up")}`); }); };
    /* ---- the picture ---- */
    const update = (_dt: number, w: number, hh: number) => {
      const now = performance.now(), real = Math.min(1, (now - last) / 1000); last = now; if (gone) return; const tall = hh > w, [tx, ty] = H.turn(); yaw += tx; tip = Math.max(0.12, Math.min(1.15, tip + ty)); if (H.jump()) lateJump = true; aimed = ended || paused ? null : goal(); if (ended || paused) spot.visible = false;
      // real time decides how many steps are due, never the number of pictures
      if (!paused || !drive.waits) happen(drive.run(real, input)); const time0 = drive.time(), tk = (ended ? m.tick : time0) / HZ, pos = drive.at, quiet = drive.silence(); area.classList.toggle("pweak", !ended && quiet > 1.2); /* counted in pictures shown, so that somebody who looked away from the game for a while still has time to come back */ deaf = quiet > 1.2 ? deaf + real : 0; if (!ended && deaf > 12) { lost = true; finish(); return; }
      world.tiles(m.tiles, time0); if (ended && fx === fx && Math.random() < real * 14) { const b = m.bodies[watch.who]; world.puff(b.x + (Math.random() - 0.5) * 3, b.y + 3.4, b.z + (Math.random() - 0.5) * 3, 3, ["#FF6B6B", "#FFD34E", "#4CC3F0", "#7ED957"][Math.floor(Math.random() * 4)], 1.4, 0.1); }
      // nobody is left to watch the computer travelers to the end
      if (drive.rush && !ended && m.bodies[me].out >= 0 && now - fell(now) > 3500) drive.rush();
      // whoever is out looks over the shoulder of somebody who is still up
      if (!ended && m.bodies[me].out >= 0 && (now - fell(now) > 1500) && (watch.who === me || m.bodies[watch.who].out >= 0)) { const q = m.bodies.findIndex((b) => b.out < 0); if (q >= 0) { watch.who = q; eye.hidden = false; eye.querySelector("b")!.textContent = t("Watching {n}", { n: field[q].name }); } }
      const on = m.bodies[watch.who], [X, Y, Z] = pos[watch.who], ease = fresh ? 1 : 1 - Math.exp(-(watch.who === me ? 13 : 5) * real); fx += (X - fx) * ease; fz += (Z - fz) * ease; fy += (Math.max(-3, on.out >= 0 ? fy : Y) - fy) * (fresh ? 1 : 1 - Math.exp(-7 * real)); fresh = false;
      if (watch.who !== me && !ended) { let d = on.yaw - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-0.9 * real)); } else if (ended) yaw += real * 0.5; else if (aimed && tk > TIME.go) { /* the view comes round slowly, so that somebody who steers to the side sees where they go */ const mx = Math.sin(yaw) * aimed[1] - Math.cos(yaw) * aimed[0], my = Math.sin(yaw) * aimed[0] + Math.cos(yaw) * aimed[1], far = Math.max(0, Math.abs(mx) - 0.22); yaw -= Math.sign(mx) * far * (my < -0.3 ? 0.9 : 1.35) * H.sense * real; }
      // with the arrows the view stays as it is: left is always left
      // at the start the camera flies round the island and comes down behind the traveler
      const intro = Math.max(0, 1 - tk / (TIME.go - 3)), q = intro * intro * (3 - 2 * intro), wide = tall ? 8.9 : 7.9, dist = (ended ? wide * 0.62 : wide) + q * 19, pitch = (ended ? 0.28 : tip + (tall ? 0.16 : 0)) * (1 - q) + 0.62 * q, a = yaw + q * 2.6; shake = Math.max(0, shake - real * 0.9); const jx = (Math.random() - 0.5) * shake, jy = (Math.random() - 0.5) * shake, tx2 = fx * (1 - q), tz2 = fz * (1 - q), lift = fy * (1 - q) + 0.95 + (tall && !ended ? -0.2 : 0);
      cam.fov = tall ? 62 : 50; cam.aspect = w / hh; cam.position.set(tx2 - Math.sin(a) * Math.cos(pitch) * dist + jx, lift + Math.sin(pitch) * dist + jy, tz2 - Math.cos(a) * Math.cos(pitch) * dist); cam.lookAt(tx2, lift, tz2); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      world.sun.target.position.set(tx2, 0, tz2); world.sun.position.set(tx2 - 7, 24, tz2 + 9); world.update(paused && drive.waits ? 0 : real, a, w / hh);
      heroes.forEach((o, i) => { const [x, y, z] = pos[i], f = tileAt(m.tiles, x, z, 0.1); o.update(m.bodies[i], x, y, z, f < 0 ? null : m.tiles[f].y, paused && drive.waits ? 0 : real, cam.position.distanceTo(new THREE.Vector3(x, y, z))); });
      const left = TIME.end - Math.max(0, tk); if (!ended) { const s = time(Math.ceil(left)); if (big.textContent !== s) { big.textContent = s; area.classList.toggle("phurry", left < 25); if (left <= 10 && left > 0) sfx.tick(); } bar.style.transform = `scaleX(${Math.max(0, left / TIME.end)})`; }
      const c = TIME.go - tk; if (c > 0 && c <= 3) { const n = String(Math.ceil(c)); if (said !== n) { tell(n); sfx.count(); } } else if (c <= 0 && c > -0.7) { if (said !== "GO!") { tell("GO!"); sfx.go(); } } else if (said) tell("");
    };
    let fellAt = 0; const fell = (n: number) => (fellAt ||= n);
    const sleep = () => { if (document.hidden && drive.waits) menu(); }; document.addEventListener("visibilitychange", sleep);
    const finish = () => { if (gone) return; gone = true; document.removeEventListener("visibilitychange", sleep); if (stage.stand?.scene === world.scene) stage.stand = null; H.close(); area.remove(); root.querySelector(".pbox")?.closest(".modal")?.remove(); world.close(); drive.close(); heroes.forEach((x) => x.close()); stage.quality("auto"); if (was) setMusic(was); done(lost ? [] : result(drive)); };
    stage.stand = { scene: world.scene, camera: cam, update }; mark(); (window as unknown as { PS?: unknown }).PS = new URLSearchParams(location.search).has("debug") ? { m, drive, H, one: () => happen((drive as unknown as { one?: () => Happening[] }).one?.() ?? []), get yaw() { return yaw; } } : undefined;
  });
}
