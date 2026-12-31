import { BODIES, BROWS, CLOTH, EXTRAS, EYES, FACES, GEAR, HAIR, HAIRS, IRIS, MOUTHS, OUTFITS, PRESETS, randomLook, sameLook, SKIN, type Look, type Part } from "../avatar.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a look: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
type Row = { part: Part; label: string; shapes?: { name: string }[]; colors?: string[] };
const TABS: { label: string; rows: Row[] }[] = [
  { label: "Face", rows: [{ part: "face", label: "Face shape", shapes: FACES }, { part: "skin", label: "Skin", colors: SKIN }, { part: "extra", label: "Glasses and beard", shapes: EXTRAS }] },
  { label: "Body", rows: [{ part: "body", label: "Build", shapes: BODIES }] },
  { label: "Hair", rows: [{ part: "hairColor", label: "Hair color", colors: HAIR }, { part: "hair", label: "Hair style", shapes: HAIRS }] },
  { label: "Eyes", rows: [{ part: "eyes", label: "Eye shape", shapes: EYES }, { part: "eyeColor", label: "Eye color", colors: IRIS }, { part: "brows", label: "Eyebrows", shapes: BROWS }] },
  { label: "Mouth", rows: [{ part: "mouth", label: "Mouth shape", shapes: MOUTHS }] },
  { label: "Clothes", rows: [{ part: "outfitColor", label: "Color of the clothes", colors: CLOTH.map((c) => c[0]) }, { part: "outfit", label: "Kind of clothes", shapes: OUTFITS }] },
  { label: "Gear", rows: [{ part: "wear", label: "Travel gear", shapes: GEAR }] },
];
const ANGLES = [0.3, 1.2, Math.PI, -0.9];

/** The avatar editor. Nothing changes until "Save"; closing it keeps the old avatar. */
export function avatarSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, done: () => void) {
  const first = PRESETS[chara]; let look: Look = { ...(profile(seat).look ?? first) }, tab = 0, angle = 0, run = 0;
  return sheet(root, t("Your avatar"), "ava", (b, close) => {
    const img = h("img", { alt: t("Your avatar") }), tabs = h("div", { class: "tabs" }), body = h("div", { class: "parts" }), whole = () => ["Body", "Clothes", "Gear"].includes(TABS[tab].label);
    const show = () => img.setAttribute("src", shoot(look, whole() ? "body" : "head", ANGLES[angle], 512));
    // the small pictures show this very avatar with one part changed; they come one after the other, so a tap is never held up
    const thumbs = (jobs: [HTMLElement, Look, boolean][]) => { const me = ++run, next = () => { const j = jobs.shift(); if (!j || me !== run || !b.isConnected) return; j[0].setAttribute("src", shoot(j[1], j[2] ? "body" : "head", 0.3, 128)); setTimeout(next, 0); }; setTimeout(next, 30); };
    const set = (l: Look) => { look = l; show(); fill(); };
    const fill = () => {
      const jobs: [HTMLElement, Look, boolean][] = []; tabs.replaceChildren(...TABS.map((x, i) => btn("tab text", () => { if (tab === i) return; tab = i; angle = 0; show(); fill(); }, [t(x.label)], { "aria-pressed": String(i === tab), "data-tab": x.label })));
      const old = new Map([...body.querySelectorAll<HTMLElement>("[data-pick] img")].map((e) => [e.parentElement!.dataset.pick, e.getAttribute("src")])), key = (document.activeElement as HTMLElement | null)?.dataset.pick;
      body.replaceChildren(...TABS[tab].rows.flatMap((r) => [h("h3", {}, t(r.label)), r.colors
        ? h("div", { class: "swatches", role: "group", "aria-label": t(r.label) }, ...r.colors.map((c, i) => btn("", () => set({ ...look, [r.part]: i }), [], { style: `--k:${c}`, "aria-label": t("Color {n}", { n: i + 1 }), "aria-pressed": String(look[r.part] === i), "data-pick": `${r.part}-${i}` })))
        : h("div", { class: "shapes", role: "group", "aria-label": t(r.label) }, ...r.shapes!.map((s, i) => { const id = `${r.part}-${i}`, pic = h("img", { alt: "", src: old.get(id) ?? undefined }); jobs.push([pic, { ...look, [r.part]: i }, ["outfit", "body", "wear"].includes(r.part)]); return btn("", () => set({ ...look, [r.part]: i }), [pic, h("span", {}, t(s.name))], { "aria-pressed": String(look[r.part] === i), "data-pick": id }); }))]));
      if (key) body.querySelector<HTMLElement>(`[data-pick="${key}"]`)?.focus({ preventScroll: true }); thumbs(jobs);
    };
    const act = (g: "dice" | "turn" | "undo", name: string, f: () => void) => btn("", f, [ic(g), name], { "data-act": g });
    const save = () => { const ok = setProfile(seat, { look: sameLook(look, first) ? undefined : look }); run++; close(); done(); toast(root, ok ? t("Avatar saved") : t("This device has no room to save. The setting is kept until you close the page.")); };
    const name = h("input", { class: "myname", type: "text", maxlength: NAME_MAX, value: profile(seat).name, placeholder: `P${seat + 1}`, "aria-label": t("Name of player {n}", { n: seat + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; name.addEventListener("input", () => { setProfile(seat, { name: name.value }); done(); }); name.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") name.blur(); });
    b.append(name, h("div", { class: "stand", style: `--c:${CHARA[chara].color}` }, h("div", { class: "view" }, img, h("div", { class: "acts" }, act("dice", t("Random"), () => set(randomLook())), act("turn", t("Turn"), () => { angle = (angle + 1) % ANGLES.length; show(); }), act("undo", t("Reset"), () => set({ ...first })))), tabs), body, h("div", { class: "save" }, btn("main", save, [t("Save")]))); show(); fill();
  });
}
