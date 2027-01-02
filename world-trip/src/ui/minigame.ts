import { MINI_PAY } from "../core/game.ts";
import { cpuScore, miniOf, MINIS, type Mini, type Pair } from "../core/mini.ts";
import { lang, t } from "../i18n.ts";
import { PLAY, type Rival } from "../mini/index.ts";
import type { Stage } from "../view/stage.ts";
import { h, ic, icon } from "./dom.ts";
import { howto } from "./howto.ts";
import { btn, modal, sheet } from "./modal.ts";
import { medal, pict, prizeRow } from "./pict.ts";

/* rules -> play -> results. The coins are given out by core/game.ts; this only brings back how everybody did. */
let stage: Stage, photo: (id: string) => string = () => ""; export const setArena = (s: Stage, p: typeof photo) => { stage = s; photo = p; };
export const L = (p: Pair) => p[lang() === "ja" ? 1 : 0];
/** "12 pt", "0.42 s", "1:42" */
export const result = (g: Mini, v: number) => (g.unit === "pt" ? t("{n} pt", { n: v }) : g.unit === "ms" ? t("{n} s", { n: (v / 1000).toFixed(2) }) : v >= g.sec * 1000 ? t("to the end") : `${Math.floor(v / 60000)}:${String(Math.floor(v / 1000) % 60).padStart(2, "0")}`);
const poster = (g: Mini, n: number) => h("div", { class: "poster" }, h("img", { src: photo(g.id), alt: "" }), h("h2", {}, L(g.name)), h("p", {}, L(g.short)), prizeRow(MINI_PAY.slice(0, n)));
/** The list of places after a game that stands for itself */
export function ranking(root: HTMLElement, g: Mini, field: Rival[], r: number[], me: number, more: Node | null, ...buttons: HTMLElement[]) { const P = r.map((x) => 1 + r.filter((y) => y > x).length), order = r.map((_, i) => i).sort((a, b) => P[a] - P[b]); return modal(root, t("Results"), "minibox", h("div", { class: "mini" }, h("h2", {}, t("Results")), h("ol", { class: "pranks" }, ...order.map((i) => h("li", { style: `--c:${field[i].color}`, class: i === me ? "pme" : "" }, medal(P[i]), h("img", { src: field[i].face, alt: "" }), h("span", {}, field[i].name), h("b", {}, result(g, r[i]))))), more, h("div", { class: "row" }, ...buttons))); }
/** One person after the other, each against the whole field. null = skipped: then the result is worked out. practice = no coins. */
export async function runMini(root: HTMLElement, id: string, field: Rival[], head: string, practice = false): Promise<(number | null)[]> {
  const g = miniOf(id), out: (number | null)[] = field.map(() => null), people = field.flatMap((f, i) => (f.human ? [i] : []));
  for (const [k, me] of people.entries()) {
    const who = field[me], body = h("div", { class: "mini" }), m = modal(root, L(g.name), "minibox", body);
    if (people.length > 1) await new Promise<void>((ok) => { body.replaceChildren(h("div", { class: "handover", style: `--c:${who.color}` }, h("img", { src: who.face, alt: "" }), h("h2", {}, who.name), h("p", { class: "note" }, pict(t("Your turn in the mini-game. Hand the device to {n}.", { n: who.name }), "@phone", ">", "@person", `${k + 1}/${people.length}`)), btn("main", ok, [icon.check(), "OK"], { "aria-label": t("I'm ready") }))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); });
    const go = await new Promise<boolean>((ok) => { body.replaceChildren(h("p", { class: "sr" }, practice ? t("Practice: no coins") : head), poster(g, field.length), howto(g.id) ?? "", h("details", {}, h("summary", {}, t("Rules")), h("p", { class: "rule" }, L(g.rule)), practice ? "" : h("p", { class: "note" }, t("Skip = it is worked out for you, with the same prizes."))), h("div", { class: "row" }, btn("second", () => ok(false), [ic("cross"), practice ? t("Close") : t("Skip")], practice ? { "data-close": true } : {}), btn("main", () => ok(true), [ic("play"), t("Play")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); }); m.remove(); if (!go) continue;
    const r = await PLAY[g.id](root, stage, field, me, crypto.getRandomValues(new Uint32Array(1))[0] >>> 1); out[me] = r[me]; if (g.live) field.forEach((f, i) => { if (!f.human && out[i] === null) out[i] = r[i]; });
    if (practice) { const again = await new Promise<boolean>((ok) => { const box: HTMLElement = ranking(root, g, field, r, me, null, btn("second", () => { box.remove(); ok(false); }, [t("Close")], { "data-close": true }), btn("main", () => { box.remove(); ok(true); }, [t("Again")])); }); if (again) return runMini(root, id, field, head, true); }
  } return out;
}
/** Before a match with everybody's own device: the rule, and who is ready. wait = the own match is over, the others still play */
export function lobby(root: HTMLElement, id: string, field: Rival[], me: number, head: string, ready: () => void, wait = false) {
  const g = miniOf(id), b = btn("main", () => { b.disabled = true; b.replaceChildren(t("Waiting for the others…")); ready(); }, [icon.check(), t("Ready")]) as HTMLButtonElement, faces = h("div", { class: "readyrow", role: "status" }, ...field.map((f) => h("span", { class: f.human ? "" : "on", style: `--c:${f.color}`, "aria-label": f.name }, h("img", { src: f.face, alt: "" }), h("i", {}, icon.check()))));
  const m = modal(root, L(g.name), "minibox", h("div", { class: "mini" }, h("p", { class: "sr" }, head), poster(g, field.length), howto(g.id), h("details", {}, h("summary", {}, t("Rules")), h("p", { class: "rule" }, L(g.rule))), faces, wait ? h("p", { class: "note" }, t("The others are still playing.")) : b)); if (!wait) b.focus({ preventScroll: true });
  return { set: (L: number[]) => faces.querySelectorAll("span").forEach((e, i) => { if (field[i].human) e.classList.toggle("on", L.includes(i) || (i === me && b.disabled)); }), close: () => m.remove() };
}
/** What is not known yet, for a game where everybody is in the picture */
export const workOut = (id: string, chara: number | null) => cpuScore(miniOf(id), chara, Math.random);
/** All games: to look at or to practice. With only one, it opens at once. */
export function miniList(root: HTMLElement, field: () => Rival[]): HTMLElement | undefined {
  if (MINIS.length === 1) { void runMini(root, MINIS[0].id, field(), "", true); return; }
  const box: HTMLElement = sheet(root, t("Mini-games"), "minis", (b) => { b.append(h("div", { class: "gamelist" }, ...MINIS.map((g) => btn("posterbtn", () => { box.remove(); void runMini(root, g.id, field(), "", true).then(() => miniList(root, field)); }, [poster(g, 4)])))); }).m; return box;
}
