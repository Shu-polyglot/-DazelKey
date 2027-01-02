import { BEARDS, become, BODIES, choices, CLOTH, CROWD, clothe, dress, dye, EYEWEAR, GEAR, HAIR, HAIRS, HATS, IRIS, isPerson, LOOSE, OUTFITS, people, PRESETS, sameLook, sexOf, SKIN, SKINS, SUITS, TINTS, type Look, type Part, type Sex } from "../avatar.ts";
import { t } from "../i18n.ts";
import { NAME_MAX, profile, setProfile } from "../store.ts";
import type { Booth } from "../view/booth.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, sheet, toast } from "./modal.ts";

/** Takes a picture of a look: only the head or the whole figure, turned by an angle, N pixels wide */
export type Shoot = (l: Look, part: "head" | "body", turn: number, N: number) => string;
type Row = { part: Part; label: string; shapes?: { name: string }[]; colors?: string[]; /** which one comes first, second … */ order?: number[]; /** five steps from one sign to the other */ steps?: [string, string] };
const TABS: { label: string; whole?: boolean; rows: Row[] }[] = [
  { label: "Face", rows: [] }, // one choice for the whole head: faces()
  { label: "Hair", rows: [{ part: "hairColor", label: "Hair color", colors: HAIR }, { part: "hair", label: "Hair style", shapes: HAIRS }] },
  { label: "Body", whole: true, rows: [{ part: "height", label: "Height", steps: ["−", "+"] }, { part: "weight", label: "Weight", steps: ["−", "+"] }, { part: "body", label: "Build", shapes: BODIES }] },
  { label: "Clothes", whole: true, rows: [] }, // one choice for the whole body: wardrobe()
  { label: "Hat", rows: [{ part: "hatColor", label: "Color of the hat", colors: TINTS }, { part: "hat", label: "Hat", shapes: HATS, order: [0, ...LOOSE] }] },
  { label: "Extras", rows: [{ part: "eyewearColor", label: "Color of the glasses", colors: TINTS }, { part: "eyewear", label: "Glasses and sunglasses", shapes: EYEWEAR }, { part: "wear", label: "Travel gear", shapes: GEAR }] },
];
/** Clothes and costumes side by side. Each one dresses the whole body, and there is one color for all of it. */
type Choice = { id: string; name: string; to: (l: Look) => Look; on: (l: Look) => boolean };
const WARDROBE: Choice[] = [...OUTFITS.map((o, i) => ({ id: "outfit-" + i, name: o.name, to: (l: Look) => clothe(l, i), on: (l: Look) => !l.suit && l.outfit === i })), ...SUITS.slice(1).map((o, i) => ({ id: "suit-" + (i + 1), name: o.name, to: (l: Look) => dress(l, i + 1), on: (l: Look) => l.suit === i + 1 }))];
type View = "head" | "body" | /** the head, in a bigger picture */ "near";
const ANGLES = [0.3, 1.2, Math.PI, -0.9], WHOLE: Part[] = ["body", "wear"];

