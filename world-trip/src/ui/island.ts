import { character, colorsOf, type Look } from "../characters.ts";
import { MINI_PAY, ROUNDS } from "../core/game.ts";
import { miniOf, MINIS } from "../core/mini.ts";
import type { Result } from "../core/types.ts";
import { t } from "../i18n.ts";
import { live, type AnyDrive, type Rival } from "../mini/index.ts";
import { Islander, seatOf, type Why } from "../platform/net.ts";
import { cleanCode, isCode, type Crew, type Member } from "../platform/wire.ts";
import { RemoteSession } from "../session/remote.ts";
import type { Session } from "../session/session.ts";
import { berth, profile, rig } from "../store.ts";
import type { Stage } from "../view/stage.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { L, ranking } from "./minigame.ts";
import { btn, modal, toast } from "./modal.ts";

/* Playing together: everybody with a phone or a computer of their own, in a room with a code of four letters. Only friends who know the code find it; there is no other way in. */
export interface Dock { root: HTMLElement; stage: Stage; portrait: (l: Look) => string; /** the character of this device */ look: Look; /** puts a trip on the screen */ sail: (s: Session) => void; /** back to the title */ title: () => void }
const SAYS: Record<Why, string> = { full: "This room is full.", none: "There is no room with this code.", old: "There is a new version of the game. Please reload the page.", busy: "They are playing. Try again in a moment.", lost: "The room was closed. Please open a new one.", line: "No connection to the room. Please check your internet." };
const invite = (code: string) => `${location.origin}/?room=${code}`;
/** The code that came with a link, once. Without one: the trip that was on the screen a moment ago */
export const invited = () => { const q = new URLSearchParams(location.search), c = cleanCode(q.get("room") ?? ""), b = berth.load(); if (!isCode(c)) return b?.on && Date.now() - b.at < 1800e3 ? b.code : ""; q.delete("room"); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "")); return c; };

/** The room this device is in. It lives longer than the title screen and the trips. */
let party: Party | null = null;
/** The title is on the screen again: whoever is still in a room sees it */
export const island = (d: Dock, code = "") => { if (code) join(d, code); else if (party) party.attach(d); else doors(d); };
export const inRoom = () => !!party;
/** Two doors: open a room, or type the code of one */
function doors(d: Dock) {
  const old = berth.load(), input = h("input", { class: "codein", type: "text", maxlength: 8, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "ABCD", "aria-label": t("Code of the room"), enterkeyhint: "go" }) as HTMLInputElement, go = btn("second", () => { box.remove(); join(d, input.value); }, [t("Join")], { disabled: true }) as HTMLButtonElement;
  input.addEventListener("input", () => { const c = cleanCode(input.value); if (c !== input.value) input.value = c; go.disabled = !isCode(c); }); input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !go.disabled) go.click(); });
  const box: HTMLElement = modal(d.root, t("Play together"), "minibox islebox", h("h2", {}, t("Play together")), h("p", { class: "lead" }, t("2 to 4 friends, each with their own phone or computer")), old ? btn("main goback", () => { box.remove(); join(d, old.code); }, [ic("turn"), t("Back to room {c}", { c: old.code })]) : "", btn(old ? "second" : "main", () => { box.remove(); join(d); }, [ic("plane"), t("Open a room")]), h("div", { class: "orline" }, h("span", {}, t("or"))), h("div", { class: "coderow" }, input, go), btn("second quiet", () => box.remove(), [t("Close")], { "data-close": true }));
}
const join = (d: Dock, code = "") => { party?.quit(); party = new Party(d, code); };
const called = (n: string, l: Look) => n || t(character(l).name);

