// Writes the fixed data of the game and the reference games for the tests out of the sources of the live game.
// node --experimental-strip-types Tools/export.mjs            (needs `npm ci` in ../world-trip)
import { mkdirSync, writeFileSync } from "node:fs"; import { gzipSync } from "node:zlib"; import { createRequire } from "node:module"; import { dirname, join } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, ".."), web = join(root, "../world-trip"), load = (f) => import(pathToFileURL(join(web, "src", f)).href), need = createRequire(join(web, "package.json"));
const [W, V, J, S, M, B, D, I, A, G, Bo, AI, E] = await Promise.all(["core/world.ts", "core/vehicles.ts", "core/jobs.ts", "core/surprise.ts", "core/mini.ts", "mini/bank.ts", "core/daily.ts", "i18n.ts", "ja.ts", "core/game.ts", "core/board.ts", "core/ai.ts", "core/types.ts"].map(load)); void E;
const q = (s) => JSON.stringify(s), missing = [], ja = (en) => { I.useLang("ja"); const s = I.t(en, { n: "{n}" }); I.useLang("en"); if (!(en in A.JA)) missing.push(en); return s; }, two = (en) => `{ ${q(en)}, ${q(ja(en))} }`, pair = (p) => `{ ${q(p[0])}, ${q(p[1])} }`, cap = (s) => s[0].toUpperCase() + s.slice(1), num = (x) => String(x), list = (type, name, rows) => `const std::vector<${type}> ${name} = {\n\t${rows.join(",\n\t")}\n};\n`;
const ENG = { redlight: "RedLight", gonogo: "GoNoGo" }, UNIT = { pt: "Points", ms: "Ms", off: "Off", dev: "Dev" }, REACH = { train: "4–6", taxi: "1–3", heli: "8", plane: "FLY", balloon: "3–8", coach: "HOT" }, id = (k) => Bo.placeId(k);
const arg = (m) => (m.engine === "picks" ? (m.arg?.picks ?? "") : Object.entries(m.arg ?? {}).filter(([k]) => !["size", "levels", "sound"].includes(k)).map(([k, v]) => `${k}=${v === true ? 1 : v}`).join(";"));
const jaWords = W.PLACES.filter((p) => p.kind !== "start").map((p) => ja(p.name)).filter((w) => /^[ァ-ヶー]{3,6}$/.test(w)), enWords = W.PLACES.filter((p) => p.kind !== "start").map((p) => p.name.toUpperCase()).filter((w) => /^[A-Z]{4,7}$/.test(w)), letters = (w) => `{ ${[...w].map(q).join(", ")} }`;
const out = `// Written by Tools/export.mjs from world-trip/src. Do not edit.
#include "Data.h"

namespace hsh
{
${list("Place", "PLACES", W.PLACES.map((p) => `{ ${q(p.key)}, ${two(p.name)}, ${p.lon}, ${p.lat}, SpaceKind::${cap(p.kind)}, ${q(p.toy)} }`))}
${list("Road", "ROADS", [W.ROADS.map(([a, b]) => `{ ${id(a)}, ${id(b)} }`).join(", ")])}
const VehicleDef VEHICLE[VehicleCount] = {
	${V.VEHICLES.map((k) => { const v = V.VEHICLE[k], s = v.steps ?? []; return `{ ${q(k)}, ${two(v.name)}, ${two(v.note)}, ${v.price}, { ${[0, 1, 2].map((i) => s[i] ?? 0).join(", ")} }, ${s.length}, ${v.lot?.[0] ?? 0}, ${v.lot?.[1] ?? 0}, ${q(REACH[k])} }`; }).join(",\n\t")}
};
const Pair THEMES[3] = { ${W.THEMES.map((t) => two(t.name)).join(", ")} };
const Pair SOUVENIRS[12][3] = {
	${W.COUNTRIES.map((k) => `{ ${W.SOUVENIRS[k].map(two).join(", ")} }`).join(",\n\t")}
};
const Pair FIGURES[4] = { ${["Rosa", "Finn", "Nia", "Otto"].map(two).join(", ")} };
${list("JobDef", "JOBS", J.JOBS.map((j) => `{ ${q(j.id)}, ${two(j.title)}, ${two(j.text)}, ${j.pay} }`))}
${list("SurpriseDef", "SURPRISES", S.SURPRISES.map((s) => `{ ${q(s.id)}, ${two(s.title)}, ${two(s.text)}, ${s.good} }`))}
${list("MiniDef", "MINIS", M.MINIS.map((m) => { const c = typeof m.cpu === "function"; return `{ ${q(m.id)}, ${pair(m.name)}, Cat::${cap(m.cat)}, Engine::${ENG[m.engine] ?? cap(m.engine)}, ${m.sec}, ${pair(m.rule)}, Unit::${UNIT[m.unit]}, ${c}, ${c ? 0 : m.cpu[0]}, ${c ? 0 : m.cpu[1]}, ${q(arg(m))} }`; }))}
const double SKILL[7][4] = { ${["reflex", "memory", "quiz", "luck", "social", "drawing", "timing"].map((k) => `{ ${M.SKILL[k].join(", ")} }`).join(", ")} };
${list("Truth", "TRUTHS", B.TRUTHS.map((t) => `{ ${t[0]}, ${pair(t.slice(1))} }`))}
${list("Who", "WHO", B.WHO.map((w) => `{ ${pair(w.q)}, ${pair(w.a)} }`))}
${list("Pair", "FAKES", B.FAKES.map(pair))}
${list("Pair", "FACTS", Object.values(D.FACTS).map(two))}
${list("Pair", "CROWD", B.CROWD.map(pair))}
${list("Height", "HEIGHTS", B.HEIGHTS.map((h) => `{ ${pair(h[0])}, ${h[1]} }`))}
${list("Guess", "GUESSES", B.GUESSES.map((g) => `{ ${pair(g.q)}, ${g.a}, ${g.min}, ${g.max}, ${pair(g.unit)} }`))}
${list("Swatch", "SWATCHES", B.SWATCH.map((s) => `{ ${q(s.c)}, ${pair(s.n)} }`))}
${list("FlagDef", "FLAGS", B.FLAGS.map((f) => `{ ${pair(f.n)}, '${f.k === "plus" ? "p" : f.k}', { ${f.c.map(q).join(", ")} } }`))}
${list("Shape", "SHAPES", Object.entries(B.SHAPES).map(([k, s]) => `{ ${q(k)}, ${pair(s.n)}, { ${s.l.map((l) => `{ ${l.map((p) => `{ ${num(p[0])}, ${num(p[1])} }`).join(", ")} }`).join(", ")} } }`))}
${list("const char*", "PIXELS", B.PIXELS.map(q))}
${list("std::vector<const char*>", "WORDS_EN", enWords.map(letters))}
${list("std::vector<const char*>", "WORDS_JA", jaWords.map(letters))}
}
`; writeFileSync(join(root, "Source/HotSpotHunt/Core/Data.gen.cpp"), out);

