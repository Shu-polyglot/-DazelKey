import { DAILY, FACTS } from "../core/daily.ts";
import { PLACES } from "../core/world.ts";
import { lang, num, t } from "../i18n.ts";
import { clearRecords, daily, passport, profile, records, setProfile } from "../store.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, modal, sheet, toast } from "./modal.ts";

type Sight = (key: string) => string;
const day = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? "" : d.toLocaleDateString(lang() === "ja" ? "ja-JP" : "en-GB", { year: "numeric", month: "short", day: "numeric" }); };

/* ---- passport: kept for good, also shows what is still missing ---- */
export function passportSheet(root: HTMLElement, sight: Sight) {
  return sheet(root, t("Passport"), "", (b) => {
    const v = passport(), n = Object.keys(v).length; b.append(h("p", { class: "note" }, t("Places you have been to on this device. One stamp each, kept for good.")), h("div", { class: "meter", role: "img", "aria-label": t("{n} of {all} places", { n, all: PLACES.length }) }, h("i", { style: `width:${(n / PLACES.length) * 100}%` })), h("p", { class: "lab" }, t("{n} of {all} places", { n, all: PLACES.length })),
      h("div", { class: "pics pass" }, ...[...PLACES].sort((a, b) => Number(b.key in v) - Number(a.key in v)).map((p) => { const x = v[p.key]; return h("figure", { class: x ? "" : "none", "data-place": p.key }, h("i", {}, h("img", { src: sight(p.key), alt: "" })), h("figcaption", {}, h("b", {}, t(p.name)), x ? h("small", {}, t("Visits: {n}", { n: x.n }), h("br"), t("First visit: {d}", { d: day(x.first) })) : h("small", {}, t("not visited yet")))); })));
  });
}

/* ---- discovery of the day: no streak, no loss ---- */
export function dailySheet(root: HTMLElement, sight: Sight) {
  return sheet(root, t("Today's discovery"), "", (b) => {
    const d = daily(), p = PLACES.find((x) => x.key === d.key)!, name = t(p.name); b.append(h("div", { class: "today" + (d.found ? " on" : "") }, h("img", { src: sight(d.key), alt: "" }), h("div", {}, h("h2", {}, name), h("p", {}, d.found ? t("You found it today.") : t("Pass through or stop at {place} in any game today to find it.", { place: name })), d.found ? h("p", { class: "fact" }, t(FACTS[d.key])) : null)),
      h("p", { class: "note" }, t("Just for fun: it has no effect on the game. If you miss a day, nothing is lost, nothing is reset, and every place comes round again within {n} days.", { n: DAILY.length })), h("p", { class: "lab" }, t("Discoveries so far: {n} of {all}", { n: d.all.length, all: DAILY.length })), d.all.length ? h("h3", {}, t("Your discoveries")) : null as unknown as Node, h("ul", { class: "facts" }, ...d.all.map((k) => h("li", {}, h("img", { src: sight(k), alt: "" }), h("span", {}, h("b", {}, t(PLACES.find((x) => x.key === k)!.name) + " "), t(FACTS[k]))))));
  });
}

/* ---- records of this device ---- */
export function recordsSheet(root: HTMLElement, faces: string[]) {
  const s = sheet(root, t("Records"), "", (b) => {
    const r = records(); b.append(h("div", { class: "row tight" }, h("span", { class: "chip ink" }, t("Games: {n}", { n: r.games })), h("span", { class: "chip gold" }, t("Wins: {n}", { n: r.wins })))); if (!r.list.length) { b.append(h("p", { class: "note" }, t("No records yet. Finish a trip to see it here."))); return; }
    b.append(h("p", { class: "note" }, t("Best trips of the people on this device, by trip points.")), h("ol", { class: "book" }, ...r.list.slice(0, 10).map((x, i) => h("li", { style: `--c:${CHARA[x.chara].color}` }, h("b", {}, String(i + 1)), h("img", { src: faces[x.chara], alt: "" }), h("span", {}, x.name || (x.you ? t("You") : t(CHARA[x.chara].name)), h("small", {}, `${day(x.at)} · ${t("place {r}, {n}", { r: x.rank, n: num(x.rounds, "round") })} · ${t("{n} players", { n: x.players })}`)), h("strong", {}, String(x.points), h("small", {}, " " + t("pt")))))),
      btn("link", () => { const q = modal(root, t("Clear records"), "", h("h2", {}, t("Delete all records on this device?")), h("div", { class: "row" }, btn("second", () => q.remove(), [t("Cancel")], { "data-close": true }), btn("main", () => { clearRecords(); q.remove(); s.redraw(); }, [t("Delete")]))); }, [t("Clear records")]));
  }); return s;
}

