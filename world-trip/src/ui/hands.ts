import { h, icon } from "./dom.ts";

/* Hands for games in which somebody runs, looks around and jumps, with whatever they have: an arrow cross, mouse or trackpad, keyboard. All end up as the same things.
   A game of another kind (cards, aiming, drawing) should not use this; it takes the hands that fit it. What the player is told before the start is in howto.ts.
   Mouse, steer: the cursor says where to, a press jumps at once. Nothing has to be held down, so it is as easy on a trackpad. Two fingers, the right button or Q and E turn the view.
   Mouse, look: the cursor is caught and turns the view, the keys run. */
export interface Hands { /** stick: right and forward, -1 to 1 */ move: () => [number, number]; /** how far the view was turned since the last call, in radians */ turn: () => [number, number]; /** was jump pressed since the last call? */ jump: () => boolean; /** the cursor, while it says where to go, in pixels of the window */ aim: () => [number, number] | null; mouse: "steer" | "look"; touch: boolean; close: () => void; /** give the mouse back (for a menu) */ free: () => void; sense: number }
const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
/** The cross does both: hold an arrow to run, tap it to jump that way, tap the middle to jump on the spot. Who is running lifts the thumb for a moment and presses again: the jump comes at once. A second finger on it jumps, too.
    ms: shorter is a tap; a press so soon after the last one is a jump; the way goes on for so long after a tap, to get across a gap */
