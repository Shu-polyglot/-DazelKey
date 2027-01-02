import { t } from "../i18n.ts";
import { rig } from "../store.ts";
import { h } from "./dom.ts";

/* How to play, shown before every start: a few pictures with a few words, for the devices that are really there.
   Every mini-game has its own lines here, because every kind of game has the hands that fit it. */
type Pic = "mouse" | "click" | "two" | "keys" | "space" | "cross" | "tap" | "swipe" | "stick" | "esc";
type Line = [pic: Pic, text: string];
interface How { mouse: Line[]; /** another way with mouse and keys, if the player has chosen it */ look?: Line[]; touch: Line[] }
const HOW: Record<string, How> = {
  platform_survival: {
    mouse: [["mouse", "Run to the cursor"], ["click", "Click: jump"], ["two", "Two fingers or right drag: view"], ["keys", "Keys or arrows work too"]],
    look: [["keys", "WASD: run"], ["space", "Space or click: jump"], ["mouse", "Mouse: view"]],
    touch: [["cross", "Hold an arrow: move"], ["tap", "Tap it: jump"], ["swipe", "Swipe: view"]],
  },
  hot_potato: {
    mouse: [["keys", "WASD: run"], ["mouse", "Mouse: view"], ["esc", "ESC: menu"]],
    touch: [["stick", "Left thumb: run"], ["swipe", "Right thumb: view"]],
  },
};
const key = (x: number, y: number, c: string, w = 13) => `<rect x="${x}" y="${y}" width="${w}" height="13" rx="3.5" fill="#fff" stroke="currentColor" stroke-width="2"/><text x="${x + w / 2}" y="${y + 9.8}" font-size="8.5" font-weight="800" text-anchor="middle" fill="currentColor">${c}</text>`;
const body = '<path d="M16 13a9 9 0 0 1 18 0v14a9 9 0 0 1-18 0z" fill="#fff" stroke="currentColor" stroke-width="2.4"/>', arrow = (d: string) => `<path d="${d}" fill="none" stroke="#ef6a2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
const ART: Record<Pic, string> = {
  mouse: body + '<path d="M25 9v6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' + arrow("M9 15l-5 5 5 5M41 15l5 5-5 5"),
  click: body + '<path d="M16 17v-4a9 9 0 0 1 9-9v13z" fill="#ef6a2e"/>' + arrow("M10 8L6 4M8 14H3M14 3l-1-2"),
  two: '<rect x="6" y="6" width="38" height="28" rx="5" fill="#fff" stroke="currentColor" stroke-width="2.4"/><circle cx="21" cy="20" r="3.6" fill="currentColor"/><circle cx="30" cy="20" r="3.6" fill="currentColor"/>' + arrow("M15 15l-5 5 5 5M36 15l5 5-5 5"),
  keys: key(18.5, 5, "W") + key(4, 20, "A") + key(18.5, 20, "S") + key(33, 20, "D"), space: key(5, 13, "SPACE", 40), esc: key(11, 13, "ESC", 28),
  stick: '<circle cx="25" cy="21" r="16" fill="#fff" stroke="currentColor" stroke-width="2.4"/><circle cx="30" cy="16" r="7" fill="#ef6a2e"/>' + arrow("M25 21l1-1"),
  cross: '<path d="M19 3h12v11h11v12H31v11H19V26H8V14h11z" fill="#fff" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M25 6l4 5h-8zM25 34l4-5h-8zM11 20l5-4v8zM39 20l-5-4v8z" fill="#ef6a2e"/>',
  tap: '<path d="M20 12h10v9h9v10h-9v9H20v-9h-9V21h9z" transform="translate(0 -1)" fill="#fff" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="25" cy="25" r="4" fill="#ef6a2e"/>' + arrow("M25 9V1M20 5l5-5 5 5"),
  swipe: '<circle cx="25" cy="24" r="8" fill="#fff" stroke="currentColor" stroke-width="2.6"/>' + arrow("M9 24H4M8 19l-5 5 5 5M41 24h5M42 19l5 5-5 5M25 10V5"),
};
const draw = (p: Pic) => { const i = h("i", { "aria-hidden": "true" }); i.innerHTML = `<svg viewBox="0 0 50 40">${ART[p]}</svg>`; return i; };
const row = (L: Line[]) => h("ul", { class: "howto" }, ...L.map(([p, x]) => h("li", {}, draw(p), h("span", {}, t(x)))));
/** What is there: fingers, a mouse or trackpad, or both (a tablet with a trackpad) */
const has = (q: string) => matchMedia(q).matches;
export function howto(id: string): HTMLElement | null { const w = HOW[id]; if (!w) return null; const touch = has("(pointer:coarse)"), fine = has("(any-pointer:fine)"), mouse = rig.mouse() === "look" && w.look ? w.look : w.mouse; return h("div", { class: "how", role: "group", "aria-label": t("How to play") }, touch ? row(w.touch) : null, fine || !touch ? row(touch ? mouse.slice(0, 2) : mouse) : null); }