class Party {
  private d: Dock; private line: Islander; private box!: HTMLElement; private head!: HTMLElement; private body!: HTMLElement; private code = ""; private me = 0; private members: Member[] = []; private playing = false; private trip: Crew | null = null; private bots = rig.bots(); /** a match is on the screen */ private busy = false; private voyage: RemoteSession | null = null; /** the next trip has begun while this one still shows its end */ private next: RemoteSession | null = null; private gone = false;
  constructor(d: Dock, code: string) {
    this.d = d; const old = berth.load(); this.attach(d);
    this.line = new Islander(profile(0).name.trim(), d.look, {
      room: (c, me, who, on, trip) => { this.code = c; this.me = me; this.members = who; this.playing = on; this.trip = trip; this.note(); this.voyage?.net.on.away?.(trip ? trip.seats.map((s) => s.away) : []); this.draw(); },
      weak: (on) => { if (this.voyage) this.voyage.net.on.weak?.(on); else if (!this.busy && on && this.code) this.head.textContent = t("Connecting…"); },
      no: (why) => this.lost(why), go: (field, me, drive, game) => { const v = this.next ?? this.voyage; if (v) v.go(drive, me); else void this.match(field, me, drive, game); },
      trip: (me, r) => this.sail(me, r), did: (r) => { (this.next ?? this.voyage)?.did(r); this.note(); }, set: (who) => this.voyage?.net.on.set?.(who), react: (p, e) => this.voyage?.net.on.react?.(p, e), seq: () => { const v = this.next ?? this.voyage; return v && v.state.phase !== "over" ? v.state.seq : undefined; },
    }, old && old.code === code ? old.key : undefined); this.line.open(code);
  }
  /** remembers the place on this device */
  private note(left = false) { if (this.code) berth.save({ code: this.code, key: this.line.key, at: Date.now(), on: !left && !!this.voyage && this.voyage.state.phase !== "over" }); }
  /** the window of the room, on the title screen */
  attach(d: Dock) { this.d = d; this.box?.remove(); this.head = h("h2", {}, t("Connecting…")); this.body = h("div", { class: "islebody" }, h("div", { class: "spinner", "aria-hidden": "true" }), btn("second quiet", () => this.quit(), [t("Close")], { "data-close": true })); this.box = modal(d.root, t("Play together"), "minibox islebox", this.head, this.body); if (this.code) this.draw(); }
  quit() { if (this.gone) return; this.gone = true; this.note(true); if (!this.trip) berth.clear(); this.line.close(); this.box.remove(); if (party === this) party = null; }
  private draw() {
    if (this.busy || this.voyage) return; const { d, trip } = this, here = this.members.filter((m) => !m.away), host = here.find((m) => m.id === this.me)?.host, boss = here.find((m) => m.host), hue = colorsOf(here.map((m) => m.look)); this.head.textContent = t("Room");
    const seats = [0, 1, 2, 3].map((i) => { const m = here[i], bot = this.bots && here.length > 0; if (!m) return h("li", { class: "free" + (bot ? " bot" : "") }, h("i", {}, ic(bot ? "robot" : "person")), h("span", {}, bot ? t("Computer") : t("free"))); return h("li", { style: `--c:${CHARA[hue[i]].color}`, class: m.id === this.me ? "mine" : "" }, h("img", { src: d.portrait(m.look), alt: "" }), h("span", {}, called(m.name, m.look), m.id === this.me ? h("small", {}, t("You")) : m.host ? h("small", {}, t("Host")) : null)); });
    const code = h("div", { class: "bigcode", "aria-label": `${t("Code of the room")}: ${[...this.code].join(" ")}` }, ...[...this.code].map((c) => h("b", {}, c))), sw = h("button", { class: "switch", type: "button", role: "switch", "aria-checked": String(this.bots), onclick: () => { this.bots = !this.bots; rig.setBots(this.bots); this.draw(); } }, h("i", {}), t("Fill up with computer players"));
    const bye = btn("second quiet", () => this.quit(), [t("Leave the room")], { "data-close": true }), alone = here.length < 2;
    // a trip without this device: perhaps it was here before, in another browser
    if (trip) { const free = trip.seats.flatMap((s, i) => (s.away ? [[s, i] as const] : [])); this.body.replaceChildren(code, h("p", { class: "wait" }, t("They are on a trip: round {n}.", { n: `${trip.round}/${ROUNDS}` })), ...(free.length ? [h("p", { class: "note" }, t("Is one of them you? Then go on from there.")), ...free.map(([s, i]) => btn("second", () => this.line.take(i), [h("img", { class: "tiny", src: d.portrait(s.look), alt: "" }), t("Go on as {n}", { n: called(s.name, s.look) })]))] : []), bye); return; }
    this.body.replaceChildren(code, btn("second", () => void this.send(), [t("Send the link")]), h("ul", { class: "crowd" }, ...seats), ...(this.playing ? [h("p", { class: "wait" }, t("They are playing. You join the next match."))] : host ? [sw, btn("main", () => this.line.sail(this.bots), [ic("plane"), t("Start the trip")], { disabled: alone }), alone ? h("p", { class: "note" }, t("The trip starts with two friends or more.")) : "", h("div", { class: "onlymini", role: "group", "aria-label": t("Only the mini-game") }, h("b", {}, t("Only the mini-game")), ...MINIS.map((g) => btn("second", () => this.line.start(this.bots, g.id), [ic("play"), L(g.name)], { disabled: alone && !this.bots })))] : [h("p", { class: "wait" }, t("{n} starts the game.", { n: boss ? called(boss.name, boss.look) : "…" }))]), bye);
  }
  private async send() { const url = invite(this.code), text = t("Play HOT SPOT HUNT with me! Code: {c}", { c: this.code }); try { if (navigator.share && matchMedia("(pointer:coarse)").matches) { await navigator.share({ text, url }); return; } } catch { return; } try { await navigator.clipboard.writeText(url); toast(this.d.root, t("Link copied")); } catch { toast(this.d.root, url); } }
  private sail(me: number, r: Result) {
    const s: RemoteSession = new RemoteSession(this.line, me, r, () => { const n = this.next; this.voyage = this.next = null; if (n) setTimeout(() => { if (!this.gone) this.show(n); }, 0); this.note(); }, () => this.quit()); if (this.voyage?.state.phase === "over") { this.next = s; return; } this.show(s);
  }
  private show(s: RemoteSession) {
    this.box.hidden = true; this.busy = false; this.voyage = s; this.note(); this.d.sail(s); if (this.trip) s.net.on.away?.(this.trip.seats.map((x) => x.away));
  }
  /** the mini-game without a trip */
  private async match(field: { name: string; look: string; human: boolean }[], me: number, drive: AnyDrive, game: string) {
    const { d } = this, hue = colorsOf(field.map((f) => f.look)); this.busy = true; this.box.hidden = true; const F: Rival[] = field.map((f, i) => ({ name: called(f.name, f.look), face: d.portrait(f.look), color: CHARA[hue[i]].color, chara: seatOf(f.look, i), look: f.look, human: f.human })), r = await live(d.root, d.stage, F, me, drive); if (this.gone) return; if (!r.length) { this.busy = false; this.quit(); toast(d.root, t(SAYS.line)); return; }
    const m: HTMLElement = ranking(d.root, miniOf(game), F, r, me, h("p", { class: "note" }, t("Prizes in a trip: {n}", { n: MINI_PAY.slice(0, F.length).join(" · ") })), btn("second", () => { m.remove(); this.busy = false; this.quit(); }, [t("Leave the room")]), btn("main", () => { m.remove(); this.busy = false; if (this.voyage) return; this.box.hidden = false; this.draw(); }, [t("Back to the room")], { "data-close": true }));
  }
  private lost(why: Why) {
    const sea = !!this.voyage, code = this.code, d = this.d; if (why === "none" || why === "lost") berth.clear(); this.gone = true; this.box.remove(); if (party === this) party = null; const back = () => { m.remove(); if (sea) d.title(); };
    const m: HTMLElement = modal(d.root, t("Play together"), "minibox islebox", h("h2", {}, t("Play together")), h("p", { class: "lead" }, t(SAYS[why])), h("div", { class: "row" }, btn("second", back, [t(sea ? "To the title" : "Close")], { "data-close": true }), btn("main", () => { m.remove(); if (why === "old") location.reload(); else if (sea && why === "line") join(d, code); else if (sea) d.title(); else island(d); }, [t(why === "old" ? "Reload" : sea ? "Try again" : "Back")])));
  }
}
