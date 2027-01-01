import { BEARDS, BODIES, BOTTOMS, BROWS, choices, CLOTH, EYES, EYEWEAR, FACES, GEAR, HAIR, HAIRS, HATS, IRIS, MOUTHS, OUTFITS, PRESETS, randomLook, sameLook, SKIN, SKINS, SUITS, TINTS, type Look, type Part } from "../avatar.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import type { Booth } from "../view/booth.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a look: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
type Row = { part: Part; label: string; shapes?: { name: string }[]; colors?: string[]; /** which one comes first, second … */ order?: number[]; /** five steps from one sign to the other */ steps?: [string, string] };
const CLOTHES: Part[] = ["outfit", "outfitColor", "bottom", "bottomColor"];
const TABS: { label: string; whole?: boolean; rows: Row[] }[] = [
  { label: "Face", rows: [{ part: "skin", label: "Skin color", colors: SKIN, order: SKINS }, { part: "face", label: "Face shape", shapes: FACES }, { part: "noseSize", label: "Nose size", steps: ["−", "+"] }, { part: "beard", label: "Beard", shapes: BEARDS }] },
  { label: "Hair", rows: [{ part: "hairColor", label: "Hair color", colors: HAIR }, { part: "hair", label: "Hair style", shapes: HAIRS }] },
  { label: "Eyes and mouth", rows: [{ part: "eyes", label: "Eye shape", shapes: EYES }, { part: "eyeColor", label: "Eye color", colors: IRIS }, { part: "eyeSize", label: "Eye size", steps: ["−", "+"] }, { part: "eyeHigh", label: "Eye height", steps: ["↓", "↑"] }, { part: "eyeGap", label: "Space between the eyes", steps: ["→←", "←→"] }, { part: "brows", label: "Eyebrows", shapes: BROWS }, { part: "browHigh", label: "Eyebrow height", steps: ["↓", "↑"] }, { part: "mouth", label: "Mouth shape", shapes: MOUTHS }, { part: "mouthSize", label: "Mouth size", steps: ["−", "+"] }, { part: "mouthHigh", label: "Mouth height", steps: ["↓", "↑"] }] },
  { label: "Body", whole: true, rows: [{ part: "height", label: "Height", steps: ["−", "+"] }, { part: "weight", label: "Weight", steps: ["−", "+"] }, { part: "body", label: "Build", shapes: BODIES }] },
  { label: "Clothes", whole: true, rows: [{ part: "outfitColor", label: "Color of the clothes", colors: CLOTH.map((c) => c[0]) }, { part: "outfit", label: "Kind of clothes", shapes: OUTFITS }, { part: "bottom", label: "Trousers", shapes: BOTTOMS }, { part: "bottomColor", label: "Color of the trousers", colors: TINTS }, { part: "shoeColor", label: "Color of the shoes", colors: TINTS }] },
  { label: "Costume", whole: true, rows: [{ part: "suitColor", label: "Color of the costume", colors: TINTS }, { part: "suit", label: "Costume for the body", shapes: SUITS }] },
  { label: "Hat", rows: [{ part: "hatColor", label: "Color of the hat", colors: TINTS }, { part: "hat", label: "Hat or hood", shapes: HATS }] },
  { label: "Extras", rows: [{ part: "eyewearColor", label: "Color of the glasses", colors: TINTS }, { part: "eyewear", label: "Glasses and sunglasses", shapes: EYEWEAR }, { part: "wear", label: "Travel gear", shapes: GEAR }] },
];
const ANGLES = [0.3, 1.2, Math.PI, -0.9], WHOLE: Part[] = ["outfit", "body", "wear", "suit", "bottom"];