/* ---- picture of a player: read, cut and saved in this browser only ---- */
const SIZE = 160, VIEW = 200;
export function pictureSheet(root: HTMLElement, seat: number, fallback: string, done: () => void) {
  let img: HTMLImageElement | null = null, zoom = 1, x = 0, y = 0; const now = profile(seat).avatar;
  return sheet(root, t("Your picture"), "picture", (b, close) => {
    const c = h("canvas", { width: SIZE * 2, height: SIZE * 2, class: "crop", role: "img", "aria-label": t("Your picture") }) as HTMLCanvasElement, g = c.getContext("2d")!, msg = h("p", { class: "note bad", role: "alert" }), hint = h("p", { class: "note" }), file = h("input", { type: "file", accept: "image/*", class: "file", "aria-label": t("Choose a photo") }) as HTMLInputElement, range = h("input", { type: "range", min: 1, max: 4, step: 0.01, value: 1, "aria-label": t("Zoom") }) as HTMLInputElement;
    const save = btn("main", () => { const o = document.createElement("canvas"); o.width = o.height = SIZE; const q = o.getContext("2d")!; q.fillStyle = "#fff"; q.fillRect(0, 0, SIZE, SIZE); q.drawImage(c, 0, 0, SIZE, SIZE); const ok = setProfile(seat, { avatar: o.toDataURL("image/jpeg", 0.82) }); close(); done(); if (!ok) toast(root, t("This device has no room to save. The setting is kept until you close the page.")); }, [t("Save")]) as HTMLButtonElement, zoomer = h("label", { class: "zoom" }, t("Zoom"), range);
    // the picture always covers the whole circle
    const draw = () => { const S = c.width; g.clearRect(0, 0, S, S); save.disabled = !img; zoomer.hidden = !img; hint.textContent = img ? t("Drag the picture to move it.") : ""; if (!img) { const f = new Image(); f.onload = () => { if (!img) g.drawImage(f, 0, 0, S, S); }; f.src = now ?? fallback; return; } const k = (S / Math.min(img.naturalWidth, img.naturalHeight)) * zoom, w = img.naturalWidth * k, H = img.naturalHeight * k, mx = (w - S) / 2, my = (H - S) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); g.drawImage(img, (S - w) / 2 + x, (S - H) / 2 + y, w, H); };
    file.addEventListener("change", () => { const f = file.files?.[0]; if (!f) return; const url = URL.createObjectURL(f), i = new Image(), free = () => URL.revokeObjectURL(url); msg.textContent = ""; i.onload = () => { if (!i.naturalWidth || !i.naturalHeight) { i.onerror?.(new Event("error")); return; } img = i; zoom = 1; x = y = 0; range.value = "1"; pick.textContent = t("Choose another photo"); draw(); free(); }; i.onerror = () => { msg.textContent = t("This file cannot be opened as a picture."); free(); }; i.src = url; file.value = ""; });
    range.addEventListener("input", () => { const z = Number(range.value); x *= z / zoom; y *= z / zoom; zoom = z; draw(); }); let at: [number, number] | null = null; c.addEventListener("pointerdown", (e) => { if (!img) return; at = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); }); c.addEventListener("pointermove", (e) => { if (!at) return; const k = c.width / VIEW; x += (e.clientX - at[0]) * k; y += (e.clientY - at[1]) * k; at = [e.clientX, e.clientY]; draw(); }); for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, () => (at = null));
    const pick = btn("second", () => file.click(), [t("Choose a photo")]); b.append(h("p", { class: "private" }, ic("pass"), h("span", {}, t("Your photo is only processed in this browser. It is never sent anywhere. A small version (160 × 160) is saved on this device."))), c, hint, msg, zoomer, file, h("div", { class: "row" }, pick, save)); if (now) b.append(btn("link leave", () => { setProfile(seat, { avatar: undefined }); close(); done(); }, [t("Remove, use the default")])); draw();
  });
}
