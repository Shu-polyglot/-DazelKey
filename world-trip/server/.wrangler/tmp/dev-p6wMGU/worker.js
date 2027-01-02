var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.ts
import { DurableObject } from "cloudflare:workers";

// ../src/characters.ts
var SETS = [
  { id: "human", list: ["Explorer", "Pilot", "Chef", "Scientist", "Doctor", "Sprinter", "Soccer Player", "Baseball Player", "Basketball Player", "Tennis Player", "Swimmer", "Boxer", "Judoka", "Skier", "Golfer", "Police Officer", "Firefighter", "Teacher", "Astronaut", "Detective", "Pirate", "Samurai", "Knight", "King", "Queen", "Cowboy", "Ninja"] },
  { id: "fantasy", list: ["Dragon", "Witch", "Wizard", "Fairy", "Elf", "Knight", "Goblin", "Orc", "Dwarf", "Mermaid", "Sorcerer", "Necromancer", "Warlock", "Paladin", "Archer", "Bard", "Alchemist", "Gnome", "Troll", "Ogre", "Pixie", "Dryad", "Genie", "Djinn", "Shapeshifter", "Dark Elf", "Fairy Queen", "Enchanted Armor"] },
  { id: "animal", list: ["Cat", "Dog", "Fox", "Bear", "Rabbit", "Penguin", "Shark", "Crocodile", "Monkey", "Owl", "Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Wolf", "Deer", "Panda", "Koala", "Kangaroo", "Gorilla", "Sloth", "Raccoon", "Squirrel", "Hedgehog", "Bat", "Duck", "Chicken", "Pig", "Cow", "Horse", "Sheep", "Frog", "Snake", "Eagle", "Peacock", "Flamingo", "Dolphin"] },
  { id: "monster", list: ["Ghost", "Zombie", "Vampire", "Demon", "Slime", "Skeleton", "Frankenstein", "Mummy", "Werewolf", "Blob", "Cyclops", "Mimic", "Headless Horseman", "Banshee", "Reaper", "Gargoyle", "Tentacle Monster", "Eyeball Monster", "Pumpkin Monster", "Swamp Monster", "Shadow Creature", "Lava Monster", "Ice Monster", "Mushroom Monster", "Mutant Beast", "Spider Monster", "Living Doll", "Scarecrow", "Plague Doctor", "Cursed Knight", "Three-Headed Monster", "Sludge Monster"] },
  { id: "scifi", list: ["Robot", "Alien", "Android", "Cyborg", "Astronaut", "Space Creature", "Mutant", "Alien Insect", "Space Ranger", "Space Pirate", "Alien Captain", "Robot Soldier", "Battle Droid", "Mech Pilot", "Hologram", "AI Core", "Space Explorer", "Time Traveler", "Galactic Emperor", "Mad Scientist", "Space Jellyfish", "Plasma Creature", "Cyber Ninja", "Space Bounty Hunter", "Robot Butler", "Alien Warrior", "Space Engineer", "UFO Being", "Clone", "Galactic Police", "Intergalactic Merchant"] },
  { id: "mythical", list: ["Phoenix", "Unicorn", "Griffin", "Centaur", "Pegasus", "Kitsune", "Hydra", "Cerberus", "Minotaur", "Sphinx", "Basilisk", "Kraken", "Leviathan", "Chimera", "Manticore", "Wyvern", "Roc", "Hippogriff", "Kelpie", "Selkie", "Baku", "Kappa", "Tengu", "Oni", "Yeti", "Bigfoot", "Naga", "Qilin", "Kirin", "Fafnir", "Fenrir", "Jormungandr", "Thunderbird", "Harpy", "Satyr", "Gorgon"] }
];
var COLORS = [["red", "Red", "#EF5350"], ["orange", "Orange", "#FF8A3D"], ["yellow", "Yellow", "#FFD447"], ["lime", "Lime", "#A8D94D"], ["green", "Green", "#43B978"], ["cyan", "Cyan", "#36C6C9"], ["blue", "Blue", "#438BE8"], ["navy", "Navy", "#4557A5"], ["purple", "Purple", "#9564D8"], ["pink", "Pink", "#F17EAD"], ["magenta", "Magenta", "#D94E9B"], ["brown", "Brown", "#986747"], ["cream", "Cream", "#F2DCC0"], ["white", "White", "#F4F4F0"], ["gray", "Gray", "#9299A3"], ["black", "Black", "#30343B"]].map(([id, name, hex]) => ({ id, name, hex }));
var CREATURES = new Set("fantasy.dragon animal.cat animal.dog animal.fox animal.bear animal.rabbit animal.penguin animal.shark animal.crocodile animal.monkey animal.owl animal.lion animal.tiger animal.elephant animal.giraffe animal.zebra animal.wolf animal.deer animal.panda animal.koala animal.kangaroo animal.gorilla animal.sloth animal.raccoon animal.squirrel animal.hedgehog animal.bat animal.duck animal.chicken animal.pig animal.cow animal.horse animal.sheep animal.frog animal.snake animal.eagle animal.peacock animal.flamingo animal.dolphin monster.ghost monster.slime monster.blob monster.mimic monster.gargoyle monster.tentacle-monster monster.eyeball-monster monster.swamp-monster monster.shadow-creature monster.lava-monster monster.ice-monster monster.mutant-beast monster.spider-monster monster.three-headed-monster monster.sludge-monster scifi.space-creature scifi.alien-insect scifi.ai-core scifi.space-jellyfish scifi.plasma-creature mythical.phoenix mythical.unicorn mythical.griffin mythical.pegasus mythical.hydra mythical.cerberus mythical.basilisk mythical.kraken mythical.leviathan mythical.chimera mythical.manticore mythical.wyvern mythical.roc mythical.hippogriff mythical.kelpie mythical.baku mythical.kappa mythical.yeti mythical.bigfoot mythical.qilin mythical.kirin mythical.fafnir mythical.fenrir mythical.jormungandr mythical.thunderbird".split(" "));
var ROYAL = { King: "m", Queen: "f" };
var CALLED = { "fantasy.knight": "Dark Knight", "scifi.astronaut": "Star Pilot" };
var CHARACTERS = SETS.flatMap((g, set) => g.list.flatMap((name) => {
  const id = `${g.id}.${name.toLowerCase().replace(/ /g, "-")}`;
  if (set) return [{ id, kind: CREATURES.has(id) ? 1 : 0, name: CALLED[id] ?? name }];
  if (ROYAL[name]) return [{ id, kind: 0, name, sex: ROYAL[name] }];
  return [{ id: id + "-m", kind: 0, name, sex: "m" }, { id: id + "-f", kind: 0, name: name === "Cowboy" ? "Cowgirl" : name, sex: "f" }];
}));
var BY = new Map(CHARACTERS.map((c) => [c.id, c]));
var plain = /* @__PURE__ */ __name((l) => l.split(/[#@]/)[0], "plain");
var character = /* @__PURE__ */ __name((l) => BY.get(plain(l)) ?? CHARACTERS[0], "character");
var known = /* @__PURE__ */ __name((c) => c && COLORS.some((x) => x.id === c) ? c : void 0, "known");
var paintOf = /* @__PURE__ */ __name((l) => {
  const [a, b] = (l.split("#")[1] ?? "").split(".").map(known);
  return character(l).kind ? { body: a } : { skin: a, outfit: b };
}, "paintOf");
var paintLook = /* @__PURE__ */ __name((l, p) => {
  const id = plain(l), c = character(id).kind ? p.body ?? "" : `${p.skin ?? ""}.${p.outfit ?? ""}`;
  return c.length > (character(id).kind ? 0 : 1) ? `${id}#${c}` : id;
}, "paintLook");
var PRESETS = ["human.explorer-f", "scifi.robot", "fantasy.wizard", "animal.fox"];
var exists = /* @__PURE__ */ __name((x) => x === "human.athlete" ? "human.sprinter-m" : BY.has(x) ? x : BY.has(x + "-m") ? x + (FIRST.has(x) ? "-f" : "-m") : void 0, "exists");
var BARE = new Set("fantasy.goblin fantasy.orc fantasy.troll fantasy.ogre fantasy.genie fantasy.djinn monster.zombie monster.demon monster.skeleton monster.werewolf monster.cyclops monster.pumpkin-monster scifi.alien scifi.mutant scifi.hologram scifi.alien-warrior mythical.kitsune mythical.minotaur mythical.sphinx mythical.oni mythical.gorgon".split(" "));
var readLook = /* @__PURE__ */ __name((x) => {
  if (typeof x !== "string") return void 0;
  const id = exists(plain(x));
  if (!id) return void 0;
  const old = known(x.split("@")[1]);
  return paintLook(id, old ? character(id).kind ? { body: old } : BARE.has(id) ? { skin: old } : { outfit: old } : paintOf(id + "#" + (x.split("#")[1] ?? "")));
}, "readLook");
var FIRST = new Set(["explorer", "doctor", "police-officer", "teacher", "astronaut"].map((k) => "human." + k));

// ../src/platform/rules.ts
var HZ = 60;
var STEP = 1 / HZ;
var SEATS = 4;
var TIME = { go: 8, crumble: 26, rush: 92, last: 156, end: 180 };
var phaseAt = /* @__PURE__ */ __name((t) => t < TIME.go ? "gather" : t < TIME.crumble ? "free" : t < TIME.rush ? "crumble" : t < TIME.last ? "rush" : t < TIME.end ? "last" : "over", "phaseAt");
var MOVE = {
  speed: 5.4,
  ground: 46,
  air: 20,
  stop: 34,
  jump: 8.6,
  gravity: 23,
  fall: 26,
  radius: 0.34,
  step: 0.3,
  /** a jump still counts this long after leaving an edge, and this long before landing */
  coyote: 0.11,
  buffer: 0.13
};
var BUMP = { push: 1.25, least: 2.2, most: 8.5, stomp: 7.2, stun: 0.32 };
var TILE = { r: 1.5, high: 0.55, warn: [2.2, 1.05], rings: 5 };
var ABYSS = -7;
var FIRM = [[TIME.crumble, 1], [58, 0.58], [TIME.rush, 0.33], [125, 0.19], [TIME.last, 0.085], [170, 0.034], [176, 0.011]];
var CAMP = [4.2, 1.9];

// ../src/platform/sim.ts
var IDLE = { x: 0, z: 0, jump: false };
var S3 = Math.sqrt(3);
function arena() {
  const L = [], n = TILE.rings, d = TILE.r * 1.035;
  for (let q = -n; q <= n; q++) for (let r2 = Math.max(-n, -q - n); r2 <= Math.min(n, -q + n); r2++) {
    const ring = Math.max(Math.abs(q), Math.abs(r2), Math.abs(q + r2)), hill = (ring === 0 ? 0.9 : ring === 1 ? 0.45 : 0) + (ring === 4 && (q * r2 === 0 || q + r2 === 0) ? 0.45 : 0);
    L.push({ x: d * 1.5 * q, z: d * S3 * (r2 + q / 2), y: hill, ring, state: 0, from: 0, at: 0, camp: 0 });
  }
  return L;
}
__name(arena, "arena");
var rand = /* @__PURE__ */ __name((m) => {
  m.rng = m.rng + 1831565813 | 0;
  let t = Math.imul(m.rng ^ m.rng >>> 15, 1 | m.rng);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}, "rand");
var START = [[0], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4]];
var spawn = /* @__PURE__ */ __name((i, n) => {
  const a = START[n][i] * Math.PI / 3, r2 = TILE.r * 1.035 * S3 * 3;
  return { x: Math.sin(a) * r2, y: 0, z: Math.cos(a) * r2, vx: 0, vy: 0, vz: 0, yaw: a + Math.PI, ground: true, coyote: 0, buffer: 0, stun: 0, out: -1, jumps: 0 };
}, "spawn");
function create(n, seed) {
  const m = { tick: 0, rng: seed | 0, tiles: arena(), bodies: Array.from({ length: n }, (_, i) => spawn(i, n)), phase: "gather", over: false, heart: [0, 0] }, a = rand(m) * Math.PI * 2, r2 = rand(m) * TILE.r * 4;
  m.heart = [Math.cos(a) * r2, Math.sin(a) * r2];
  return m;
}
__name(create, "create");
var clock = /* @__PURE__ */ __name((m) => m.tick * STEP, "clock");
var A = TILE.r * S3 * 0.5;
var over = /* @__PURE__ */ __name((t, x, z, grow = 0) => {
  const X = Math.abs(x - t.x), Z = Math.abs(z - t.z);
  return Z <= A + grow && X * 0.8660254 + Z * 0.5 <= A + grow;
}, "over");
var tileAt = /* @__PURE__ */ __name((T, x, z, grow = 0) => T.findIndex((t) => t.state !== 2 && over(t, x, z, grow)), "tileAt");
function floor(T, x, z, y) {
  let best = -Infinity;
  for (const t of T) if (t.state !== 2 && t.y <= y + MOVE.step && t.y > best && over(t, x, z, MOVE.radius * 0.5)) best = t.y;
  return best;
}
__name(floor, "floor");
function wall(T, x, z, y) {
  for (const t of T) if (t.state !== 2 && t.y > y + MOVE.step && t.y - TILE.high < y + 0.8 && over(t, x, z, MOVE.radius * 0.45)) return true;
  return false;
}
__name(wall, "wall");
function walk(b, i, T, frozen = false) {
  let said = null;
  const len = Math.hypot(i.x, i.z), k = len > 1 ? 1 / len : 1, free = !frozen && b.stun <= 0, wx = free ? i.x * k * MOVE.speed : 0, wz = free ? i.z * k * MOVE.speed : 0;
  if (b.stun > 0) b.stun -= STEP;
  const a = (b.ground ? len > 0.05 && free ? MOVE.ground : MOVE.stop : b.stun > 0 ? 3 : MOVE.air) * STEP * (b.stun > 0 && b.ground ? 0.35 : 1), dx = wx - b.vx, dz = wz - b.vz, d = Math.hypot(dx, dz);
  if (d > 1e-6) {
    const f2 = Math.min(1, a / d);
    b.vx += dx * f2;
    b.vz += dz * f2;
  }
  if (len > 0.05 && free) {
    let t = Math.atan2(i.x, i.z) - b.yaw;
    t = Math.atan2(Math.sin(t), Math.cos(t));
    b.yaw += t * (1 - Math.exp(-16 * STEP));
  }
  b.buffer = i.jump && !frozen ? MOVE.buffer : Math.max(0, b.buffer - STEP);
  b.coyote = b.ground ? MOVE.coyote : Math.max(0, b.coyote - STEP);
  if (b.buffer > 0 && b.coyote > 0 && b.stun <= 0) {
    b.vy = MOVE.jump;
    b.ground = false;
    b.buffer = b.coyote = 0;
    b.jumps++;
    said = "jump";
  }
  if (!b.ground) b.vy = Math.max(-MOVE.fall, b.vy - MOVE.gravity * STEP);
  const nx = b.x + b.vx * STEP, nz = b.z + b.vz * STEP;
  if (!wall(T, nx, nz, b.y)) {
    b.x = nx;
    b.z = nz;
  } else if (!wall(T, nx, b.z, b.y)) {
    b.x = nx;
    b.vz *= 0.5;
  } else if (!wall(T, b.x, nz, b.y)) {
    b.z = nz;
    b.vx *= 0.5;
  } else {
    b.vx *= 0.3;
    b.vz *= 0.3;
  }
  const y = b.y + b.vy * STEP, f = floor(T, b.x, b.z, b.y);
  if (b.vy <= 0 && f > -Infinity && y <= f + (b.ground ? MOVE.step : 0)) {
    if (!b.ground && b.vy < -3) said = "land";
    b.y = f;
    b.vy = 0;
    b.ground = true;
  } else {
    b.ground = false;
    b.y = y;
  }
  return said;
}
__name(walk, "walk");
var share = /* @__PURE__ */ __name((t) => {
  let i = 0;
  while (i < FIRM.length - 2 && t > FIRM[i + 1][0]) i++;
  const [a, x] = FIRM[i], [b, y] = FIRM[i + 1];
  return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a)));
}, "share");
var late = /* @__PURE__ */ __name((t) => Math.min(1, Math.max(0, (t - TIME.crumble) / (TIME.last - TIME.crumble))), "late");
var mixin = /* @__PURE__ */ __name((r2, k) => r2[0] + (r2[1] - r2[0]) * k, "mixin");
function warn(m, i, ev) {
  const t = m.tiles[i];
  t.state = 1;
  t.from = m.tick;
  t.at = m.tick + Math.round(mixin(TILE.warn, late(clock(m))) / STEP);
  ev.push({ t: "warn", i });
}
__name(warn, "warn");
function tiles(m, ev) {
  const t = clock(m), T = m.tiles;
  T.forEach((q, i) => {
    if (q.state === 1 && m.tick >= q.at) {
      q.state = 2;
      ev.push({ t: "drop", i });
    }
  });
  if (t < TIME.crumble) return;
  let firm = 0;
  for (const q of T) if (q.state === 0) firm++;
  const want = Math.max(1, Math.round(share(t) * T.length));
  while (firm > want) {
    let best = -1, v = -Infinity;
    T.forEach((q, i) => {
      if (q.state !== 0) return;
      const s = Math.hypot(q.x - m.heart[0], q.z - m.heart[1]) / TILE.r + rand(m) * 7.5;
      if (s > v) {
        v = s;
        best = i;
      }
    });
    if (best < 0) break;
    warn(m, best, ev);
    firm--;
  }
  const stay = mixin(CAMP, late(t));
  for (const q of T) q.camp = Math.max(0, q.camp - STEP * 0.6);
  for (const b of m.bodies) {
    if (b.out >= 0 || !b.ground) continue;
    const i = tileAt(T, b.x, b.z, 0.09);
    if (i < 0 || T[i].state !== 0) continue;
    T[i].camp += STEP * 1.6;
    if (T[i].camp > stay && firm > 2) {
      warn(m, i, ev);
      firm--;
    }
  }
}
__name(tiles, "tiles");
function meet(m, ev) {
  const B = m.bodies, R = MOVE.radius * 2;
  for (let p = 0; p < B.length; p++) for (let q = p + 1; q < B.length; q++) {
    const a = B[p], b = B[q];
    if (a.out >= 0 || b.out >= 0) continue;
    const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
    if (Math.abs(dy) > 0.95) continue;
    const d = Math.hypot(dx, dz);
    if (d >= R) continue;
    const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
    const top = dy < -0.45 && a.vy < -1.5 ? [a, b, p, q] : dy > 0.45 && b.vy < -1.5 ? [b, a, q, p] : null;
    if (top) {
      const [u, v, i, j] = top, s = u === a ? 1 : -1;
      u.vy = BUMP.stomp;
      u.ground = false;
      v.stun = BUMP.stun;
      v.vx += nx * s * 2.4;
      v.vz += nz * s * 2.4;
      ev.push({ t: "stomp", p: i, q: j });
      continue;
    }
    const push = (R - d) / 2;
    a.x -= nx * push;
    a.z -= nz * push;
    b.x += nx * push;
    b.z += nz * push;
    const close = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (close < 0.6) continue;
    const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), hard = Math.min(BUMP.most, Math.max(BUMP.least, close * BUMP.push)), ka = Math.max(0.15, vb) / (Math.max(0.15, va) + Math.max(0.15, vb));
    a.vx -= nx * hard * ka;
    a.vz -= nz * hard * ka;
    b.vx += nx * hard * (1 - ka);
    b.vz += nz * hard * (1 - ka);
    if (hard > 3) {
      if (ka > 0.35) a.stun = Math.max(a.stun, 0.16);
      if (ka < 0.65) b.stun = Math.max(b.stun, 0.16);
    }
    ev.push({ t: "bump", p, q, hard });
  }
}
__name(meet, "meet");
function step(m, inputs) {
  const ev = [];
  if (m.over) return ev;
  m.tick++;
  const t = clock(m), ph = phaseAt(t);
  if (ph !== m.phase) {
    m.phase = ph;
    ev.push({ t: "phase", phase: ph });
  }
  tiles(m, ev);
  m.bodies.forEach((b, p) => {
    if (b.out >= 0) return;
    const s = walk(b, inputs[p] ?? IDLE, m.tiles, t < TIME.go);
    if (s) ev.push({ t: s, p });
  });
  meet(m, ev);
  m.bodies.forEach((b, p) => {
    if (b.out < 0 && b.y < ABYSS) {
      b.out = m.tick;
      ev.push({ t: "out", p });
    }
  });
  const left = m.bodies.filter((b) => b.out < 0).length;
  if (t >= TIME.end || left === 0 || left === 1 && m.bodies.length > 1) {
    m.over = true;
    m.phase = "over";
    ev.push({ t: "end" });
  }
  return ev;
}
__name(step, "step");
var lasted = /* @__PURE__ */ __name((m) => m.bodies.map((b) => b.out < 0 ? m.tick + 1 : b.out), "lasted");

