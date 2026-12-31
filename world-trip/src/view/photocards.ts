import * as THREE from "three";
import type { Vehicle } from "../core/types.ts";
import { loadPhoto } from "../photos.ts";
import { VEHICLE } from "../core/vehicles.ts";
import { FONT } from "./look.ts";
import { CARDS, css, still } from "./studio.ts";
import { vehicle } from "./vehicles.ts";

/* The faces of the walking and vehicle cards: a photograph from edge to edge, one number, the price. They are painted once into the same style variables as before (--c-back, --c-1, --c-train …),
   so the hand, the shop, the help pages and the card that turns over all show them. If a photograph is missing, the modelled card of CARDS is made instead. */
const W = 345, H = 483, /* the same order as CARDS */ KEYS = ["back", "1", "2", "3", "train", "taxi", "heli", "plane", "balloon", "coach"], BIG: Record<string, string> = { back: "1·2·3", train: "4–6", taxi: "1–3", heli: "8", plane: "FLY", balloon: "3–8", coach: "HOT" };
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function toy() { const car = vehicle("heli"), a = new THREE.Group(), b = new THREE.Group(); car.rotation.y = -0.8; a.rotation.x = 0.12; a.add(car); a.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(a), s = box.getSize(new THREE.Vector3()); a.position.sub(box.getCenter(new THREE.Vector3())); b.add(a); b.scale.setScalar(1.7 / Math.max(s.x, s.y)); return still([b], { w: 330, y: 0, size: 2, tip: 0.1, lens: 20, keep: true }); }
function face(k: string, im: HTMLImageElement) {
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, ride = k in VEHICLE, x = 8, y = 6, w = W - 24, h = H - 24;
  // the sheets underneath: the thickness of the card and a corner that looks out
  g.save(); g.translate(W / 2, H / 2); g.rotate(0.012); g.translate(-W / 2, -H / 2); for (const [d, f] of [[12, "#8d6a3a"], [8, "#c9ad78"], [4, "#efe0bb"]] as [number, string][]) { g.fillStyle = f; rr(g, x + d * 0.8, y + d, w, h, 30); g.fill(); } g.restore();
  const rim = g.createLinearGradient(0, 0, W, H); for (const [p, q] of (ride ? [[0, "#fff1b8"], [0.45, "#d79a2b"], [0.6, "#fff3c4"], [1, "#b9791c"]] : [[0, "#fffdf4"], [1, "#f0e3c4"]]) as [number, string][]) rim.addColorStop(p, q); g.fillStyle = rim; rr(g, x, y, w, h, 30); g.fill();
  const b = ride ? 9 : 8; g.save(); rr(g, x + b, y + b, w - b * 2, h - b * 2, 23); g.clip(); const s = Math.max((w - b * 2) / im.width, (h - b * 2) / im.height); g.drawImage(im, x + w / 2 - (im.width * s) / 2, y + h / 2 - (im.height * s) / 2, im.width * s, im.height * s); if (k === "heli") g.drawImage(toy(), 2, 60);
  const q = g.createLinearGradient(0, H * 0.52, 0, H); q.addColorStop(0, "rgba(6,26,40,0)"); q.addColorStop(1, "rgba(6,26,40,.82)"); g.fillStyle = q; g.fillRect(0, 0, W, H); const l = g.createLinearGradient(0, 0, W * 0.8, H * 0.6); l.addColorStop(0, "rgba(255,255,255,.34)"); l.addColorStop(0.32, "rgba(255,255,255,.05)"); l.addColorStop(0.33, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, W, H); g.restore();
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.shadowColor = "rgba(0,14,24,.6)"; g.shadowBlur = 10; g.shadowOffsetY = 4; const word = BIG[k] ?? k; g.font = `400 ${k in BIG ? (k === "back" ? 74 : 96) : 190}px ${FONT}`; g.fillText(word, 34, H - 52); g.shadowColor = "transparent";
  if (ride) { const X = W - 74, Y = 62, m = g.createRadialGradient(X - 12, Y - 14, 4, X, Y, 42); m.addColorStop(0, "#fff0b0"); m.addColorStop(0.55, "#efb63d"); m.addColorStop(1, "#b9791c"); g.shadowColor = "rgba(0,14,24,.5)"; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fillStyle = m; g.beginPath(); g.arc(X, Y, 40, 0, 7); g.fill(); g.shadowColor = "transparent"; g.strokeStyle = "rgba(255,246,206,.8)"; g.lineWidth = 3; g.beginPath(); g.arc(X, Y, 32, 0, 7); g.stroke(); g.fillStyle = "#4a2f0a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 40px ${FONT}`; g.fillText(String(VEHICLE[k as Vehicle].price), X, Y + 3); }
  return c.toDataURL("image/webp", 0.86);
}
export const PHOTO_CARDS: (() => void)[] = KEYS.map((k, i) => () => { void loadPhoto("c-" + k).then((im) => { if (im) css("--c-" + k, face(k, im)); else CARDS[i](); }); });
export const CARD_PHOTOS = KEYS.map((k) => "c-" + k);
