import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { createGame } from "../src/core/game.ts";
import { BOARD, NEXT } from "../src/core/board.ts";
import { DECK, EVENT_IDS, eventOf } from "../src/core/events.ts";
import { FACTS } from "../src/core/daily.ts";
import { SPECIALS, specialEvent } from "../src/core/special.ts";
import { PERK, PLACES } from "../src/core/world.ts";
import { firstLang, t, useLang } from "../src/i18n.ts";
import { JA } from "../src/ja.ts";

const need = new Set<string>(), add = (s?: string) => { if (s) need.add(s); }, unq = (s: string) => JSON.parse(`"${s}"`) as string;
for (const id of EVENT_IDS) { const e = eventOf(id); add(e.title); add(e.text); for (const a of e.answers) { add(a.label); a.out.forEach((o) => add(o.text)); } }
for (const p of PLACES) { add(p.name); add(p.sight); } for (const f of Object.values(FACTS)) add(f); for (const p of Object.values(PERK)) { add(p.name); add(p.note); }
const s = createGame([0, 1, 2, 3].map((c) => ({ name: "", chara: c, kind: "cpu" as const })), 1).state, mid = BOARD.filter((b) => !b.place); s.players.forEach((p, i) => { p.coins = 20; p.pos = mid[i * 9].id; p.from = NEXT[p.pos][0]; });
const special = () => { for (const k of SPECIALS) { const e = specialEvent(s, k); add(e.title); add(e.text); for (const a of e.answers) { add(a.label); a.out.forEach((o) => add(o.text)); } } }; special(); s.players[0].ext.freezes = 2; s.players[0].bomb = 1; special(); s.players.slice(1).forEach((p) => { p.shield = 1; }); special();
const files = ["src/ui", "src"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".ts") && f !== "ja.ts").map((f) => `${d}/${f}`)).concat("src/view/look.ts", "src/view/travelers.ts"), STR = '"((?:[^"\\\\]|\\\\.)*)"';
for (const f of files) { const c = readFileSync(f, "utf8"); for (const m of c.matchAll(new RegExp(`(?<![\\w.])(?:t|say|who)\\(\\s*${STR}`, "g"))) add(unq(m[1])); for (const m of c.matchAll(new RegExp(`(?<![\\w.])t\\([^"]*\\? ${STR} : ${STR}`, "g"))) { add(unq(m[1])); add(unq(m[2])); }
  for (const m of c.matchAll(new RegExp(`(?:busy\\([^"]*, |this\\.tool\\([^"]*(?:"[a-z]+")?\\), |link\\((?:"[a-z]+", )?|label: |name: )${STR}`, "g"))) add(unq(m[1])); for (const m of c.matchAll(/const (?:SOURCE|PART|RARITY|TRICK_NAME)[^=]*= \{([^}]*(?:\{n\}[^}]*)*)\}/g)) for (const x of m[1].matchAll(new RegExp(`: ${STR}`, "g"))) add(unq(x[1])); }
for (const x of ["Basics", "Spaces", "Rivals", "Odds", "Choosing a road", "Deciding", "Thinking"]) add(x);

test("every text has a Japanese version with the same blanks", () => {
  const miss = [...need].filter((k) => /[a-z]/i.test(k) && !(k in JA)); assert.deepEqual(miss, []); assert.ok(need.size > 600, String(need.size));
  const blanks = (x: string) => [...x.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(); for (const [k, v] of Object.entries(JA)) assert.equal(blanks(v), blanks(k), k); assert.ok(DECK);
});
test("language: a saved choice wins, then the browser", () => {
  assert.equal(firstLang(null, ["ja-JP", "en"]), "ja"); assert.equal(firstLang(null, ["en-US", "ja"]), "en"); assert.equal(firstLang(null, []), "en"); assert.equal(firstLang("en", ["ja"]), "en"); assert.equal(firstLang("xx", ["ja"]), "ja"); useLang("ja"); assert.equal(t("Move {n}", { n: 3 }), "3マス進む"); useLang("en"); assert.equal(t("Move {n}", { n: 3 }), "Move 3");
});
