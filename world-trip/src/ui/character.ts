import { character, CHARACTERS, COLORS, GROUPS, hueOf, paintLook, partner, plain, PRESETS, type Look, type Sex } from "../characters.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import type { Booth } from "../view/booth.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic, icon } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a character: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
const ANGLES = [0.3, 1.2, Math.PI, -0.9], SHOTS = new Map<Look, string>();

/** The character chooser: a group, then one tap; and one of sixteen body colors, which stays when another character is chosen. Nothing changes until "Save"; closing it keeps the old character. */
export function characterSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, openBooth: (w: number, h: number) => Booth, done: () => void) {
  const first = PRESETS[chara]; let look = profile(seat).look ?? first, group = character(look).group, sex: Sex = character(look).sex ?? "m", angle = 0, run = 0, painting = false;
  return sheet(root, t("Choose your character"), "ava", (b, close) => {
    const booth = openBooth(560, 560), pic = booth.canvas, who = h("b", { class: "who", role: "status" }), tabs = h("div", { class: "tabs" }), sexes = h("div", { class: "sexes", role: "group", "aria-label": t("Gender") }), grid = h("div", { class: "shapes near", role: "group" }), pots = h("div", { class: "pots", role: "group", "aria-label": t("Body color") }), dot = h("i", { class: "tone" }), brush = btn("", () => { painting = !painting; mode(); }, [dot, t("Color")], { "data-act": "color" }); pic.setAttribute("role", "img");
    const show = () => { const n = t(character(look).name); who.textContent = n; pic.setAttribute("aria-label", n); booth.dress(look); dot.style.background = hueOf(look)?.hex ?? ""; };
    // what is scrolled to stops between the parts that stay (edges), not behind them. Below the figure there are either the characters or the 4 x 4 colors
    const mode = () => { tabs.hidden = grid.hidden = painting; pots.hidden = !painting; b.classList.toggle("painting", painting); b.scrollTop = 0; brush.setAttribute("aria-pressed", String(painting)); if (painting) palette(); edges(); }, edges = () => { b.style.scrollPadding = `${(b.querySelector(".stand") as HTMLElement).offsetHeight + 8}px 0 ${(b.querySelector(".save") as HTMLElement).offsetHeight + 8}px`; };
    const palette = () => { const now = hueOf(look), pick = (id?: string) => { look = paintLook(look, id); show(); palette(); pots.querySelector<HTMLElement>(id ? `[data-color=${id}]` : "[data-color]")?.focus({ preventScroll: true }); }; pots.replaceChildren(h("header", {}, h("b", { role: "status" }, now ? t(now.name) : t("Original color")), btn("second", () => pick(), [t("Back to original")], { "data-color-off": "", disabled: !now }), btn("second", () => { painting = false; mode(); }, [t("Characters")])), h("div", { class: "wells" }, ...COLORS.map((c) => btn("well", () => pick(c.id), [h("i", { style: `background:${c.hex}` }, ...(c === now ? [icon.check()] : [])), h("span", {}, t(c.name))], { "aria-pressed": String(c === now), "data-color": c.id })))); };
    // the small pictures are made one after the other, so a tap is never held up, and only once
    const fill = () => {
      const me = ++run, line: [HTMLElement, Look][] = []; tabs.replaceChildren(...GROUPS.map((g, i) => btn("tab text", () => { if (group === i) return; group = i; fill(); b.scrollTop = Math.min(b.scrollTop, name.offsetHeight + 8); grid.scrollTop = 0; }, [t(g.name)], { "aria-pressed": String(i === group), "data-tab": g.id }))); grid.setAttribute("aria-label", t(GROUPS[group].name));
      // people: one switch for men and women. Whoever is chosen stays chosen, as the other one
      sexes.hidden = GROUPS[group].id !== "human"; sexes.replaceChildren(...(["m", "f"] as Sex[]).map((x) => btn("tab text", () => { if (sex === x) return; sex = x; const c = character(look); if (c.sex && c.sex !== x) { look = partner(look); show(); } fill(); }, [t(x === "m" ? "Man" : "Woman")], { "aria-pressed": String(sex === x), "data-sex": x })));
      grid.replaceChildren(...CHARACTERS.filter((c) => c.group === group && (!c.sex || c.sex === sex)).map((c) => { const old = SHOTS.get(c.id), im = h("img", { alt: "", src: old }); if (!old) line.push([im, c.id]); return btn("", () => { look = paintLook(c.id, hueOf(look)?.id); grid.querySelectorAll<HTMLElement>("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.pick === plain(look)))); show(); }, [im, h("span", {}, t(c.name))], { "aria-pressed": String(c.id === plain(look)), "data-pick": c.id }); }));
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
