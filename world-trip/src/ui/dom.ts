export type Child = Node | string | null | false;
export function h(tag: string, props: Record<string, unknown> = {}, ...kids: Child[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === undefined || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener); else if (k === "style") e.style.cssText = v as string; else e.setAttribute(k, v === true ? "" : String(v)); }
  e.append(...kids.filter((x): x is Node | string => x !== null && x !== false)); return e;
}
const svg = (inner: string, cls = "ic") => { const t = document.createElement("template"); t.innerHTML = `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`; return t.content.firstChild as Node; };
export const icon = {
  star: () => svg('<path fill="#ffc21a" stroke="#c98500" stroke-width="1.4" stroke-linejoin="round" d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/>'),
  coin: () => svg('<circle cx="12" cy="12" r="9" fill="#ffd54a" stroke="#c98500" stroke-width="1.6"/><rect x="10.400" y="7" width="3.200" height="10" rx="1.600" fill="#c98500"/>'),
  photo: () => svg('<rect x="2.500" y="6.500" width="19" height="13" rx="3" fill="#17324d"/><rect x="8" y="4" width="8" height="4" rx="1.500" fill="#17324d"/><circle cx="12" cy="13" r="4.200" fill="#fff"/><circle cx="12" cy="13" r="2.200" fill="#2a86ff"/>'),
  flag: () => svg('<path d="M6 3v18" stroke="#17324d" stroke-width="2.200" stroke-linecap="round"/><path d="m7 4 12 4.500L7 13z" fill="#ff3d6e"/>'),
  sound: (on: boolean) => svg(`<path fill="currentColor" d="M4 9v6h4l5 4V5L8 9z"/>${on ? '<path d="M16 8.500q3 3.500 0 7M18.500 6q5 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="m16 9 5 6m0-6-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}`),
};