// ../src/platform/bots.ts
var mind = /* @__PURE__ */ __name((skill, seed) => ({ skill, goal: -1, think: 0, seed: seed | 0 || 1, hop: 0, seen: [] }), "mind");
var r = /* @__PURE__ */ __name((m) => {
  m.seed = Math.imul(m.seed ^ m.seed >>> 15, 739982445) + 2654435769 | 0;
  return ((m.seed ^ m.seed >>> 13) >>> 0) / 4294967296;
}, "r");
function steer(m, p, me) {
  const b = m.bodies[p], T = m.tiles, t = clock(m), none = { x: 0, z: 0, jump: false };
  if (b.out >= 0 || t < TIME.go) return none;
  const react = (0.62 - 0.4 * me.skill) / STEP, bad = /* @__PURE__ */ __name((i) => T[i].state === 2 || T[i].state === 1 && m.tick - T[i].from > react, "bad"), here = tileAt(T, b.x, b.z, 0.12);
  me.think -= STEP;
  const g = me.goal;
  if (b.ground && (me.think <= 0 || g < 0 || bad(g) || here === g && (here < 0 || bad(here)))) {
    me.think = 0.5 + r(me) * (1.5 - me.skill * 0.5);
    let best = -1, v = -Infinity;
    for (let i = 0; i < T.length; i++) {
      if (bad(i)) continue;
      const q2 = T[i], d2 = Math.hypot(q2.x - b.x, q2.z - b.z);
      if (d2 > TILE.r * 7) continue;
      let near = 0, mates = 0;
      for (let j = 0; j < T.length; j++) if (j !== i && !bad(j) && T[j].state === 0 && Math.hypot(T[j].x - q2.x, T[j].z - q2.z) < TILE.r * 1.9) near++;
      m.bodies.forEach((o, k) => {
        if (k !== p && o.out < 0 && Math.hypot(o.x - q2.x, o.z - q2.z) < 2.6) mates++;
      });
      const s2 = near * (0.5 + me.skill * 0.7) - d2 * 0.42 - (T[i].state === 1 ? 6 : 0) - mates * (0.9 - r(me) * 1.5) - T[i].camp * 1.1 + r(me) * (3.4 - 2 * me.skill) - (d2 > 3.4 && !path(m, b.x, b.z, q2.x, q2.z) ? 5 : 0);
      if (s2 > v) {
        v = s2;
        best = i;
      }
    }
    me.goal = best;
  }
  if (me.goal < 0) return none;
  const q = T[me.goal];
  let x = q.x - b.x, z = q.z - b.z;
  const d = Math.hypot(x, z);
  if (d < 0.35 && b.ground) return none;
  x /= d || 1;
  z /= d || 1;
  const look = 0.5 + (me.skill - 0.5) * 0.25 + Math.sin(m.tick * 0.021 + p * 3 + me.skill * 9) * (1 - me.skill) * 0.34, ax = b.x + x * look, az = b.z + z * look, a = tileAt(T, ax, az, 0.02);
  let jump = false;
  me.hop -= STEP;
  if (b.ground && me.hop <= 0) {
    if (a < 0 && d > 0.8) jump = true;
    else if (a >= 0 && T[a].y > b.y + MOVE.step) jump = true;
    else if (here >= 0 && bad(here) && T[here].at - m.tick < 12) jump = true;
    else if (r(me) < 35e-4) jump = true;
    if (jump) me.hop = 0.18;
  }
  const wob = (1 - me.skill) * 0.28 * Math.sin(t * 2.3 + p * 2), c = Math.cos(wob), s = Math.sin(wob);
  return { x: x * c - z * s, z: x * s + z * c, jump };
}
__name(steer, "steer");
function path(m, x, z, X, Z) {
  const d = Math.hypot(X - x, Z - z), n = Math.ceil(d / 0.5);
  let gap = 0;
  for (let i = 1; i < n; i++) {
    if (tileAt(m.tiles, x + (X - x) * i / n, z + (Z - z) * i / n) < 0) {
      gap += d / n;
      if (gap > 3) return false;
    } else gap = 0;
  }
  return true;
}
__name(path, "path");

