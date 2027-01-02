import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { SURPRISES } from "../src/core/surprise.ts";
import { VEHICLE } from "../src/core/vehicles.ts";
import { AREAS, REGIONS } from "../src/core/regions.ts";
import { CHARACTERS, COLORS, KINDS } from "../src/characters.ts";
import { JOBS } from "../src/core/jobs.ts";
import { PLACES, SOUVENIRS, THEMES } from "../src/core/world.ts";
import { firstLang, t, useLang } from "../src/i18n.ts";
import { JA } from "../src/ja.ts";

const need = new Set<string>(), add = (s?: string) => { if (s) need.add(s); }, unq = (s: string) => JSON.parse(`"${s}"`) as string;
for (const p of PLACES) { add(p.name); } for (const x of Object.values(SOUVENIRS).flat()) add(x); for (const x of [...JOBS, ...SURPRISES]) { add(x.title); add(x.text); } for (const v of Object.values(VEHICLE)) { add(v.name); add(v.note); } for (const x of [...THEMES, ...REGIONS, ...AREAS]) add(x.name);
const files = ["src/ui", "src/platform", "src"].flatMap((d) => readdirSync(d).filter((f) => f.endsWith(".ts") && f !== "ja.ts").map((f) => `${d}/${f}`)).concat("src/view/look.ts", "src/view/travelers.ts"), STR = '"((?:[^"\\\\]|\\\\.)*)"';
for (const f of files) { const c = readFileSync(f, "utf8"); for (const m of c.matchAll(new RegExp(`(?<![\\w.])(?:t|say|who)\\(\\s*${STR}`, "g"))) add(unq(m[1])); for (const m of c.matchAll(new RegExp(`(?<![\\w.])t\\([^",]*\\? ${STR} : ${STR}`, "g"))) { add(unq(m[1])); add(unq(m[2])); }
  for (const m of c.matchAll(new RegExp(`(?:busy\\([^"]*, |this\\.tool\\([^"]*(?:"[a-z]+")?\\), |link\\((?:"[a-z]+", )?|label: |name: )${STR}`, "g"))) add(unq(m[1])); for (const m of c.matchAll(/const (?:SOURCE)[^=]*= \{([^}]*(?:\{n\}[^}]*)*)\}/g)) for (const x of m[1].matchAll(new RegExp(`: ${STR}`, "g"))) add(unq(x[1])); }
for (const c of [...CHARACTERS, ...KINDS, ...COLORS]) add(c.name);
for (const m of readFileSync("src/ui/howto.ts", "utf8").matchAll(/\["[a-z]+", "([^"]+)"\]/g)) add(m[1]);
for (const x of ["This room is full.", "There is no room with this code.", "There is a new version of the game. Please reload the page.", "They are playing. Try again in a moment.", "The room was closed. Please open a new one.", "No connection to the room. Please check your internet.", "Reload", "Skin", "Outfit", "Body", "Push the others!", "The island is breaking!", "Faster and faster!", "The last tiles!", "Basics", "Spaces", "Cards", "Choosing a road", "Choosing a card", "Deciding", "Start a new trip", "Start the trip"]) add(x);

test("every text has a Japanese version with the same blanks", () => {
  const miss = [...need].filter((k) => /[a-z]/i.test(k) && !(k in JA)); assert.deepEqual(miss, []); assert.ok(need.size > 350, String(need.size));
  const blanks = (x: string) => [...x.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join(); for (const [k, v] of Object.entries(JA)) assert.equal(blanks(v), blanks(k), k);
});
test("language: a saved choice wins, then the browser", () => {
  assert.equal(firstLang(null, ["ja-JP", "en"]), "ja"); assert.equal(firstLang(null, ["en-US", "ja"]), "en"); assert.equal(firstLang(null, []), "en"); assert.equal(firstLang("en", ["ja"]), "en"); assert.equal(firstLang("xx", ["ja"]), "ja"); useLang("ja"); assert.equal(t("Move {n}", { n: 3 }), "3マス進む"); useLang("en"); assert.equal(t("Move {n}", { n: 3 }), "Move 3");
});
