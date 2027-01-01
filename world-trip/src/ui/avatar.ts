import { BODIES, BOTTOMS, BROWS, CLOTH, EXTRAS, EYES, FACES, GEAR, HAIR, HAIRS, HATS, IRIS, MOUTHS, OUTFITS, PAINTS, PRESETS, randomLook, sameLook, SKIN, STEPS, SUITS, TINTS, type Look, type Part } from "../avatar.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import type { Booth, Spot } from "../view/booth.ts";
import { FILL, join, SIZES, WIPE } from "../view/brush.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic, icon } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a look: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
type Row = { part: Part; label: string; shapes?: { name: string }[]; colors?: string[]; /** five steps from one sign to the other */ steps?: [string, string] };
const CLOTHES: Part[] = ["outfit", "outfitColor", "bottom", "bottomColor"];
const TABS: { label: string; whole?: boolean; rows: Row[] }[] = [
  { label: "Face", rows: [{ part: "face", label: "Face shape", shapes: FACES }, { part: "skin", label: "Skin", colors: SKIN }, { part: "noseSize", label: "Nose size", steps: ["−", "+"] }, { part: "extra", label: "Glasses and beard", shapes: EXTRAS }] },
  { label: "Hair", rows: [{ part: "hairColor", label: "Hair color", colors: HAIR }, { part: "hair", label: "Hair style", shapes: HAIRS }] },
  { label: "Eyes", rows: [{ part: "eyes", label: "Eye shape", shapes: EYES }, { part: "eyeColor", label: "Eye color", colors: IRIS }, { part: "eyeSize", label: "Eye size", steps: ["−", "+"] }, { part: "eyeHigh", label: "Eye height", steps: ["↓", "↑"] }, { part: "eyeGap", label: "Space between the eyes", steps: ["→←", "←→"] }, { part: "brows", label: "Eyebrows", shapes: BROWS }, { part: "browHigh", label: "Eyebrow height", steps: ["↓", "↑"] }] },
  { label: "Mouth", rows: [{ part: "mouth", label: "Mouth shape", shapes: MOUTHS }, { part: "mouthSize", label: "Mouth size", steps: ["−", "+"] }, { part: "mouthHigh", label: "Mouth height", steps: ["↓", "↑"] }] },
  { label: "Body", whole: true, rows: [{ part: "body", label: "Build", shapes: BODIES }, { part: "wear", label: "Travel gear", shapes: GEAR }] },
  { label: "Clothes", whole: true, rows: [{ part: "outfitColor", label: "Color of the clothes", colors: CLOTH.map((c) => c[0]) }, { part: "outfit", label: "Kind of clothes", shapes: OUTFITS }, { part: "bottom", label: "Trousers", shapes: BOTTOMS }, { part: "bottomColor", label: "Color of the trousers", colors: TINTS }, { part: "shoeColor", label: "Color of the shoes", colors: TINTS }] },
  { label: "Costume", whole: true, rows: [{ part: "suit", label: "Costume for the body", shapes: SUITS }, { part: "suitColor", label: "Color of the costume", colors: TINTS }, { part: "hat", label: "Hat or hood", shapes: HATS }, { part: "hatColor", label: "Color of the hat", colors: TINTS }] },
  { label: "Paint", whole: true, rows: [] },
];
const ANGLES = [0.3, 1.2, Math.PI, -0.9], WHOLE: Part[] = ["outfit", "body", "wear", "suit", "hat", "bottom"];
/** The brush stays as it was when the editor is opened again */
const tool = { size: 2, color: 6 };

