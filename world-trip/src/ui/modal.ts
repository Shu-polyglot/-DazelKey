import { sfx } from "../audio.ts";
import { t } from "../i18n.ts";
import { h, icon, type Child } from "./dom.ts";

const tap = (f: () => void) => () => { sfx.tap(); f(); };
export const btn = (cls: string, on: () => void, kids: Child[], more: Record<string, unknown> = {}) => h("button", { class: cls, type: "button", onclick: tap(on), ...more }, ...kids);
/** A window over everything. Escape presses its close button, if it has one, and the focus goes back to where it was. */
export function modal(root: HTMLElement, label: string, cls: string, ...kids: Child[]) {
  const from = document.activeElement as HTMLElement | null, m = h("div", { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": label }, h("div", { class: "box " + cls }, ...kids)); root.append(m); (m.querySelector("button") as HTMLElement | null)?.focus({ preventScroll: true });
  m.addEventListener("keydown", (e) => { const k = e as KeyboardEvent; if (k.key === "Escape") { const c = m.querySelector<HTMLElement>("[data-close]"); if (c) { k.stopPropagation(); c.click(); } } if (k.key === "Tab") { const all = [...m.querySelectorAll<HTMLElement>("button:not(:disabled),input,summary")].filter((x) => x.offsetParent), i = all.indexOf(document.activeElement as HTMLElement); if (all.length && (k.shiftKey ? i <= 0 : i === all.length - 1)) { k.preventDefault(); all[k.shiftKey ? all.length - 1 : 0].focus(); } } });
  new MutationObserver((_, o) => { if (!m.isConnected) { o.disconnect(); if (from?.isConnected) from.focus({ preventScroll: true }); } }).observe(root, { childList: true }); return m;
}
/** A window with a title bar and a cross. body is filled by draw, which can be called again. */
export function sheet(root: HTMLElement, title: string, cls: string, draw: (body: HTMLElement, close: () => void) => void) {
  const body = h("div", { class: "sheet" }), close = () => m.remove(), m = modal(root, title, "album " + cls, h("header", {}, h("h2", {}, title), btn("back", close, [icon.close()], { "aria-label": t("Close"), "data-close": true })), body); draw(body, close); return { m, redraw: () => { if (!m.isConnected) return false; const y = m.scrollTop; body.replaceChildren(); draw(body, close); m.scrollTop = y; return true; } };
}
/** A short note at the top that never stops the game */
export function toast(root: HTMLElement, text: string) { root.querySelector(".toast")?.remove(); const e = h("div", { class: "toast", role: "status" }, text); root.append(e); setTimeout(() => e.remove(), 3600); }
