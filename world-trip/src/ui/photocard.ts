import { loadPhoto, photoUrl } from "../photos.ts";
import { h } from "./dom.ts";
import { tactile, type Tactile } from "./tactile.ts";

export interface PhotoCard { /** a place with a photograph */ place?: string; /** or a finished picture */ src?: string; /** drawn only when the photograph is missing */ spare?: () => string; alt?: string; label?: (Node | string | null)[]; chip?: Node | null; cls?: string; way?: Tactile["way"]; flick?: Tactile["flick"] }
/** A pile of two sheets with a photograph on top: only the top card is picked up, the pile stays */
export function photoCard(o: PhotoCard): HTMLElement {
  const src = o.src ?? (o.place && photoUrl(o.place)) ?? o.spare?.() ?? "", img = h("img", { class: "hero", src, alt: o.alt ?? "", draggable: "false", decoding: "async" }) as HTMLImageElement; img.addEventListener("error", () => { const s = o.spare?.(); if (s && img.getAttribute("src") !== s) img.src = s; }, { once: true });
  const el = h("span", { class: `pcard ${o.cls ?? ""}` }, h("span", { class: "fly" }, img, o.label ? h("span", { class: "pc-l" }, ...o.label) : null, o.chip ? h("span", { class: "pc-c" }, o.chip) : null)); return tactile(el, { body: el.querySelector<HTMLElement>(".fly")!, way: o.way ?? (o.cls === "leafcard" ? "side" : "any"), flick: o.flick ?? (o.cls === "leafcard" ? (vx) => { el.dispatchEvent(new CustomEvent("cardflick", { bubbles: true, detail: vx < 0 ? 1 : -1 })); return false; } : undefined) });
}
export const warm = (keys: string[]) => Promise.all(keys.map(loadPhoto));
