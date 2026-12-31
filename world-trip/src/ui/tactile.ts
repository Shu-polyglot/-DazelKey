/* Cards that feel like things. A card hangs on damped springs: it follows the finger a little late, turns around the point where it was taken, leans into its speed, and swings home when it is let go.
   A quick flick calls `flick`, which must do exactly what a tap does. Nothing here knows the rules. Only transform, translate and opacity change, and the clock stops as soon as the card rests. */
export interface Tactile {
  /** what moves sideways: the element itself, or only the card on top of its pile */ body: HTMLElement;
  /** which way a flick has to go */ way?: "up" | "side" | "any";
  /** true: the card flies off, then `gone` runs. false: it swings home. */ flick?: (vx: number, vy: number) => boolean; gone?: () => void;
}
const START = 8, FAR = 38, FAST = 0.55, calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches, lim = (v: number, m: number) => Math.max(-m, Math.min(m, v));
/** One damped spring, small fixed steps so that slow phones swing the same way */
class Spring { x = 0; v = 0; to = 0; k: number; c: number; constructor(k: number, c: number) { this.k = k; this.c = c; } step(dt: number) { this.v += (-this.k * (this.x - this.to) - this.c * this.v) * dt; this.x += this.v * dt; } rest() { return Math.abs(this.x - this.to) < 0.05 && Math.abs(this.v) < 1; } }
export function tactile(el: HTMLElement, o: Tactile) {
  const fly = el.querySelector<HTMLElement>(".fly") ?? el, own = o.body !== fly, X = new Spring(230, 17), Y = new Spring(230, 17), R = new Spring(190, 14), A = new Spring(170, 15), B = new Spring(170, 15), all = [X, Y, R, A, B];
  let held = false, down = false, id = -1, x0 = 0, y0 = 0, gx = 0, gy = 0, size = 1, trail: [number, number, number][] = [], raf = 0, last = 0, free = 0, skip = false, vx = 0, vy = 0;
  const put = () => { const turn = `rotate(${R.x.toFixed(2)}deg) rotateX(${A.x.toFixed(2)}deg) rotateY(${B.x.toFixed(2)}deg)`; if (own) o.body.style.translate = `${X.x.toFixed(1)}px ${Y.x.toFixed(1)}px`; fly.style.transform = own ? turn : `translate3d(${X.x.toFixed(1)}px,${Y.x.toFixed(1)}px,0) ${turn}`; };
  const clear = () => { if (own) o.body.style.translate = ""; fly.style.transform = ""; o.body.style.opacity = ""; el.classList.remove("held", "swing"); };
  const tick = (t: number) => { raf = 0; let dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    if (free) { X.x += vx * dt * 1000; Y.x += vy * dt * 1000; R.x += R.v * dt; free -= dt; o.body.style.opacity = String(Math.max(0, Math.min(1, free / 0.13))); put(); if (free <= 0) { free = 0; o.gone?.(); if (el.isConnected) { all.forEach((s) => { s.x = s.v = s.to = 0; }); clear(); } return; } raf = requestAnimationFrame(tick); return; }
    if (held && t - (trail.at(-1)?.[2] ?? 0) > 70) A.to = B.to = 0;
    for (; dt > 0; dt -= 1 / 120) for (const s of all) s.step(Math.min(dt, 1 / 120)); put(); if (!held && all.every((s) => s.rest())) { all.forEach((s) => { s.x = s.v = 0; }); clear(); return; } raf = requestAnimationFrame(tick); };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const stiff = (on: boolean) => { for (const s of [X, Y]) { s.k = on ? 1100 : 230; s.c = on ? 58 : 17; } };
  const home = () => { held = down = false; el.classList.remove("held"); el.classList.add("swing"); all.forEach((s) => (s.to = 0)); stiff(false); if (calm()) { all.forEach((s) => { s.x = s.v = 0; }); clear(); } else wake(); };
  el.addEventListener("pointerdown", (e) => { if (e.button || !e.isPrimary || free || (el as HTMLButtonElement).disabled) return; const r = el.getBoundingClientRect(); down = true; held = false; skip = false; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; gx = x0 - (r.left + r.width / 2); gy = y0 - (r.top + r.height / 2); size = Math.max(40, (r.width * r.width + r.height * r.height) / 4); trail = [[x0, y0, e.timeStamp]]; });
  el.addEventListener("pointermove", (e) => { if (!down || e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!held) { if (Math.hypot(dx, dy) < START) return; held = true; try { el.setPointerCapture(id); } catch { /* the finger is already gone */ } el.classList.add("held"); stiff(true); }
    trail.push([e.clientX, e.clientY, performance.now()]); if (trail.length > 7) trail.shift(); const [ax, ay, at] = trail[0], [bx, by, bt] = trail.at(-1)!, d = Math.max(8, bt - at); vx = (bx - ax) / d; vy = (by - ay) / d;
    X.to = dx; Y.to = dy; if (!calm()) { R.to = lim(((gx * dy - gy * dx) / size) * 24 + vx * 4, 38); A.to = lim(-vy * 15, 26); B.to = lim(vx * 15, 26); } if (calm()) { X.x = dx; Y.x = dy; put(); } else wake(); });
  const up = (e: PointerEvent) => { if (e.pointerId !== id || !down) return; if (!held) { down = false; return; } skip = true; setTimeout(() => (skip = false), 60); const dx = e.clientX - x0, dy = e.clientY - y0, s = Math.hypot(vx, vy), w = o.way ?? "any", idle = performance.now() - (trail.at(-1)?.[2] ?? 0) > 90;
    const quick = !idle && s > FAST && Math.hypot(dx, dy) > FAR && dx * vx + dy * vy > 0 && (w === "any" || (w === "up" ? vy < 0 && -vy > Math.abs(vx) * 0.7 : Math.abs(vx) > Math.abs(vy)));
    if (!quick || !o.flick?.(vx, vy)) return home(); held = down = false; el.classList.remove("held"); if (calm()) { clear(); o.gone?.(); return; } const k = Math.max(1, 1.1 / s); vx *= k; vy *= k; R.v = lim(R.v + R.to * 9, 520); free = 0.24; wake(); };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", () => { if (down) held ? home() : (down = false); }); el.addEventListener("dragstart", (e) => e.preventDefault());
  // the click that a browser sends after a drag is not a tap
  el.addEventListener("click", (e) => { if (skip) { e.stopImmediatePropagation(); e.preventDefault(); skip = false; } }, true); return el;
}