// ../src/platform/wire.ts
var VERSION = 1;
var SHOW = 3;
var LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
var CODE = 4;
var isCode = /* @__PURE__ */ __name((x) => x.length === CODE && [...x].every((c) => LETTERS.includes(c)), "isCode");
function readHands(b) {
  if (b.byteLength < 9) return null;
  const v = new DataView(b), n = v.getUint8(5);
  if (v.getUint8(0) !== 1 || n < 1 || n > 12 || b.byteLength !== 6 + n * 3) return null;
  return { seq: v.getUint32(1), L: Array.from({ length: n }, (_, i) => round({ x: v.getInt8(6 + i * 3) / 127, z: v.getInt8(7 + i * 3) / 127, jump: v.getUint8(8 + i * 3) === 1 })) };
}
__name(readHands, "readHands");
var round = /* @__PURE__ */ __name((i) => {
  const x = Math.round(i.x * 127) / 127, z = Math.round(i.z * 127) / 127, d = Math.hypot(x, z);
  return d > 1 ? { x: x / d, z: z / d, jump: i.jump } : { x, z, jump: i.jump };
}, "round");
var F = ["x", "y", "z", "vx", "vy", "vz", "yaw", "coyote", "buffer", "stun"];
var SIZE = F.length * 4 + 7;
function packShow(m, ack) {
  const b = new ArrayBuffer(10 + m.bodies.length * SIZE), v = new DataView(b);
  v.setUint8(0, 2);
  v.setUint32(1, m.tick);
  v.setUint32(5, ack);
  v.setUint8(9, m.bodies.length);
  m.bodies.forEach((o, i) => {
    const at = 10 + i * SIZE;
    F.forEach((k, n) => v.setFloat32(at + n * 4, o[k]));
    v.setInt32(at + 40, o.out);
    v.setUint8(at + 44, o.ground ? 1 : 0);
    v.setUint16(at + 45, o.jumps & 65535);
  });
  return b;
}
__name(packShow, "packShow");