/** The avatar editor. Nothing changes until "Save"; closing it keeps the old avatar. */
export function avatarSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, openBooth: (w: number, h: number) => Booth, done: () => void) {
  const first = PRESETS[chara]; let look: Look = { ...(profile(seat).look ?? first) }, tab = 0, angle = 0, run = 0;
  return sheet(root, t("Your avatar"), "ava", (b, close) => {
    const booth = openBooth(560, 560), pic = booth.canvas, tabs = h("div", { class: "tabs" }), body = h("div", { class: "parts" }); pic.setAttribute("role", "img"); pic.setAttribute("aria-label", t("Your avatar"));
    const show = () => { booth.near(!TABS[tab].whole); booth.dress(look); };
    // the small pictures show this very avatar with one part changed. Only the ones on screen are made, one after the other, so a tap is never held up
    let eye: IntersectionObserver | null = null; const thumbs = (jobs: [HTMLElement, Look, boolean][]) => { const me = ++run, want = new Map(jobs.map((j) => [j[0] as Element, j])), line: [HTMLElement, Look, boolean][] = []; let busy = false; eye?.disconnect(); const next = () => { const j = line.shift(); if (!j || me !== run || !b.isConnected) { busy = false; return; } j[0].setAttribute("src", shoot(j[1], j[2] ? "body" : "head", 0.3, 128)); setTimeout(next, 12); }; eye = new IntersectionObserver((E) => { for (const e of E) { const j = want.get(e.target); if (!e.isIntersecting || !j) continue; want.delete(e.target); line.push(j); } if (line.length && !busy) { busy = true; setTimeout(next, 160); } }, { root: b, rootMargin: "120px" }); for (const j of jobs) eye.observe(j[0]); };
    const set = (l: Look) => { look = l; show(); fill(); }, /** clothes can only be seen without a costume, so choosing them takes it off */ pick = (k: Part, i: number): Look => ({ ...look, [k]: i, ...(CLOTHES.includes(k) ? { suit: 0 } : {}) });
    const fillTab = () => tabs.replaceChildren(...TABS.map((x, i) => btn("tab text", () => { if (tab === i) return; tab = i; angle = 0; booth.face(ANGLES[0]); b.scrollTop = Math.min(b.scrollTop, name.offsetHeight); show(); fill(); }, [t(x.label)], { "aria-pressed": String(i === tab), "data-tab": x.label })));
    // a finger on the figure turns it
    let held: { id: number; x: number; y: number } | null = null;
    pic.addEventListener("pointerdown", (e) => { if (held) return; pic.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    pic.addEventListener("pointermove", (e) => { if (held?.id !== e.pointerId) return; booth.turn((e.clientX - held.x) * 0.014, (e.clientY - held.y) * 0.007); held = { id: held.id, x: e.clientX, y: e.clientY }; });
    for (const k of ["pointerup", "pointercancel"]) pic.addEventListener(k, (e) => { if (held?.id === (e as PointerEvent).pointerId) held = null; });
    const steps = (r: Row) => h("div", { class: "steps", role: "group", "aria-label": t(r.label) }, btn("", () => set(pick(r.part, look[r.part] - 1)), [r.steps![0]], { disabled: look[r.part] === 0, "aria-label": `${t(r.label)} ${r.steps![0]}`, "data-pick": r.part + "-less" }), h("span", { role: "img", "aria-label": `${look[r.part] + 1}/${choices(r.part)}` }, ...Array.from({ length: choices(r.part) }, (_, i) => h("i", { class: i === look[r.part] ? "on" : "" }))), btn("", () => set(pick(r.part, look[r.part] + 1)), [r.steps![1]], { disabled: look[r.part] === choices(r.part) - 1, "aria-label": `${t(r.label)} ${r.steps![1]}`, "data-pick": r.part + "-more" }));
    const fill = () => {
      const jobs: [HTMLElement, Look, boolean][] = []; fillTab();
      const old = new Map([...body.querySelectorAll<HTMLElement>("[data-pick] img")].map((e) => [e.parentElement!.dataset.pick, e.getAttribute("src")])), key = (document.activeElement as HTMLElement | null)?.dataset.pick;
      const went = new Map([...body.querySelectorAll<HTMLElement>(".line")].map((e) => [e.getAttribute("aria-label"), e.scrollLeft]));
      body.replaceChildren(...TABS[tab].rows.flatMap((r) => [h("h3", {}, t(r.label)), r.steps ? steps(r) : r.colors
        ? h("div", { class: "swatches" + (r.colors === TINTS ? " line" : ""), role: "group", "aria-label": t(r.label) }, ...(r.order ?? r.colors.map((_, i) => i)).map((i, n) => [r.colors![i], i, n] as const).map(([c, i, n]) => btn(c ? "" : "own", () => set(pick(r.part, i)), [], { style: c ? `--k:${c}` : undefined, "aria-label": c ? t("Color {n}", { n: n + 1 }) : t("Original color"), "aria-pressed": String(look[r.part] === i), "data-pick": `${r.part}-${i}` })))
        : h("div", { class: "shapes", role: "group", "aria-label": t(r.label) }, ...r.shapes!.map((s, i) => { const id = `${r.part}-${i}`, im = h("img", { alt: "", src: old.get(id) ?? undefined }); jobs.push([im, pick(r.part, i), WHOLE.includes(r.part)]); return btn("", () => set(pick(r.part, i)), [im, h("span", {}, t(s.name))], { "aria-pressed": String(look[r.part] === i), "data-pick": id }); }))]));
      for (const e of body.querySelectorAll<HTMLElement>(".line")) e.scrollLeft = went.get(e.getAttribute("aria-label")) ?? 0;
      if (key) body.querySelector<HTMLElement>(`[data-pick="${key}"]`)?.focus({ preventScroll: true }); thumbs(jobs);
    };
    const act = (g: "dice" | "turn" | "undo", name: string, f: () => void) => btn("", f, [ic(g), name], { "data-act": g });
    const save = () => { const ok = setProfile(seat, { look: sameLook(look, first) ? undefined : look }); run++; close(); done(); toast(root, ok ? t("Avatar saved") : t("This device has no room to save. The setting is kept until you close the page.")); };
    const name = h("input", { class: "myname", type: "text", maxlength: NAME_MAX, value: profile(seat).name, placeholder: `P${seat + 1}`, "aria-label": t("Name of player {n}", { n: seat + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; name.addEventListener("input", () => { setProfile(seat, { name: name.value }); done(); }); name.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") name.blur(); });
    b.append(name, h("div", { class: "stand", style: `--c:${CHARA[chara].color}` }, h("div", { class: "view" }, pic, h("div", { class: "acts" }, act("dice", t("Random"), () => set(randomLook())), act("turn", t("Turn"), () => { angle = (angle + 1) % ANGLES.length; booth.face(ANGLES[angle]); }), act("undo", t("Reset"), () => set({ ...first })))), tabs), body, h("div", { class: "save" }, btn("main", save, [t("Save")]))); show(); fill();
    const gone = new MutationObserver(() => { if (!b.isConnected) { gone.disconnect(); eye?.disconnect(); run++; booth.close(); } }); gone.observe(root, { childList: true });
  });
}
