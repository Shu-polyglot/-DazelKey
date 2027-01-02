import { character, type Look } from "../characters.ts";
import { MINI_PAY } from "../core/game.ts";
import { MINIS } from "../core/mini.ts";
import { t } from "../i18n.ts";
import type { Rival } from "../mini/index.ts";
import { Islander, seatOf, type Why } from "../platform/net.ts";
import { show } from "../platform/play.ts";
import { cleanCode, isCode, type Member } from "../platform/wire.ts";
import { profile, rig } from "../store.ts";
import type { Stage } from "../view/stage.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { ranking } from "./minigame.ts";
import { btn, modal, toast } from "./modal.ts";

/* Playing together: everybody with a phone or a computer of their own, in a room with a code of four letters. */
export interface Dock { root: HTMLElement; stage: Stage; portrait: (l: Look) => string; /** the character of this device */ look: Look }
const SAYS: Record<Why, string> = { full: "This room is full.", none: "There is no room with this code.", old: "There is a new version of the game. Please reload the page.", busy: "They are playing. Try again in a moment.", lost: "The room was closed. Please open a new one.", line: "No connection to the room. Please check your internet." };
const invite = (code: string) => `${location.origin}/?room=${code}`;
/** The code that came with a link, once */
export const invited = () => { const q = new URLSearchParams(location.search), c = cleanCode(q.get("room") ?? ""); if (!isCode(c)) return ""; q.delete("room"); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "")); return c; };
/** Two doors: open a room, or type the code of one */
export function island(d: Dock, code = "") {
  if (code) { join(d, code); return; }
  const input = h("input", { class: "codein", type: "text", maxlength: 8, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "ABCD", "aria-label": t("Code of the room"), enterkeyhint: "go" }) as HTMLInputElement, go = btn("second", () => { box.remove(); join(d, input.value); }, [t("Join")], { disabled: true }) as HTMLButtonElement;
  input.addEventListener("input", () => { const c = cleanCode(input.value); if (c !== input.value) input.value = c; go.disabled = !isCode(c); }); input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !go.disabled) go.click(); });
  const box: HTMLElement = modal(d.root, t("Play together"), "minibox islebox", h("h2", {}, t("Play together")), h("p", { class: "lead" }, t("2 to 4 players, each with their own phone or computer")), btn("main", () => { box.remove(); join(d); }, [ic("plane"), t("Open a room")]), h("div", { class: "orline" }, h("span", {}, t("or"))), h("div", { class: "coderow" }, input, go), btn("second quiet", () => box.remove(), [t("Close")], { "data-close": true }));
}
function join(d: Dock, code = "") {
  const title = h("h2", {}, t("Connecting…")), body = h("div", { class: "islebody" }, h("div", { class: "spinner", "aria-hidden": "true" })), box = modal(d.root, t("Play together"), "minibox islebox", title, body); let members: Member[] = [], me = 0, playing = false, here = "", bots = rig.bots(), inGame = false; const bye = () => { line.close(); box.remove(); };
  const draw = () => {
    if (inGame) return; const host = members.find((m) => m.id === me)?.host, boss = members.find((m) => m.host); title.textContent = t("Room"); const seats = [0, 1, 2, 3].map((i) => { const m = members[i]; if (!m) return h("li", { class: "free" + (bots ? " bot" : "") }, h("i", {}, ic(bots ? "robot" : "person")), h("span", {}, bots ? t("Computer") : t("free"))); return h("li", { style: `--c:${CHARA[seatOf(m.look, i)].color}`, class: m.id === me ? "mine" : "" }, h("img", { src: d.portrait(m.look), alt: "" }), h("span", {}, name(m.name, m.look), m.id === me ? h("small", {}, t("You")) : m.host ? h("small", {}, t("Host")) : null)); });
    const share = btn("second", () => void send(), [t("Send the link")]), code = h("div", { class: "bigcode", "aria-label": `${t("Code of the room")}: ${[...here].join(" ")}` }, ...[...here].map((c) => h("b", {}, c))), sw = h("button", { class: "switch", type: "button", role: "switch", "aria-checked": String(bots), onclick: () => { bots = !bots; rig.setBots(bots); draw(); } }, h("i", {}), t("Fill up with computer players"));
    body.replaceChildren(code, share, h("ul", { class: "crowd" }, ...seats), host ? sw : "", playing ? h("p", { class: "wait" }, t("They are playing. You join the next match.")) : host ? btn("main", () => line.start(bots), [ic("play"), t("Start the match")], { disabled: members.length < 2 && !bots }) : h("p", { class: "wait" }, t("{n} starts the match.", { n: boss ? name(boss.name, boss.look) : "…" })), btn("second quiet", bye, [t("Leave the room")], { "data-close": true }));
  };
  const name = (n: string, l: Look) => n || t(character(l).name), send = async () => { const url = invite(here), text = t("Play PLATFORM SURVIVAL with me! Code: {c}", { c: here }); try { if (navigator.share && matchMedia("(pointer:coarse)").matches) { await navigator.share({ text, url }); return; } } catch { return; } try { await navigator.clipboard.writeText(url); toast(d.root, t("Link copied")); } catch { toast(d.root, url); } };
  const line = new Islander(profile(0).name.trim(), d.look, {
    room(c, id, list, on) { here = c; me = id; members = list; playing = on; draw(); },
    weak(on) { if (!inGame && on && here) title.textContent = t("Connecting…"); },
    no(why) { box.remove(); const m: HTMLElement = modal(d.root, t("Play together"), "minibox islebox", h("h2", {}, t("Play together")), h("p", { class: "lead" }, t(SAYS[why])), h("div", { class: "row" }, btn("second", () => m.remove(), [t("Close")], { "data-close": true }), btn("main", () => { m.remove(); if (why === "old") location.reload(); else island(d); }, [t(why === "old" ? "Reload" : "Back")]))); },
    async go(field, mine, drive) {
      inGame = true; box.hidden = true; const F: Rival[] = field.map((f, i) => { const c = seatOf(f.look, i); return { name: name(f.name, f.look), face: d.portrait(f.look), color: CHARA[seat(field.map((x) => x.look), i)].color, chara: c, look: f.look, human: f.human }; }), r = await show(d.root, d.stage, F, mine, drive); if (!r.length) { bye(); toast(d.root, t(SAYS.line)); inGame = false; return; }
      const m: HTMLElement = ranking(d.root, MINIS[0], F, r, mine, h("p", { class: "note" }, t("Prizes in a trip: {n}", { n: MINI_PAY.slice(0, F.length).join(" · ") })), btn("second", () => { m.remove(); bye(); }, [t("Leave the room")]), btn("main", () => { m.remove(); inGame = false; box.hidden = false; draw(); }, [t("Back to the room")], { "data-close": true }));
    },
  }); line.open(code);
}
/** four different colors, whoever they are */
const seat = (looks: Look[], i: number) => { const used: number[] = []; for (let k = 0; k <= i; k++) { let c = seatOf(looks[k], k); while (used.includes(c)) c = (c + 1) % 4; used.push(c); } return used[i]; };