/** The avatar editor. Nothing changes until "Save"; closing it keeps the old avatar. */
export function avatarSheet(root: HTMLElement, seat: number, chara: number, shoot: Shoot, openBooth: (w: number, h: number) => Booth, done: () => void) {
  const first = PRESETS[chara]; let look: Look = { ...(profile(seat).look ?? first) }, tab = 0, angle = 0, run = 0, sex: Sex = sexOf(look), page = 0;
  return sheet(root, t("Your avatar"), "ava", (b, close) => {
    const booth = openBooth(560, 560), pic = booth.canvas, tabs = h("div", { class: "tabs" }), body = h("div", { class: "parts" }); pic.setAttribute("role", "img"); pic.setAttribute("aria-label", t("Your avatar"));
    const show = () => { booth.near(!TABS[tab].whole); booth.dress(look); };
    // the small pictures show this very avatar with one part changed. Only the ones on screen are made, one after the other, so a tap is never held up
    let eye: IntersectionObserver | null = null; const thumbs = (jobs: [HTMLElement, Look, View][]) => { const me = ++run, want = new Map(jobs.map((j) => [j[0] as Element, j])), line: [HTMLElement, Look, View][] = []; let busy = false; eye?.disconnect(); const next = () => { const j = line.shift(); if (!j || me !== run || !b.isConnected) { busy = false; return; } j[0].setAttribute("src", j[2] === "near" ? shoot({ ...j[1], hat: 0 }, "head", 0.2, 192) : shoot(j[1], j[2], 0.3, 128)); setTimeout(next, 12); }; eye = new IntersectionObserver((E) => { for (const e of E) { const j = want.get(e.target); if (!e.isIntersecting || !j) continue; want.delete(e.target); line.push(j); } if (line.length && !busy) { busy = true; setTimeout(next, 160); } }, { root: b, rootMargin: "120px" }); for (const j of jobs) eye.observe(j[0]); };
    const set = (l: Look) => { look = l; show(); fill(); }, pick = (k: Part, i: number): Look => ({ ...look, [k]: i });
    const fillTab = () => tabs.replaceChildren(...TABS.map((x, i) => btn("tab text", () => { if (tab === i) return; tab = i; angle = 0; booth.face(ANGLES[0]); b.scrollTop = Math.min(b.scrollTop, name.offsetHeight); show(); fill(); }, [t(x.label)], { "aria-pressed": String(i === tab), "data-tab": x.label })));
    // a finger on the figure turns it
    let held: { id: number; x: number; y: number } | null = null;
    pic.addEventListener("pointerdown", (e) => { if (held) return; pic.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    pic.addEventListener("pointermove", (e) => { if (held?.id !== e.pointerId) return; booth.turn((e.clientX - held.x) * 0.014, (e.clientY - held.y) * 0.007); held = { id: held.id, x: e.clientX, y: e.clientY }; });
    for (const k of ["pointerup", "pointercancel"]) pic.addEventListener(k, (e) => { if (held?.id === (e as PointerEvent).pointerId) held = null; });
    const steps = (r: Row) => h("div", { class: "steps", role: "group", "aria-label": t(r.label) }, btn("", () => set(pick(r.part, look[r.part] - 1)), [r.steps![0]], { disabled: look[r.part] === 0, "aria-label": `${t(r.label)} ${r.steps![0]}`, "data-pick": r.part + "-less" }), h("span", { role: "img", "aria-label": `${look[r.part] + 1}/${choices(r.part)}` }, ...Array.from({ length: choices(r.part) }, (_, i) => h("i", { class: i === look[r.part] ? "on" : "" }))), btn("", () => set(pick(r.part, look[r.part] + 1)), [r.steps![1]], { disabled: look[r.part] === choices(r.part) - 1, "aria-label": `${t(r.label)} ${r.steps![1]}`, "data-pick": r.part + "-more" }));
    const fill = () => {
      const jobs: [HTMLElement, Look, View][] = []; fillTab();
      const old = new Map([...body.querySelectorAll<HTMLElement>("[data-pick] img")].map((e) => [e.parentElement!.dataset.pick, e.getAttribute("src")])), key = (document.activeElement as HTMLElement | null)?.dataset.pick;
      const went = new Map([...body.querySelectorAll<HTMLElement>(".line")].map((e) => [e.getAttribute("aria-label"), e.scrollLeft]));
      const swatches = (label: string, colors: string[], order: number[], id: string, on: number, to: (i: number) => Look) => h("div", { class: "swatches" + (colors === TINTS || id === "dye" || id === "skin" ? " line" : ""), role: "group", "aria-label": t(label) }, ...order.map((i, n) => btn(colors[i] ? "" : "own", () => set(to(i)), [], { style: colors[i] ? `--k:${colors[i]}` : undefined, "aria-label": colors[i] ? t("Color {n}", { n: n + 1 }) : t("Original color"), "aria-pressed": String(on === i), "data-pick": `${id}-${i}` })));
      const shapes = (label: string, all: Choice[], view: View) => h("div", { class: "shapes" + (view === "near" ? " near" : ""), role: "group", "aria-label": t(label) }, ...all.map((c) => { const im = h("img", { alt: "", src: old.get(c.id) ?? undefined }); jobs.push([im, c.to(look), view]); return btn("", () => set(c.to(look)), [im, h("span", {}, t(c.name))], { "aria-pressed": String(c.on(look)), "data-pick": c.id }); }));
      const wardrobe = () => { const colors = look.suit ? TINTS : CLOTH.map((c) => c[0]); return [h("h3", {}, t("Color")), swatches("Color", colors, colors.map((_, i) => i), "dye", look.suit ? look.suitColor : look.outfitColor, (i) => dye(look, i)), h("h3", {}, t("Clothes and costumes")), shapes("Clothes and costumes", WARDROBE, "body")]; };
      const part = (r: Row) => shapes(r.label, (r.order ?? r.shapes!.map((_, i) => i)).map((i) => ({ id: `${r.part}-${i}`, name: r.shapes![i].name, to: (l) => ({ ...l, [r.part]: i }), on: (l) => l[r.part] === i })), WHOLE.includes(r.part) ? "body" : "head");
      const side = (x: Sex, label: string) => btn("", () => { if (sex === x) return; sex = x; page = 0; fill(); }, [t(label)], { "aria-pressed": String(sex === x), "data-pick": "sex-" + x });
      const faces = () => [h("div", { class: "sexes", role: "group", "aria-label": t("Gender") }, side("woman", "Women"), side("man", "Men")), h("h3", {}, t("Skin color")), swatches("Skin color", SKIN, SKINS, "skin", look.skin, (i) => pick("skin", i)), h("h3", {}, t("Face")), shapes("Face", people(sex, page).map((p, i) => ({ id: `${sex}-${page}-${i}`, name: String(page * CROWD + i + 1), to: (l) => become(l, p), on: (l) => isPerson(l, p) })), "near"),
        h("div", { class: "pages" }, btn("", () => { page--; fill(); }, [t("Back")], { disabled: !page, "data-act": "less" }), btn("", () => { page++; fill(); }, [t("More faces")], { "data-act": "more" })),
        h("h3", {}, t("Eye color")), swatches("Eye color", IRIS, IRIS.map((_, i) => i), "eyeColor", look.eyeColor, (i) => pick("eyeColor", i)), ...(sex === "man" ? [h("h3", {}, t("Beard")), part({ part: "beard", label: "Beard", shapes: BEARDS })] : [])];
      body.replaceChildren(...(TABS[tab].rows.length ? TABS[tab].rows.flatMap((r) => [h("h3", {}, t(r.label)), r.steps ? steps(r) : r.colors
        ? swatches(r.label, r.colors, r.order ?? r.colors.map((_, i) => i), r.part, look[r.part], (i) => pick(r.part, i))
        : part(r)]) : TABS[tab].label === "Face" ? faces() : wardrobe()));
      for (const e of body.querySelectorAll<HTMLElement>(".line")) e.scrollLeft = went.get(e.getAttribute("aria-label")) ?? 0;
      if (key) body.querySelector<HTMLElement>(`[data-pick="${key}"]`)?.focus({ preventScroll: true }); thumbs(jobs);
    };
    const act = (g: "turn", name: string, f: () => void) => btn("", f, [ic(g), name], { "data-act": g });
    const save = () => { const ok = setProfile(seat, { look: sameLook(look, first) ? undefined : look }); run++; close(); done(); toast(root, ok ? t("Avatar saved") : t("This device has no room to save. The setting is kept until you close the page.")); };
    const name = h("input", { class: "myname", type: "text", maxlength: NAME_MAX, value: profile(seat).name, placeholder: `P${seat + 1}`, "aria-label": t("Name of player {n}", { n: seat + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; name.addEventListener("input", () => { setProfile(seat, { name: name.value }); done(); }); name.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") name.blur(); });
    b.append(name, h("div", { class: "stand", style: `--c:${CHARA[chara].color}` }, h("div", { class: "view" }, pic, h("div", { class: "acts" }, act("turn", t("Turn"), () => { angle = (angle + 1) % ANGLES.length; booth.face(ANGLES[angle]); }))), tabs), body, h("div", { class: "save" }, btn("main", save, [t("Save")]))); show(); fill();
    const gone = new MutationObserver(() => { if (!b.isConnected) { gone.disconnect(); eye?.disconnect(); run++; booth.close(); } }); gone.observe(root, { childList: true });
  });
}
