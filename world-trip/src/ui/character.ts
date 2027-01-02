import { character, CHARACTERS, COLORS, hexOf, KINDS, paintLook, paintOf, partner, plain, PRESETS, type Look, type Paint, type Part, type Sex } from "../characters.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import type { Booth } from "../view/booth.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic, icon } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a character: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
const ANGLES = [0.3, 1.2, Math.PI, -0.9], SHOTS = new Map<Look, string>();

/** The character chooser: humanoid or creature, then one tap. A humanoid has a color for the skin and one for the outfit, a creature one for its body. Colors stay when another character is chosen. Nothing changes until "Save"; closing it keeps the old character. */
export function characterSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, openBooth: (w: number, h: number) => Booth, done: () => void) {
  const first = PRESETS[chara]; let look = profile(seat).look ?? first, group: number = character(look).kind, sex: Sex = character(look).sex ?? "m", angle = 0, run = 0, painting = false, paint: Paint = { ...paintOf(look) }, part: Part = character(look).kind ? "body" : "outfit";
  return sheet(root, t("Choose your character"), "ava", (b, close) => {
    const booth = openBooth(560, 560), pic = booth.canvas, who = h("b", { class: "who", role: "status" }), tabs = h("div", { class: "tabs" }), sexes = h("div", { class: "sexes", role: "group", "aria-label": t("Gender") }), grid = h("div", { class: "shapes near", role: "group" }), pots = h("div", { class: "pots", role: "group", "aria-label": t("Color") }), dot = h("i", { class: "tone" }), word = h("span", {}), brush = btn("", () => { painting = !painting; mode(); }, [dot, word], { "data-act": "color" }); pic.setAttribute("role", "img");
    const show = () => { const n = t(character(look).name); who.textContent = n; pic.setAttribute("aria-label", n); booth.dress(look); const p = paintOf(look); dot.style.background = p.skin && p.outfit ? `linear-gradient(90deg,${hexOf(p.skin)} 50%,${hexOf(p.outfit)} 50%)` : hexOf(p.body ?? p.outfit ?? p.skin) ?? ""; };
    // what is scrolled to stops between the parts that stay (edges), not behind them. Below the figure there are either the characters or the 4 x 4 colors
    const mode = () => { tabs.hidden = grid.hidden = painting; pots.hidden = !painting; b.classList.toggle("painting", painting); b.scrollTop = 0; brush.setAttribute("aria-pressed", String(painting)); word.textContent = t(painting ? "Characters" : "Color"); if (painting) palette(); edges(); }, edges = () => { b.style.scrollPadding = `${(b.querySelector(".stand") as HTMLElement).offsetHeight + 8}px 0 ${(b.querySelector(".save") as HTMLElement).offsetHeight + 8}px`; };
    const PART: Record<Part, string> = { skin: "Skin", outfit: "Outfit", body: "Body" }, name2 = (x: Part) => { const c = COLORS.find((q) => q.id === paint[x]); return c ? t(c.name) : t("Original color"); };
    /** the same colors on another character: a creature takes the one of the outfit, a humanoid puts the one of the body on its outfit */
    const wear = (id: Look) => { const was = character(look).kind, is = character(id).kind; if (was !== is) paint = is ? { ...paint, body: paint.outfit ?? paint.skin } : { ...paint, outfit: paint.body }; if (is) part = "body"; else if (part === "body") part = "outfit"; look = paintLook(id, paint); };
    const palette = () => { const now = paint[part], pick = (id?: string) => { paint = { ...paint, [part]: id }; look = paintLook(look, paint); show(); palette(); pots.querySelector<HTMLElement>(id ? `[data-color=${id}]` : "[data-color]")?.focus({ preventScroll: true }); }, parts: Part[] = character(look).kind ? ["body"] : ["skin", "outfit"];
      pots.replaceChildren(h("header", {}, h("div", { class: "pick2", role: "group", "aria-label": t("Color") }, ...parts.map((x) => btn("which", () => { part = x; palette(); pots.querySelector<HTMLElement>(`[data-part=${x}]`)?.focus({ preventScroll: true }); }, [h("i", { style: paint[x] ? `background:${hexOf(paint[x])}` : "" }), h("span", {}, t(PART[x]), h("small", {}, name2(x)))], { "aria-pressed": String(x === part), "data-part": x }))), btn("second", () => pick(), [t("Original")], { "data-color-off": "", disabled: !now, "aria-label": t("Back to original") })), h("div", { class: "wells" }, ...COLORS.map((c) => btn("well", () => pick(c.id), [h("i", { style: `background:${c.hex}` }, ...(c.id === now ? [icon.check()] : [])), h("span", {}, t(c.name))], { "aria-pressed": String(c.id === now), "data-color": c.id })))); };
    // the small pictures are made one after the other, so a tap is never held up, and only once
    const fill = () => {
      const me = ++run, line: [HTMLElement, Look][] = []; tabs.replaceChildren(...KINDS.map((g, i) => btn("tab text", () => { if (group === i) return; group = i; fill(); b.scrollTop = Math.min(b.scrollTop, name.offsetHeight + 8); grid.scrollTop = 0; }, [t(g.name)], { "aria-pressed": String(i === group), "data-tab": g.id }))); grid.setAttribute("aria-label", t(KINDS[group].name));
      // people: one switch for men and women. Whoever is chosen stays chosen, as the other one
      sexes.hidden = group !== 0; sexes.replaceChildren(...(["m", "f"] as Sex[]).map((x) => btn("tab text", () => { if (sex === x) return; sex = x; const c = character(look); if (c.sex && c.sex !== x) { look = paintLook(partner(look), paint); show(); } fill(); }, [t(x === "m" ? "Man" : "Woman")], { "aria-pressed": String(sex === x), "data-sex": x })));
      grid.replaceChildren(...CHARACTERS.filter((c) => c.kind === group && (!c.sex || c.sex === sex)).map((c) => { const old = SHOTS.get(c.id), im = h("img", { alt: "", src: old }); if (!old) line.push([im, c.id]); return btn("", () => { wear(c.id); grid.querySelectorAll<HTMLElement>("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.pick === plain(look)))); show(); }, [im, h("span", {}, t(c.name))], { "aria-pressed": String(c.id === plain(look)), "data-pick": c.id }); }));
      const next = () => { const j = line.shift(); if (!j || me !== run || !b.isConnected) return; const s = shoot(j[1], "body", 0.25, 208); SHOTS.set(j[1], s); j[0].setAttribute("src", s); setTimeout(next, 12); }; setTimeout(next, 120);
    };
    // a finger on the figure turns it
    let held: { id: number; x: number; y: number } | null = null;
    pic.addEventListener("pointerdown", (e) => { if (held) return; pic.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    pic.addEventListener("pointermove", (e) => { if (held?.id !== e.pointerId) return; booth.turn((e.clientX - held.x) * 0.014, (e.clientY - held.y) * 0.007); held = { id: held.id, x: e.clientX, y: e.clientY }; });
    for (const k of ["pointerup", "pointercancel"]) pic.addEventListener(k, (e) => { if (held?.id === (e as PointerEvent).pointerId) held = null; });
    const save = () => { const ok = setProfile(seat, { look: look === first ? undefined : look }); run++; close(); done(); toast(root, ok ? t("Character saved") : t("This device has no room to save. The setting is kept until you close the page.")); };
    const name = h("input", { class: "myname", type: "text", maxlength: NAME_MAX, value: profile(seat).name, placeholder: `P${seat + 1}`, "aria-label": t("Name of player {n}", { n: seat + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; name.addEventListener("input", () => { setProfile(seat, { name: name.value }); done(); }); name.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") name.blur(); });
    b.append(name, h("div", { class: "stand", style: `--c:${CHARA[chara].color}` }, h("div", { class: "view" }, pic, who, sexes, h("div", { class: "acts" }, btn("", () => { angle = (angle + 1) % ANGLES.length; booth.face(ANGLES[angle]); }, [ic("turn"), t("Turn")], { "data-act": "turn" }), brush)), tabs), grid, pots, h("div", { class: "save" }, btn("main", save, [t("Save")]))); show(); fill(); mode();
    const gone = new MutationObserver(() => { if (!b.isConnected) { gone.disconnect(); run++; booth.close(); } }); gone.observe(root, { childList: true });
  });
}
