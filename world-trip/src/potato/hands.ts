import { h } from "../ui/dom.ts";

/* Hands for a chase: a stick under the left thumb and the view under the right one, or WASD and the mouse. Nothing else to press. */
export interface Hands { /** right and forward, -1 to 1 */ move: () => [number, number]; /** how far the view was turned since the last call, in radians */ turn: (dt: number) => [number, number]; touch: boolean; /** the mouse belongs to the game */ caught: () => boolean; sense: number; /** give the mouse back (for a menu) */ free: () => void; /** and take it again, right after a click or a key */ catch: () => void; close: () => void }
const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
/** px: how far the thumb moves for full speed; less than the second number is standing still */
const FULL = 46, DEAD = 7;
export function hands(area: HTMLElement, label: string, menu: () => void, on: () => boolean): Hands {
  const touch = matchMedia("(pointer:coarse)").matches, stop = new AbortController(), o = { signal: stop.signal }, held = new Set<string>(), knob = h("i", {}), base = h("div", { class: "hstick", role: "img", "aria-label": label }, knob); area.append(base); area.classList.toggle("touch", touch);
  let sx = 0, sy = 0, dx = 0, dy = 0, lead = -1, eye = -1, ox = 0, oy = 0, px = 0, py = 0, locked = false, mine = false, edge = 0;
  const api: Hands = {
    move: () => { let x = sx, y = sy; for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1]; } const n = Math.hypot(x, y); return n > 1 ? [x / n, y / n] : [x, y]; },
    turn: (dt) => { if (!locked && !api.touch && edge && on()) dx -= edge * 2.3 * dt * api.sense; const r: [number, number] = [dx, dy]; dx = dy = 0; return r; },
    touch, caught: () => locked, sense: 1, free: () => { mine = true; held.clear(); lift(); eye = -1; edge = 0; if (document.pointerLockElement) document.exitPointerLock(); },
    catch: () => { if (api.touch) return; mine = false; try { (area.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* the view turns without it, too */ } }, close: () => { api.free(); stop.abort(); },
  };
  const see = (x: number, y: number, k: number) => { dx -= x * k * api.sense; dy += y * k * api.sense; }, lift = () => { lead = -1; sx = sy = 0; base.classList.remove("on"); base.style.cssText = ""; knob.style.transform = ""; }, hold = (e: PointerEvent) => { try { area.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ } };
  // the browser must not scroll, zoom, select or open a menu while somebody plays
  for (const e of ["touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "contextmenu", "selectstart", "dblclick"]) area.addEventListener(e, (x) => { if (!(x.target as Element).closest("[data-tap]")) x.preventDefault(); }, { passive: false, ...o });
  area.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("[data-tap]") || !on()) return; const mouse = e.pointerType === "mouse"; touchOn(!mouse); if (mouse) { if (!locked) { api.catch(); eye = e.pointerId; px = e.clientX; py = e.clientY; } return; } hold(e);
    // the stick comes to the thumb, wherever it lands on the left half
    if (e.clientX < innerWidth / 2 && lead < 0) { lead = e.pointerId; ox = Math.max(70, e.clientX); oy = Math.min(innerHeight - 70, e.clientY); base.classList.add("on"); base.style.cssText = `left:${ox}px;top:${oy}px;right:auto;bottom:auto`; drag(e); } else if (eye < 0) { eye = e.pointerId; px = e.clientX; py = e.clientY; }
  }, o);
  const drag = (e: PointerEvent) => { const x = e.clientX - ox, y = e.clientY - oy, d = Math.hypot(x, y), k = Math.min(1, d / FULL); if (d > FULL * 1.6) { /* a thumb that wanders off takes the stick with it */ const f = (d - FULL * 1.6) / d; ox += x * f; oy += y * f; base.style.left = ox + "px"; base.style.top = oy + "px"; } if (d < DEAD) sx = sy = 0; else { sx = (x / d) * k; sy = (-y / d) * k; } knob.style.transform = `translate(${(x / (d || 1)) * k * FULL}px,${(y / (d || 1)) * k * FULL}px)`; };
  area.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") { if (api.touch && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) touchOn(false); if (!on()) return; if (locked) see(e.movementX, e.movementY, 0.0024); else { // not caught (yet): it turns the view all the same, and goes on turning at the edge of the window
      see(e.movementX, e.movementY, 0.0024); const k = e.clientX / innerWidth; edge = (e.target as Element).closest("[data-tap]") ? 0 : k < 0.06 ? -1 : k > 0.94 ? 1 : 0; } return; }
    if (e.pointerId === lead) drag(e); else if (e.pointerId === eye) { see(e.clientX - px, e.clientY - py, 0.0072); px = e.clientX; py = e.clientY; }
  }, o);
  const up = (e: PointerEvent) => { if (e.pointerId === lead) lift(); if (e.pointerId === eye) eye = -1; }; for (const k of ["pointerup", "pointercancel"] as const) area.addEventListener(k, up, o); area.addEventListener("pointerleave", () => (edge = 0), o);
  document.addEventListener("pointerlockchange", () => { const was = locked; locked = document.pointerLockElement === area; if (locked) edge = 0; if (was && !locked && !mine) menu(); }, o); // Escape gives the mouse back: that means the menu
  addEventListener("keydown", (e) => { if (e.code === "Escape") { if (!locked) { e.preventDefault(); menu(); } return; } if (on() && e.code in KEYS) { held.add(e.code); e.preventDefault(); touchOn(false); } }, o); addEventListener("keyup", (e) => { held.delete(e.code); }, o);
  // two fingers on a trackpad turn the view, too. Without this the browser would go back a page
  area.addEventListener("wheel", (e) => { if ((e.target as Element).closest("[data-tap]")) return; e.preventDefault(); if (e.ctrlKey || !on()) return; const k = e.deltaMode === 1 ? 16 : 1, c = (v: number) => Math.max(-60, Math.min(60, v * k)); see(c(e.deltaX), Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : c(e.deltaY) * 0.35, 0.0042); }, { passive: false, ...o });
  addEventListener("blur", () => { held.clear(); lift(); eye = -1; edge = 0; }, o);
  const touchOn = (t: boolean) => { if (api.touch === t) return; api.touch = t; area.classList.toggle("touch", t); if (!t) lift(); }; return api;
}
