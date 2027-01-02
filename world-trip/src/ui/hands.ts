import { h } from "./dom.ts";

/* Moving, looking and jumping with whatever somebody has: two thumbs, or keyboard and mouse. Both end up as the same three things. */
export interface Hands { /** stick: right and forward, -1 to 1 */ move: () => [number, number]; /** how far the view was turned since the last call, in radians */ turn: () => [number, number]; /** was jump pressed since the last call? */ jump: () => boolean; touch: boolean; close: () => void; /** give the mouse back (for a menu) */ free: () => void; sense: number }
const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const REACH = 52;
export function hands(area: HTMLElement, jumpLabel: string, menu: () => void, on: () => boolean): Hands {
  const touch = matchMedia("(pointer:coarse)").matches, stop = new AbortController(), o = { signal: stop.signal }, held = new Set<string>(), knob = h("i"), pad = h("div", { class: "stick", "aria-hidden": "true" }, knob), key = h("button", { class: "jump", type: "button", "aria-label": jumpLabel }, h("b", {}, "JUMP")); let sx = 0, sy = 0, dx = 0, dy = 0, hop = false, lead = -1, eye = -1, ox = 0, oy = 0, px = 0, py = 0, locked = false, mine = false;
  area.append(pad, key); area.classList.toggle("touch", touch);
  const api: Hands = { move: () => { let x = sx, y = sy; for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1]; } const n = Math.hypot(x, y); return n > 1 ? [x / n, y / n] : [x, y]; }, turn: () => { const r: [number, number] = [dx, dy]; dx = dy = 0; return r; }, jump: () => { const j = hop; hop = false; return j; }, touch, sense: 1, free: () => { mine = true; held.clear(); sx = sy = 0; if (document.pointerLockElement) document.exitPointerLock(); }, close: () => { api.free(); stop.abort(); } };
  const see = (x: number, y: number, k: number) => { dx -= x * k * api.sense; dy += y * k * api.sense; }, home = () => { pad.classList.remove("on"); knob.style.transform = ""; pad.style.left = pad.style.top = ""; };
  // the browser must not scroll, zoom, select or open a menu while somebody plays
  for (const e of ["touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "contextmenu", "selectstart", "dblclick"]) area.addEventListener(e, (x) => { if (!(x.target as Element).closest("[data-tap]")) x.preventDefault(); }, { passive: false, ...o });
  area.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("[data-tap]") || !on()) return; const jump = !!(e.target as Element).closest(".jump"); touchOn(e.pointerType === "touch");
    if (e.pointerType === "mouse") { if (e.button === 0) { mine = false; try { const r = area.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => {}); } catch { /* dragging works too */ } } if (!locked) { eye = e.pointerId; px = e.clientX; py = e.clientY; } return; }
    try { area.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
    if (jump) { hop = true; key.classList.add("down"); if (eye < 0) { eye = e.pointerId; px = e.clientX; py = e.clientY; } return; }
    if (lead < 0 && e.clientX < innerWidth * 0.5) { lead = e.pointerId; const r = area.getBoundingClientRect(), m = 64; ox = Math.max(m, Math.min(innerWidth * 0.5 - 10, e.clientX)); oy = Math.max(m, Math.min(innerHeight - m, e.clientY)); pad.style.left = `${ox - r.left}px`; pad.style.top = `${oy - r.top}px`; pad.classList.add("on"); drag(e); } else if (eye < 0) { eye = e.pointerId; px = e.clientX; py = e.clientY; }
  }, o);
  const drag = (e: PointerEvent) => { let x = e.clientX - ox, y = e.clientY - oy; const d = Math.hypot(x, y), k = d > REACH ? REACH / d : 1; x *= k; y *= k; knob.style.transform = `translate(${x}px,${y}px)`; const n = Math.min(1, d / REACH), dead = 0.14; const u = Math.hypot(x, y) || 1, v = n < dead ? 0 : Math.min(1, (n - dead) / 0.62); sx = (x / u) * v; sy = (-y / u) * v; };
  area.addEventListener("pointermove", (e) => { if (locked) { see(e.movementX, e.movementY, 0.0024); return; } if (e.pointerId === lead) drag(e); else if (e.pointerId === eye) { see(e.clientX - px, e.clientY - py, e.pointerType === "touch" ? 0.0072 : 0.005); px = e.clientX; py = e.clientY; } }, o);
  const up = (e: PointerEvent) => { if (e.pointerId === lead) { lead = -1; sx = sy = 0; home(); } if (e.pointerId === eye) eye = -1; key.classList.remove("down"); }; for (const k of ["pointerup", "pointercancel"] as const) area.addEventListener(k, up, o);
  document.addEventListener("pointerlockchange", () => { const was = locked; locked = document.pointerLockElement === area; if (was && !locked && !mine) menu(); }, o); // Escape gives the mouse back: that means the menu
  addEventListener("keydown", (e) => { if (e.code === "Escape") { if (!locked) { e.preventDefault(); menu(); } return; } if (!on()) return; if (e.code in KEYS) { held.add(e.code); e.preventDefault(); touchOn(false); } else if (e.code === "Space") { if (!e.repeat) hop = true; e.preventDefault(); touchOn(false); } }, o); addEventListener("keyup", (e) => held.delete(e.code), o); addEventListener("blur", () => { held.clear(); sx = sy = 0; lead = eye = -1; home(); }, o);
  // a tablet with a keyboard may change its mind
  const touchOn = (t: boolean) => { if (api.touch === t) return; api.touch = t; area.classList.toggle("touch", t); };
  key.addEventListener("click", (e) => { if ((e as MouseEvent).detail === 0) hop = true; }, o); return api;
}
