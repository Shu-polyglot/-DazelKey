import { h } from "./dom.ts";
/** Column heads with a face and a name */
export const heads = (P: { face: string; name: string; color: string }[]) => (corner: string) => h("thead", {}, h("tr", {}, h("td", {}, corner), ...P.map((p) => h("th", { scope: "col", style: `--c:${p.color}` }, h("img", { src: p.face, alt: "" }), h("small", {}, p.name)))));
