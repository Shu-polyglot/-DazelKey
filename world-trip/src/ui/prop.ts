import { h } from "./dom.ts";

/* Small models as pictures. They are photographed the first time they are needed (view/props.ts) and then kept. */
let bake: (name: string) => string = () => "", skins: () => void = () => {}, paint: (color: string) => { big: string; felt: string } = () => ({ big: "", felt: "" });
const made = new Map<string, string>(), painted = new Map<string, { big: string; felt: string }>(); let ready = false;
export const setStudio = (a: typeof bake, b: typeof skins, c: typeof paint) => { bake = a; skins = b; paint = c; };
export const propUrl = (n: string) => { let u = made.get(n); if (u === undefined) made.set(n, (u = bake(n))); return u; };
/** A model, e.g. "fox", or "g:star" for an icon as an enamel badge */
export const prop = (n: string, cls = "") => h("i", { class: "p3 " + cls, "aria-hidden": "true", "data-prop": n, style: `background-image:url(${propUrl(n)})` });
export const swap = (e: HTMLElement, n: string) => { if (e.dataset.prop !== n) { e.dataset.prop = n; e.style.backgroundImage = `url(${propUrl(n)})`; } };
/** The surfaces of the mini-games, once */
export const needSkins = () => { if (!ready) { ready = true; skins(); } };
/** Button and table in the colour of a traveler */
export const inColor = (c: string) => { let p = painted.get(c); if (!p) painted.set(c, (p = paint(c))); return `--t-big:url(${p.big});--t-felt:url(${p.felt});`; };