/* land: longitude -180..180 by latitude 90..-90, one byte per half degree */
const { feature } = need("topojson-client"), topo = need("world-atlas/land-110m.json"), land = feature(topo, topo.objects.land), rings = (land.features ?? [land]).flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)), w = 720, h = 360, mask = Buffer.alloc(w * h);
for (let y = 0; y < h; y++) { const lat = 90 - (y + 0.5) / 2; for (const poly of rings) { const X = []; for (const r of poly) for (let i = 1; i < r.length; i++) { const [ax, ay] = r[i - 1], [bx, by] = r[i]; if (ay > lat !== by > lat) X.push(ax + ((lat - ay) / (by - ay)) * (bx - ax)); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil((X[i] + 180) * 2 - 0.5)); x < w && (x + 0.5) / 2 - 180 <= X[i + 1]; x++) mask[y * w + x] = 255; } }
mkdirSync(join(root, "Content/Data"), { recursive: true }); writeFileSync(join(root, "Content/Data/land.bin"), mask);

/* reference games: the computer's own moves, random legal moves and illegal tries, and after each one the whole state */
const mi = (x) => (x === null ? -1 : M.MINIS.findIndex((m) => m.id === x)), card = (c) => (typeof c === "number" ? c : 4 + V.VEHICLES.indexOf(c)), ph = (p) => { const x = W.photoOf(p); return id(x.key) * 3 + x.theme; }, PH = ["pick", "mini", "move", "fork", "photo", "port", "shop", "duel", "over"], K = ["start", "country", "airport", "seaport", "job", "surprise", "shop", "train", "duel"], b01 = (x) => (x ? 1 : 0), L = (a) => (Array.isArray(a) ? a : []).join(".") || "-", n1 = (x) => (x === null || x === undefined ? -1 : x);
const st = (s) => [s.rng >>> 0, s.seq, s.round, L(s.order), s.at, s.turn, PH.indexOf(s.phase), mi(s.mini), L(s.offer.map(mi)), L(s.bag.map(mi)), s.walk ? `${s.walk.left}.${b01(s.walk.fresh)}.${b01(s.walk.quiet)}.${s.walk.by ? card(s.walk.by) : 0}` : "-", L(s.hot.map(id)), s.theme, L(s.past.map(id)), b01(s.final), L(s.goods.map((g) => V.VEHICLES.indexOf(g))), ...s.players.map((p) => [p.pos, p.coins, L(p.hand.map(card)), L(p.photos.map(ph)), n1(p.from), b01(p.ticket), p.wins, L(G.SOURCES.map((k) => p.ledger[k]))].join(","))].join("|");
const WHYS = ["start", "new", "moved", "final", "taken"], RI = ["plane", "ferry", "bus"], NUM = { round: (e) => [0, e.round, b01(e.final), 0, 0], pick: (e) => [1, mi(e.id), 0, 0, 0], minigame: (e) => [2, mi(e.id), e.round, 0, 0], turn: (e) => [3, e.round, 0, 0, 0], draw: () => [4, 0, 0, 0, 0], card: (e) => [5, e.i, card(e.card), e.n, e.to ? id(e.to) : e.to === undefined ? -1 : 0], step: (e) => [6, e.from, e.to, e.left, 0], fork: (e) => [7, e.at, e.left, 0, 0], land: (e) => [8, e.at, K.indexOf(e.kind), b01(e.quiet), 0], coins: (e) => [9, e.delta, G.SOURCES.indexOf(e.src), 0, 0], photo: (e) => [10, id(e.place), ph(e.photo), b01(e.free), b01(e.bonus)], job: (e) => [11, J.JOBS.findIndex((j) => j.id === e.id), e.pay, 0, 0], duelstart: (e) => [12, mi(e.id), 0, 0, 0], duel: (e) => [13, mi(e.id), e.beaten, e.need, b01(e.won)], poor: (e) => [14, id(e.place), 0, 0, 0], hotspots: (e) => [15, e.theme, WHYS.indexOf(e.why), 0, 0], gain: (e) => [16, card(e.card), 0, 0, 0], hand: (e) => [17, b01(e.why === "three"), 0, 0, 0], ticket: () => [18, 0, 0, 0, 0], surprise: (e) => [19, S.SURPRISES.findIndex((x) => x.id === e.id), n1(e.to), 0, 0], swap: (e) => [20, e.to, e.a, e.b, 0], ride: (e) => [21, RI.indexOf(e.mode), e.from, e.to, 0], win: (e) => [22, b01(e.over), b01(e.early), 0, 0] };
const evs = (E) => E.map((e) => { const [t, ...x] = NUM[e.t](e), l = e.t === "draw" ? e.cards.map(card) : e.t === "hotspots" ? e.places.map(id) : e.t === "hand" ? e.hand.map(card) : e.t === "win" ? e.ranking : []; return [t, e.p, ...x, L(l), L(e.scores ?? []), L(e.ranks ?? []), L(e.pay ?? []), L(e.t === "minigame" ? e.order : []), L((e.auto ?? []).map(b01))].join(","); }).join(";");
const act = (a) => (a.type === "mini" ? `mini ${a.scores.map(n1).join(" ")}` : `${a.type} ${a.type === "photo" ? b01(a.yes) : n1(a.i)} ${n1(a.n)} ${a.type === "go" ? a.to : a.to === undefined || a.to === null ? -1 : id(a.to)}`);
let r0 = 20261231; const rand = () => { r0 = (Math.imul(r0, 1103515245) + 12345) & 0x7fffffff; return (r0 >> 8) / 0x800000; }, ri = (n) => Math.floor(rand() * n), T = [], SEATS = [[1, 1], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [4, 0]]; let steps = 0, tries = 0;
const some = (s) => { const p = s.players[s.turn]; switch (s.phase) { case "pick": return { type: "pick", i: ri(4) }; case "mini": case "duel": return { type: "mini", scores: s.players.map((x) => (x.kind === "human" && rand() < 0.8 ? ri(rand() < 0.5 ? 4 : 120) : null)) }; case "fork": { const X = [...G.exits(s), ri(Bo.SIZE)]; return { type: "go", to: X[ri(X.length)] }; } case "photo": return { type: "photo", yes: rand() < 0.8 }; case "port": { const X = [null, ...Bo.linksAt(p.pos).map((l) => l.to), W.PLACES[ri(19)].key]; return { type: "jump", to: X[ri(X.length)] }; } case "shop": return { type: "buy", i: [null, 0, 1, 2, 3][ri(5)] }; default: { if (rand() < 0.1) return { type: "photo", yes: true }; const i = ri(p.hand.length + 1), c = p.hand[i], X = c === undefined ? [] : G.targets(s, c); return { type: "card", i, ...(c === "taxi" ? { n: 1 + ri(4) } : {}), ...(X.length ? { to: rand() < 0.9 ? X[ri(X.length)] : W.PLACES[ri(19)].key } : {}) }; } } };
for (let g = 0; g < 210; g++) { const [people, cpus] = SEATS[g % 7], setup = Array.from({ length: people + cpus }, (_, i) => ({ name: "", chara: i, kind: i < people ? "human" : "cpu" })), seed = ri(2 ** 31) - 2 ** 30, recent = Array.from({ length: ri(12) }, () => M.MINIS[ri(50)].id); let R = G.createGame(setup, seed, recent), s = R.state; T.push(`G ${people} ${cpus} ${seed >>> 0} ${L(recent.map(mi))}`, `S ${st(s)}`, `E ${evs(R.events)}`);
  for (let n = 0; s.phase !== "over" && n < 2000; n++) { const wise = AI.chooseAction(s); T.push(`I ${act(wise)}`); const a = g % 3 === 0 ? wise : rand() < 0.4 ? wise : some(s), ok = G.isLegal(s, s.turn, a); tries++; T.push(`A ${s.turn} ${b01(ok)} ${act(a)}`); if (!ok) continue; steps++; R = G.reduce(s, s.turn, a); s = R.state; T.push(`S ${st(s)}`, `E ${evs(R.events)}`); } }
T.push(...Bo.BOARD.map((b) => `B ${b.id} ${K.indexOf(b.kind)} ${b.lon} ${b.lat} ${L(Bo.NEXT[b.id])}`)); writeFileSync(join(here, "../Tests/reference.txt.gz"), gzipSync(T.join("\n") + "\n", { level: 9 }));
console.log(`${M.MINIS.length} mini-games, ${W.PLACES.length} places, words ${enWords.length}/${jaWords.length}, ${steps} moves and ${tries - steps} refused ones in 210 games; without Japanese: ${missing.length ? missing.join(" / ") : "none"}`);