const TAP = 190, AGAIN = 260, CARRY = 420;
/** The cross stays at the same place, so the thumb finds it without looking. Around it a finger still counts as on it */
const ARROWS: [dir: string, turn: number][] = [["up", 0], ["left", -90], ["right", 90], ["down", 180]], NEAR = 26;
export function hands(area: HTMLElement, label: string, menu: () => void, on: () => boolean, mouse: "steer" | "look" = "steer"): Hands {
  const touch = matchMedia("(pointer:coarse)").matches, stop = new AbortController(), o = { signal: stop.signal }, held = new Set<string>(), pad = h("div", { class: "dpad", role: "img", "aria-label": label }, ...ARROWS.map(([d, a]) => h("i", { "data-dir": d, style: `grid-area:${d}` }, icon.arrow(a)))); let sx = 0, sy = 0, dx = 0, dy = 0, hop = false, lead = -1, eye = -1, px = 0, py = 0, locked = false, mine = false, cx = 0, cy = 0, led = false, way = 0, pressed = 0, lifted = -1e9, jumped = false, rest = 0; const spin = new Set<string>();
  area.append(pad); area.classList.toggle("touch", touch);
  let turned = performance.now(); const api: Hands = { move: () => { let x = sx, y = sy; for (const k of held) { x += KEYS[k][0]; y += KEYS[k][1]; } const n = Math.hypot(x, y); return n > 1 ? [x / n, y / n] : [x, y]; }, turn: () => { if (spin.size) { const n = performance.now(), d = Math.min(0.1, (n - turned) / 1000) * 2.6 * api.sense; dx += (spin.has("KeyQ") ? d : 0) - (spin.has("KeyE") ? d : 0); } turned = performance.now(); const r: [number, number] = [dx, dy]; dx = dy = 0; return r; }, mouse, aim: () => (led && !held.size && !api.touch && api.mouse === "steer" ? [cx, cy] : null), jump: () => { const j = hop; hop = false; return j; }, touch, sense: 1, free: () => { mine = true; clearTimeout(rest); held.clear(); spin.clear(); led = false; sx = sy = 0; if (document.pointerLockElement) document.exitPointerLock(); }, close: () => { api.free(); stop.abort(); } };
  const see = (x: number, y: number, k: number) => { dx -= x * k * api.sense; dy += y * k * api.sense; }, home = () => glow();
  // the browser must not scroll, zoom, select or open a menu while somebody plays
  for (const e of ["touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "contextmenu", "selectstart", "dblclick"]) area.addEventListener(e, (x) => { if (!(x.target as Element).closest("[data-tap]")) x.preventDefault(); }, { passive: false, ...o });
  const onCross = (e: PointerEvent) => { const q = pad.getBoundingClientRect(); return q.width > 0 && e.clientX > q.left - NEAR && e.clientX < q.right + NEAR && e.clientY > q.top - NEAR && e.clientY < q.bottom + NEAR; };
  area.addEventListener("pointerdown", (e) => {
    if ((e.target as Element).closest("[data-tap]") || !on()) return; touchOn(e.pointerType !== "mouse"); const cross = onCross(e);
    if (cross && lead >= 0 && !locked) { hop = true; jumped = true; flash(); return; }
    if (cross && !locked && e.button === 0) { const now = performance.now(), again = now - lifted < AGAIN; lead = e.pointerId; led = false; pressed = now; jumped = false; clearTimeout(rest); if (!again) sx = sy = 0; try { area.setPointerCapture(e.pointerId); } catch { /* gone already */ } const mid = drag(e); if (again || mid) { hop = true; jumped = true; flash(); } return; }
    if (e.pointerType === "mouse" && api.mouse === "steer") { if (e.button === 0) { cx = e.clientX; cy = e.clientY; if (!held.size) led = true; hop = true; } else { eye = e.pointerId; px = e.clientX; py = e.clientY; try { area.setPointerCapture(e.pointerId); } catch { /* fine without */ } } return; }
    if (e.pointerType === "mouse") { if (locked) { if (e.button === 0) hop = true; return; } if (e.button === 0) { mine = false; try { const r = area.requestPointerLock() as unknown as Promise<void> | undefined; r?.catch?.(() => {}); } catch { /* dragging works too */ } } if (!locked) { eye = e.pointerId; px = e.clientX; py = e.clientY; } return; }
    try { area.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
    if (eye < 0) { eye = e.pointerId; px = e.clientX; py = e.clientY; }
  }, o);
  /** The cross has four directions. The thumb may slide from one to the next without leaving the glass; in the very middle nothing changes */
  const drag = (e: PointerEvent): boolean => { const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < r.width * 0.13) return true; if (Math.abs(x) > Math.abs(y)) { sx = Math.sign(x); sy = 0; } else { sx = 0; sy = -Math.sign(y); } glow(); return false; };
  const flash = () => { pad.classList.remove("hop"); void pad.offsetWidth; pad.classList.add("hop"); };
  /** the thumb leaves the cross */
  const lift = () => { const now = performance.now(), tap = now - pressed < TAP && !jumped, stop = () => { sx = sy = 0; glow(); }; lead = -1; lifted = now; if (tap) { hop = true; flash(); } clearTimeout(rest); if (tap || (jumped && now - pressed < TAP)) rest = window.setTimeout(stop, CARRY); else stop(); };
  const glow = () => { const [x, y] = api.move(), on2 = { up: y > 0.3, down: y < -0.3, left: x < -0.3, right: x > 0.3 }; for (const k of pad.children) k.classList.toggle("on", on2[(k as HTMLElement).dataset.dir as keyof typeof on2]); };
  area.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && api.touch && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) touchOn(false);
    if (e.pointerId === lead) { drag(e); return; }
    if (e.pointerType === "mouse" && api.mouse === "steer") { if (eye === e.pointerId) { see(e.clientX - px, e.clientY - py, 0.005); px = e.clientX; py = e.clientY; return; } if (onCross(e)) { led = false; way = 0; cx = e.clientX; cy = e.clientY; return; } /* after the keys, a real movement is needed, not a touch of the table */ way = led ? 0 : way + Math.hypot(e.clientX - cx, e.clientY - cy); cx = e.clientX; cy = e.clientY; if (!led && way > 14 && !held.size) { led = true; way = 0; } return; }
    if (locked) { see(e.movementX, e.movementY, 0.0024); return; } if (e.pointerId === eye) { see(e.clientX - px, e.clientY - py, e.pointerType === "touch" ? 0.0072 : 0.005); px = e.clientX; py = e.clientY; } }, o);
  const up = (e: PointerEvent) => { if (e.pointerId === lead) lift(); if (e.pointerId === eye && !(e.pointerType === "mouse" && e.buttons & 2)) eye = -1; }; for (const k of ["pointerup", "pointercancel"] as const) area.addEventListener(k, up, o);
  document.addEventListener("pointerlockchange", () => { const was = locked; locked = document.pointerLockElement === area; if (was && !locked && !mine) menu(); }, o); // Escape gives the mouse back: that means the menu
  addEventListener("keydown", (e) => { if (e.code === "Escape") { if (!locked) { e.preventDefault(); menu(); } return; } if (!on()) return; if (e.code in KEYS) { held.add(e.code); glow(); led = false; way = 0; e.preventDefault(); touchOn(false); } else if (e.code === "KeyQ" || e.code === "KeyE") { spin.add(e.code); e.preventDefault(); } else if (e.code === "Space") { if (!e.repeat) hop = true; e.preventDefault(); touchOn(false); } }, o); addEventListener("keyup", (e) => { held.delete(e.code); spin.delete(e.code); glow(); }, o); // two fingers on a trackpad, or the wheel: the view. Without this the browser would go back a page
  area.addEventListener("wheel", (e) => { if ((e.target as Element).closest("[data-tap]")) return; e.preventDefault(); if (e.ctrlKey || !on()) return; const k = e.deltaMode === 1 ? 16 : 1, c = (v: number) => Math.max(-60, Math.min(60, v * k)); see(c(e.deltaX), Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 0 : c(e.deltaY) * 0.35, 0.0042); }, { passive: false, ...o });
  addEventListener("blur", () => { held.clear(); spin.clear(); led = false; sx = sy = 0; clearTimeout(rest); lead = eye = -1; home(); }, o);
  // a tablet with a keyboard may change its mind
  const touchOn = (t: boolean) => { if (api.touch === t) return; api.touch = t; area.classList.toggle("touch", t); };
  return api;
}
