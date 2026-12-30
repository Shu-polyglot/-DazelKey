import { GLYPH, type Glyph } from "../view/look.ts";
export type Child = Node | string | null | false;
export function h(tag: string, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener); else if (k === "style") e.style.cssText = v as string; else e.setAttribute(k, v === true ? "" : String(v)); }
  e.append(...kids.filter((x): x is Node | string => x !== null && x !== false)); return e;
}
const svg = (inner: string) => { const t = document.createElement("template"); t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`; return t.content.firstChild as Node; };
/** an icon in the current text color */
export const ic = (k: Glyph) => svg(`<path fill="currentColor" fill-rule="evenodd" d="${GLYPH[k]}"/>`);
export const icon = {
  arrow: (deg: number) => svg(`<path transform="rotate(${Math.round(deg)} 12 12)" fill="currentColor" d="M12 2l8.5 9.5h-5V22h-7V11.5h-5z"/>`),
  map: () => svg('<path fill="currentColor" d="M8.5 3L2 5.5V21l6.5-2.5 7 2.5L22 18.5V3l-6.5 2.5zm.8 2.6l5.4 1.9v11l-5.4-1.9z"/>'),
  menu: () => svg('<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  check: () => svg('<path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  close: () => svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'),
};
