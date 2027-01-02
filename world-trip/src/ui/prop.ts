import { h } from "./dom.ts";

/* Small models as pictures. They are photographed the first time they are needed (view/props.ts) and then kept. */
let bake: (name: string) => string = () => "";
const made = new Map<string, string>();
export const setStudio = (a: typeof bake) => { bake = a; };
export const propUrl = (n: string) => { let u = made.get(n); if (u === undefined) made.set(n, (u = bake(n))); return u; };
/** A model, e.g. "fox", or "g:star" for an icon as an enamel badge */
export const prop = (n: string, cls = "") => h("i", { class: "p3 " + cls, "aria-hidden": "true", "data-prop": n, style: `background-image:url(${propUrl(n)})` });
export const swap = (e: HTMLElement, n: string) => { if (e.dataset.prop !== n) { e.dataset.prop = n; e.style.backgroundImage = `url(${propUrl(n)})`; } };