/** The avatar editor. Nothing changes until "Save"; closing it keeps the old avatar. */
export function avatarSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, openBooth: (w: number, h: number) => Booth, done: () => void) {
  const first = PRESETS[chara]; let look: Look = { ...(profile(seat).look ?? first) }, tab = 0, angle = 0, run = 0, near = false; const undo: string[] = [];
  return sheet(root, t("Your avatar"), "ava", (b, close) => {
    const booth = openBooth(560, 560), pic = booth.canvas, tabs = h("div", { class: "tabs" }), body = h("div", { class: "parts" }), painting = () => TABS[tab].label === "Paint"; pic.setAttribute("role", "img"); pic.setAttribute("aria-label", t("Your avatar"));
    const show = () => { booth.near(painting() ? near : !TABS[tab].whole); booth.dress(look); };
    // the small pictures show this very avatar with one part changed; they come one after the other, so a tap is never held up
    const thumbs = (jobs: [HTMLElement, Look, boolean][]) => { const me = ++run, next = () => { const j = jobs.shift(); if (!j || me !== run || !b.isConnected) return; j[0].setAttribute("src", shoot(j[1], j[2] ? "body" : "head", 0.3, 128)); setTimeout(next, 12); }; setTimeout(next, 260); };
    const set = (l: Look) => { look = l; show(); fill(); }, /** clothes can only be seen without a costume, so choosing them takes it off */ pick = (k: Part, i: number): Look => ({ ...look, [k]: i, ...(CLOTHES.includes(k) ? { suit: 0 } : {}) });
    const coat = (p: string) => { look = { ...look }; if (p) look.paint = p; else delete look.paint; booth.paint(p); };
    const remember = () => { undo.push(look.paint ?? ""); if (undo.length > 30) undo.shift(); };
    const full = () => toast(root, t("There is no more room for paint. Undo something or fill a part."));
    const fillTab = () => tabs.replaceChildren(...TABS.map((x, i) => btn("tab text", () => { if (tab === i) return; tab = i; angle = 0; booth.face(ANGLES[0]); b.parentElement!.classList.toggle("painting", painting()); b.scrollTop = Math.min(b.scrollTop, name.offsetHeight); show(); fill(); }, [t(x.label)], { "aria-pressed": String(i === tab), "data-tab": x.label })));
    /* ---- paint ---- */
    const paintBox = () => {
      const one = (kids: (Node | string)[], name: string, on: () => boolean, f: () => void, id: string, style = "") => btn("", () => { f(); fill(); }, kids, { "aria-label": name, "aria-pressed": String(on()), "data-pick": id, style }), brush = (n: number) => one([h("i", { style: `width:${[8, 14, 22, 32][n]}px;height:${[8, 14, 22, 32][n]}px` })], t("Brush {n}", { n: n + 1 }), () => tool.size === n, () => { tool.size = n; }, "brush-" + n);
      return [h("p", { class: "hint" }, t("Draw on the figure. Drag beside it to turn it.")), h("div", { class: "tools", role: "group", "aria-label": t("Brush") }, ...SIZES.map((_, n) => brush(n)), one([t("Fill")], t("Fill a part"), () => tool.size === FILL, () => { tool.size = FILL; }, "fill"), one([t("Eraser")], t("Eraser"), () => tool.color === WIPE, () => { tool.color = tool.color === WIPE ? 6 : WIPE; }, "wipe")),
        h("div", { class: "swatches paints", role: "group", "aria-label": t("Color") }, ...PAINTS.map((c, i) => one([], t("Color {n}", { n: i + 1 }), () => tool.color === i, () => { tool.color = i; }, "paint-" + i, `--k:${c}`))),
        h("div", { class: "tools wide" }, btn("", () => { const p = undo.pop(); if (p !== undefined) { coat(p); fill(); } }, [ic("undo"), t("Undo")], { disabled: !undo.length, "data-act": "back" }), btn("", () => { near = !near; booth.near(near); fill(); }, [near ? t("Whole figure") : t("Close up")], { "data-act": "near" }), btn("", () => { if (!look.paint) return; remember(); coat(""); fill(); }, [icon.close(), t("Remove paint")], { disabled: !look.paint, "data-act": "clean" }))];
    };
    let held: { id: number; x: number; y: number; brush: boolean } | null = null; const at = (e: PointerEvent) => { const r = pic.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; }, dab = (s: Spot) => ({ ...s, size: tool.size, color: tool.color });
    const lay = (spots: Spot[]) => { if (!spots.length) return true; const p = join(look.paint ?? "", spots.map(dab)); if (p === null) { full(); held = null; return false; } coat(p); return true; };
    pic.addEventListener("pointerdown", (e) => { if (held) return; const p = at(e), s = painting() ? booth.hit(p.x, p.y) : null; pic.setPointerCapture(e.pointerId); e.preventDefault(); held = { id: e.pointerId, ...p, brush: !!s }; if (s) { remember(); lay([s]); } });
    pic.addEventListener("pointermove", (e) => {
      if (!held || held.id !== e.pointerId) return; const p = at(e); if (!held.brush) { booth.turn((p.x - held.x) * 5, (p.y - held.y) * 2.4); held = { ...held, ...p }; return; } if (tool.size === FILL) return;
      const k = pic.width / pic.height, dx = (p.x - held.x) * k, dy = p.y - held.y, gap = booth.reach(tool.size) * 0.55, n = Math.floor(Math.hypot(dx, dy) / gap); if (!n) return; const from = held, m = Math.min(n, 8), seen = Array.from({ length: m + 1 }, (_, i) => booth.hit(from.x + ((p.x - from.x) * i) / m, from.y + ((p.y - from.y) * i) / m)), spots: Spot[] = [];
      // only a few places are looked up; between two that lie close together on the same part the line is filled in
      for (let i = 1; i <= m; i++) { const A = seen[i - 1], B = seen[i]; if (!B) continue; const q = Math.ceil(n / m); if (A && A.zone === B.zone && Math.abs(A.u - B.u) < 0.2 && Math.abs(A.v - B.v) < 0.3) for (let j = 1; j < q; j++) spots.push({ zone: B.zone, u: A.u + ((B.u - A.u) * j) / q, v: A.v + ((B.v - A.v) * j) / q }); spots.push(B); }
      held = { ...held, ...p }; lay(spots);
    });
    for (const k of ["pointerup", "pointercancel"]) pic.addEventListener(k, (e) => { if (held?.id !== (e as PointerEvent).pointerId) return; const b2 = held.brush; held = null; if (b2) fill(); });
    const steps = (r: Row) => h("div", { class: "steps", role: "group", "aria-label": t(r.label) }, btn("", () => set(pick(r.part, look[r.part] - 1)), [r.steps![0]], { disabled: look[r.part] === 0, "aria-label": `${t(r.label)} ${r.steps![0]}`, "data-pick": r.part + "-less" }), h("span", { role: "img", "aria-label": `${look[r.part] + 1}/${STEPS}` }, ...Array.from({ length: STEPS }, (_, i) => h("i", { class: i === look[r.part] ? "on" : "" }))), btn("", () => set(pick(r.part, look[r.part] + 1)), [r.steps![1]], { disabled: look[r.part] === STEPS - 1, "aria-label": `${t(r.label)} ${r.steps![1]}`, "data-pick": r.part + "-more" }));
    const fill = () => {
      const jobs: [HTMLElement, Look, boolean][] = []; fillTab();
      const old = new Map([...body.querySelectorAll<HTMLElement>("[data-pick] img")].map((e) => [e.parentElement!.dataset.pick, e.getAttribute("src")])), key = (document.activeElement as HTMLElement | null)?.dataset.pick;
      body.replaceChildren(...(painting() ? paintBox() : TABS[tab].rows.flatMap((r) => [h("h3", {}, t(r.label)), r.steps ? steps(r) : r.colors
        ? h("div", { class: "swatches", role: "group", "aria-label": t(r.label) }, ...r.colors.map((c, i) => btn(c ? "" : "own", () => set(pick(r.part, i)), [], { style: c ? `--k:${c}` : undefined, "aria-label": c ? t("Color {n}", { n: i + 1 }) : t("Original color"), "aria-pressed": String(look[r.part] === i), "data-pick": `${r.part}-${i}` })))
        : h("div", { class: "shapes", role: "group", "aria-label": t(r.label) }, ...r.shapes!.map((s, i) => { const id = `${r.part}-${i}`, im = h("img", { alt: "", src: old.get(id) ?? undefined }); jobs.push([im, pick(r.part, i), WHOLE.includes(r.part)]); return btn("", () => set(pick(r.part, i)), [im, h("span", {}, t(s.name))], { "aria-pressed": String(look[r.part] === i), "data-pick": id }); }))])));
      if (key) body.querySelector<HTMLElement>(`[data-pick="${key}"]`)?.focus({ preventScroll: true }); thumbs(jobs);
    };
    const act = (g: "dice" | "turn" | "undo", name: string, f: () => void) => btn("", f, [ic(g), name], { "data-act": g });
    const save = () => { const ok = setProfile(seat, { look: sameLook(look, first) ? undefined : look }); run++; close(); done(); toast(root, ok ? t("Avatar saved") : t("This device has no room to save. The setting is kept until you close the page.")); };
    const name = h("input", { class: "myname", type: "text", maxlength: NAME_MAX, value: profile(seat).name, placeholder: `P${seat + 1}`, "aria-label": t("Name of player {n}", { n: seat + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; name.addEventListener("input", () => { setProfile(seat, { name: name.value }); done(); }); name.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") name.blur(); });
    b.append(name, h("div", { class: "stand", style: `--c:${CHARA[chara].color}` }, h("div", { class: "view" }, pic, h("div", { class: "acts" }, act("dice", t("Random"), () => { remember(); set({ ...randomLook(), ...(look.paint ? { paint: look.paint } : {}) }); }), act("turn", t("Turn"), () => { angle = (angle + 1) % ANGLES.length; booth.face(ANGLES[angle]); }), act("undo", t("Reset"), () => { remember(); set({ ...first }); }))), tabs), body, h("div", { class: "save" }, btn("main", save, [t("Save")]))); show(); fill();
    const gone = new MutationObserver(() => { if (!b.isConnected) { gone.disconnect(); run++; booth.close(); } }); gone.observe(root, { childList: true });
  });
}