// ../src/platform/room.ts
var text = /* @__PURE__ */ __name((x, n) => typeof x === "string" ? [...x.replace(/[\u0000-\u001f\u007f<>]/g, "").trim()].slice(0, n).join("") : "", "text");
var Room = class {
  static {
    __name(this, "Room");
  }
  seats = [];
  match = null;
  field = [];
  minds = [];
  t0 = 0;
  nextId = 1;
  code;
  news = [];
  constructor(code2) {
    this.code = code2;
  }
  /** somebody is connected; away = their line is gone but the match goes on */
  get here() {
    return this.seats.filter((s) => s.line).length;
  }
  get playing() {
    return !!this.match && !this.match.over;
  }
  /** After a sleep: the lines are still there, everything else has to be put back */
  wake(L) {
    L.sort((a, b) => a.kept.id - b.kept.id);
    for (const { line, kept } of L) {
      this.seats.push({ ...kept, line, wait: [], ack: 0, last: IDLE });
      this.nextId = Math.max(this.nextId, kept.id + 1);
    }
    this.heir();
  }
  enter(line, x, opening) {
    const no = /* @__PURE__ */ __name((why) => {
      this.say(line, { t: "no", why });
      line.close();
      return null;
    }, "no");
    if (x.t !== "hi" || x.v !== VERSION) return no("old");
    const key = text(x.key, 40);
    if (key.length < 8) return no("old");
    let s = this.seats.find((q) => q.key === key);
    if (s) {
      if (s.line && s.line !== line) {
        const old = s.line;
        s.line = null;
        old.close();
      }
      s.line = line;
      s.away = false;
      s.wait = [];
      s.ack = 0;
      s.last = IDLE;
    } else {
      if (!this.seats.length && !opening) return no("none");
      if (this.seats.length >= SEATS) return no("full");
      s = { id: this.nextId++, name: text(x.name, 12), look: readLook(x.look) ?? PRESETS[this.seats.length % 4], key, host: false, line, wait: [], ack: 0, last: IDLE };
      this.seats.push(s);
    }
    this.heir();
    this.tell();
    if (this.playing) {
      const me = this.field.findIndex((f) => f.member === s.id);
      if (me >= 0) this.go(s, me);
    }
    return { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host };
  }
  /** what has to be remembered about somebody while the room sleeps */
  kept(line) {
    const s = this.seats.find((q) => q.line === line);
    return s ? { id: s.id, name: s.name, look: s.look, key: s.key, host: s.host } : null;
  }
  leave(line) {
    const s = this.seats.find((q) => q.line === line);
    if (!s) return;
    s.line = null;
    if (this.playing && this.field.some((f) => f.member === s.id)) s.away = true;
    else this.seats = this.seats.filter((q) => q !== s);
    this.heir();
    this.tell();
  }
  /** What a device says. now = milliseconds */
  hear(line, x, now) {
    const s = this.seats.find((q) => q.line === line);
    if (!s) return;
    if (typeof x !== "string") {
      const p = readHands(x);
      if (!p || !this.playing) return;
      for (const [n, i] of p.L.entries()) {
        const seq = p.seq + n;
        if (seq > Math.max(s.ack, s.wait.at(-1)?.seq ?? 0) && seq < s.ack + 600) s.wait.push({ seq, i });
      }
      while (s.wait.length > 24) {
        const a = s.wait.shift();
        s.ack = a.seq;
        if (a.i.jump && s.wait.length) s.wait[0].i = { ...s.wait[0].i, jump: true };
      }
      return;
    }
    let j;
    try {
      j = JSON.parse(x);
    } catch {
      return;
    }
    if (!j || typeof j !== "object") return;
    if (j.t === "ping") this.say(line, { t: "pong", at: Number(j.at) || 0 });
    else if (j.t === "start" && s.host && !this.playing) this.start(!!j.bots, now);
  }
  start(bots, now) {
    const people = this.seats.filter((s) => s.line);
    if (!people.length) return;
    if (!bots && people.length < 2) bots = true;
    this.field = people.map((s) => ({ name: s.name, look: s.look, human: true, member: s.id }));
    if (bots) for (const look of PRESETS) {
      if (this.field.length >= SEATS) break;
      if (!this.field.some((f) => f.look.split(/[#@]/)[0] === look)) this.field.push({ name: "", look, human: false, member: 0 });
    }
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
    this.match = create(this.field.length, seed);
    this.minds = this.field.map((f, i) => mind(0.34 + (seed >>> i * 3) % 5 * 0.08, seed + i * 977 + (f.human ? 5 : 0)));
    this.t0 = now;
    this.news = [];
    for (const s of this.seats) {
      s.wait = [];
      s.ack = 0;
      s.last = IDLE;
    }
    this.tell();
    this.field.forEach((f, i) => {
      const s = this.seats.find((q) => q.id === f.member);
      if (s) this.go(s, i);
    });
  }
  go(s, me) {
    const m = this.match;
    if (s.line) this.say(s.line, { t: "go", field: this.field, me, tiles: m.tiles.flatMap((t, i) => t.state ? [[i, t.from, t.at]] : []), outs: m.bodies.map((b) => b.out) });
    if (s.line) s.line.send(packShow(m, s.ack));
  }
  /** Brings the match up to now. Called about twenty times a second. false = nothing to do any more */
  run(now) {
    const m = this.match;
    if (!m || m.over) return false;
    const due = Math.floor((now - this.t0) / 1e3 * HZ);
    let n = 0;
    while (m.tick < due && !m.over && n++ < HZ * 3) {
      const H = this.field.map((f, p) => {
        const s = f.human ? this.seats.find((q) => q.id === f.member) : void 0;
        if (!s || !s.line) return steer(m, p, this.minds[p]);
        if (s.wait.length > 12) {
          const a = s.wait.shift();
          s.ack = a.seq;
          if (a.i.jump) s.wait[0].i = { ...s.wait[0].i, jump: true };
        }
        const w = s.wait.shift();
        if (!w) return { ...s.last, jump: false };
        s.ack = w.seq;
        s.last = w.i;
        return w.i;
      });
      for (const e of step(m, H)) this.news.push(e.t === "warn" ? { ...e, at: m.tiles[e.i].at } : e);
    }
    if (m.tick < due - HZ) this.t0 = now - m.tick / HZ * 1e3;
    const ev = this.news.length ? JSON.stringify({ t: "ev", L: this.news }) : null;
    this.news = [];
    for (const s of this.seats) {
      if (!s.line || !this.field.some((f) => f.member === s.id)) continue;
      if (ev) this.put(s.line, ev);
      this.put(s.line, packShow(m, s.ack));
      if (m.over) this.say(s.line, { t: "end", lasted: lasted(m) });
    }
    if (m.over) {
      this.seats = this.seats.filter((s) => s.line);
      this.seats.forEach((s) => s.away = false);
      this.heir();
      this.tell();
      return false;
    }
    return true;
  }
  heir() {
    const L = this.seats;
    if (!L.some((s) => s.host && s.line)) {
      L.forEach((s) => s.host = false);
      const n = L.find((s) => s.line);
      if (n) n.host = true;
    }
  }
  tell() {
    const members = this.seats.map(({ id, name, look, host, away }) => ({ id, name, look, host, away }));
    for (const s of this.seats) if (s.line) this.say(s.line, { t: "room", code: this.code, me: s.id, members, playing: this.playing });
  }
  put(l, x) {
    try {
      l.send(x);
    } catch {
    }
  }
  say(l, x) {
    this.put(l, JSON.stringify(x));
  }
};
var PULSE = SHOW / HZ * 1e3;

// worker.ts
var HOME = /^https:\/\/(hot-spot-hunt(-[a-z0-9-]+-praveq)?\.vercel\.app)$|^http:\/\/localhost(:\d+)?$/;
var code = /* @__PURE__ */ __name(() => [...crypto.getRandomValues(new Uint8Array(CODE))].map((n) => LETTERS[n % LETTERS.length]).join(""), "code");
var worker_default = {
  async fetch(q, env) {
    const u = new URL(q.url), [, what, name = ""] = u.pathname.split("/");
    if (what === "") return new Response("PLATFORM SURVIVAL: rooms are open.\n");
    if (q.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket\n", { status: 426 });
    if (!HOME.test(q.headers.get("Origin") ?? "")) return new Response("Not from here\n", { status: 403 });
    if (what === "join" && isCode(name)) return env.ROOMS.getByName(name).fetch(q);
    if (what === "new") {
      for (let i = 0; i < 5; i++) {
        const c = code(), r2 = env.ROOMS.getByName(c);
        if (await r2.free()) return r2.fetch(new Request(new URL(`/new/${c}`, u), q));
      }
      return new Response("No free room\n", { status: 503 });
    }
    return new Response("Not found\n", { status: 404 });
  }
};
var IslandRoom = class extends DurableObject {
  static {
    __name(this, "IslandRoom");
  }
  room = null;
  lines = /* @__PURE__ */ new Map();
  beat = null;
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("still here?", "yes"));
    const L = ctx.getWebSockets().flatMap((ws2) => {
      const k = ws2.deserializeAttachment();
      return k ? [{ ws: ws2, ...k }] : [];
    });
    if (L.length) {
      this.room = new Room(L[0].code);
      this.room.wake(L.flatMap((x) => x.kept ? [{ line: this.line(x.ws), kept: x.kept }] : []));
      for (const x of L) if (x.playing) {
        ws(x.ws, { t: "no", why: "lost" });
      }
    }
  }
  line(w) {
    let l = this.lines.get(w);
    if (!l) this.lines.set(w, l = { send: /* @__PURE__ */ __name((x) => w.send(x), "send"), close: /* @__PURE__ */ __name(() => {
      try {
        w.close(1e3, "bye");
      } catch {
      }
    }, "close") });
    return l;
  }
  /** nobody is in this room */
  free() {
    return !this.ctx.getWebSockets().length;
  }
  async fetch(q) {
    const [, what, name] = new URL(q.url).pathname.split("/");
    if (this.ctx.getWebSockets().length > 8) return new Response("Full\n", { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ code: name, opening: what === "new" });
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(w, x) {
    if ((typeof x === "string" ? x.length : x.byteLength) > 600) {
      w.close(1009, "too long");
      return;
    }
    const k = w.deserializeAttachment();
    this.room ??= new Room(k.code);
    const r2 = this.room, l = this.line(w);
    if (!k.kept) {
      let j;
      try {
        j = JSON.parse(String(x));
      } catch {
        w.close(1003, "?");
        return;
      }
      r2.enter(l, j, !!k.opening);
      this.save();
    } else {
      r2.hear(l, x, Date.now());
      if (r2.playing && !this.beat) this.wind();
    }
  }
  /** Who sits where is written on the lines, because a sleeping room forgets everything else */
  save(playing = !!this.room?.playing) {
    for (const [w, l] of this.lines) {
      const kept = this.room?.kept(l);
      if (kept) try {
        w.serializeAttachment({ code: this.room.code, kept, playing });
      } catch {
      }
    }
  }
  wind() {
    this.save(true);
    this.beat = setInterval(() => {
      const r2 = this.room;
      if (r2 && r2.here && r2.run(Date.now())) return;
      clearInterval(this.beat);
      this.beat = null;
      if (r2 && !r2.here) this.room = null;
      this.save(false);
    }, PULSE);
  }
  webSocketClose(w) {
    try {
      w.close(1e3, "bye");
    } catch {
    }
    const l = this.lines.get(w);
    this.lines.delete(w);
    if (l && this.room) {
      this.room.leave(l);
      if (!this.room.here) this.room = null;
      else this.save();
    }
  }
  webSocketError(w) {
    this.webSocketClose(w);
  }
};
var ws = /* @__PURE__ */ __name((w, x) => {
  try {
    w.send(JSON.stringify(x));
  } catch {
  }
}, "ws");

// ../../../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-81L0ae/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-81L0ae/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  IslandRoom,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
