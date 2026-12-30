export type Child = Node | string | null | false;
export function h(tag: string, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener); else if (k === "style") e.style.cssText = v as string; else e.setAttribute(k, v === true ? "" : String(v)); }
  e.append(...kids.filter((x): x is Node | string => x !== null && x !== false)); return e;
}
const svg = (inner: string) => { const t = document.createElement("template"); t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`; return t.content.firstChild as Node; };
export const icon = {
  ticket: () => svg('<path fill="#ffc72e" stroke="#8a5a00" stroke-width="1.6" stroke-linejoin="round" d="M2.5 6.5h19v3.3a2.3 2.3 0 0 0 0 4.5v3.2h-19v-3.2a2.3 2.3 0 0 0 0-4.5z"/><path stroke="#8a5a00" stroke-width="1.6" stroke-dasharray="1.8 1.8" d="M15 7.5v9"/>'),
  plane: () => svg('<path fill="currentColor" d="M22 12c0-1-.9-1.7-2-1.7h-5L9.5 3H7.3l2.5 7.3H5.2L3.5 8H2l1 4-1 4h1.5l1.7-2.3h4.6L7.3 21h2.2l5.5-7.3h5c1.1 0 2-.7 2-1.7z"/>'),
  sound: (on: boolean) => svg(`<path fill="currentColor" d="M4 9v6h4l5 4V5L8 9z"/>${on ? '<path d="M16 8.5q3 3.5 0 7M18.5 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}`),
  close: () => svg('<path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  help: () => svg('<path d="M8.5 9a3.5 3.5 0 1 1 5.2 3c-1.200.7-1.7 1.3-1.7 2.6M12 18.5v.1" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>'),
};
