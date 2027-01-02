/* Every character of the game. A character is a whole figure; there is nothing to put together. Each one is modelled in view/cast.ts.
   There are two kinds. A humanoid has the shape of a person: a skin color and an outfit color. A creature has a body of its own and wears nothing: one body color. */
export const KINDS = [{ id: "humanoid", name: "Humanoid" }, { id: "creature", name: "Creature" }] as const;
/** Where the ids come from. Saved avatars know a character as "set.name", so these names stay although nobody sees the sets any more. */
export const SETS = [
  { id: "human", list: ["Explorer", "Pilot", "Chef", "Scientist", "Doctor", "Sprinter", "Soccer Player", "Baseball Player", "Basketball Player", "Tennis Player", "Swimmer", "Boxer", "Judoka", "Skier", "Golfer", "Police Officer", "Firefighter", "Teacher", "Astronaut", "Detective", "Pirate", "Samurai", "Knight", "King", "Queen", "Cowboy", "Ninja"] },
  { id: "fantasy", list: ["Dragon", "Witch", "Wizard", "Fairy", "Elf", "Knight", "Goblin", "Orc", "Dwarf", "Mermaid", "Sorcerer", "Necromancer", "Warlock", "Paladin", "Archer", "Bard", "Alchemist", "Gnome", "Troll", "Ogre", "Pixie", "Dryad", "Genie", "Djinn", "Shapeshifter", "Dark Elf", "Fairy Queen", "Enchanted Armor"] },
  { id: "animal", list: ["Cat", "Dog", "Fox", "Bear", "Rabbit", "Penguin", "Shark", "Crocodile", "Monkey", "Owl", "Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Wolf", "Deer", "Panda", "Koala", "Kangaroo", "Gorilla", "Sloth", "Raccoon", "Squirrel", "Hedgehog", "Bat", "Duck", "Chicken", "Pig", "Cow", "Horse", "Sheep", "Frog", "Snake", "Eagle", "Peacock", "Flamingo", "Dolphin"] },
  { id: "monster", list: ["Ghost", "Zombie", "Vampire", "Demon", "Slime", "Skeleton", "Frankenstein", "Mummy", "Werewolf", "Blob", "Cyclops", "Mimic", "Headless Horseman", "Banshee", "Reaper", "Gargoyle", "Tentacle Monster", "Eyeball Monster", "Pumpkin Monster", "Swamp Monster", "Shadow Creature", "Lava Monster", "Ice Monster", "Mushroom Monster", "Mutant Beast", "Spider Monster", "Living Doll", "Scarecrow", "Plague Doctor", "Cursed Knight", "Three-Headed Monster", "Sludge Monster"] },
  { id: "scifi", list: ["Robot", "Alien", "Android", "Cyborg", "Astronaut", "Space Creature", "Mutant", "Alien Insect", "Space Ranger", "Space Pirate", "Alien Captain", "Robot Soldier", "Battle Droid", "Mech Pilot", "Hologram", "AI Core", "Space Explorer", "Time Traveler", "Galactic Emperor", "Mad Scientist", "Space Jellyfish", "Plasma Creature", "Cyber Ninja", "Space Bounty Hunter", "Robot Butler", "Alien Warrior", "Space Engineer", "UFO Being", "Clone", "Galactic Police", "Intergalactic Merchant"] },
  { id: "mythical", list: ["Phoenix", "Unicorn", "Griffin", "Centaur", "Pegasus", "Kitsune", "Hydra", "Cerberus", "Minotaur", "Sphinx", "Basilisk", "Kraken", "Leviathan", "Chimera", "Manticore", "Wyvern", "Roc", "Hippogriff", "Kelpie", "Selkie", "Baku", "Kappa", "Tengu", "Oni", "Yeti", "Bigfoot", "Naga", "Qilin", "Kirin", "Fafnir", "Fenrir", "Jormungandr", "Thunderbird", "Harpy", "Satyr", "Gorgon"] },
] as const;
/** The colors of skin, outfit and body, in the order of the 4 x 4 palette */
export const COLORS = [["red", "Red", "#EF5350"], ["orange", "Orange", "#FF8A3D"], ["yellow", "Yellow", "#FFD447"], ["lime", "Lime", "#A8D94D"], ["green", "Green", "#43B978"], ["cyan", "Cyan", "#36C6C9"], ["blue", "Blue", "#438BE8"], ["navy", "Navy", "#4557A5"], ["purple", "Purple", "#9564D8"], ["pink", "Pink", "#F17EAD"], ["magenta", "Magenta", "#D94E9B"], ["brown", "Brown", "#986747"], ["cream", "Cream", "#F2DCC0"], ["white", "White", "#F4F4F0"], ["gray", "Gray", "#9299A3"], ["black", "Black", "#30343B"]].map(([id, name, hex]) => ({ id, name, hex }));
export type Part = "skin" | "outfit" | "body"; export type Paint = Partial<Record<Part, string>>;
/** The id of a character and behind a # its colors, if any were chosen: "human.pilot-m#brown.blue" (skin, then outfit; either may be empty), "animal.fox#blue" (body). This is all that is saved. */
export type Look = string;
export type Sex = "m" | "f";
export interface Character { id: Look; kind: 0 | 1; name: string; /** only people */ sex?: Sex }
const CREATURES = new Set("fantasy.dragon animal.cat animal.dog animal.fox animal.bear animal.rabbit animal.penguin animal.shark animal.crocodile animal.monkey animal.owl animal.lion animal.tiger animal.elephant animal.giraffe animal.zebra animal.wolf animal.deer animal.panda animal.koala animal.kangaroo animal.gorilla animal.sloth animal.raccoon animal.squirrel animal.hedgehog animal.bat animal.duck animal.chicken animal.pig animal.cow animal.horse animal.sheep animal.frog animal.snake animal.eagle animal.peacock animal.flamingo animal.dolphin monster.ghost monster.slime monster.blob monster.mimic monster.gargoyle monster.tentacle-monster monster.eyeball-monster monster.swamp-monster monster.shadow-creature monster.lava-monster monster.ice-monster monster.mutant-beast monster.spider-monster monster.three-headed-monster monster.sludge-monster scifi.space-creature scifi.alien-insect scifi.ai-core scifi.space-jellyfish scifi.plasma-creature mythical.phoenix mythical.unicorn mythical.griffin mythical.pegasus mythical.hydra mythical.cerberus mythical.basilisk mythical.kraken mythical.leviathan mythical.chimera mythical.manticore mythical.wyvern mythical.roc mythical.hippogriff mythical.kelpie mythical.baku mythical.kappa mythical.yeti mythical.bigfoot mythical.qilin mythical.kirin mythical.fafnir mythical.fenrir mythical.jormungandr mythical.thunderbird".split(" "));
const ROYAL: Record<string, Sex> = { King: "m", Queen: "f" };
/** Two pairs had the same name as long as they stood in different groups */
const CALLED: Record<string, string> = { "fantasy.knight": "Dark Knight", "scifi.astronaut": "Star Pilot" };
/** Every job exists as a man and as a woman. The king and the queen are such a pair themselves. */
export const CHARACTERS: Character[] = SETS.flatMap((g, set) => g.list.flatMap((name): Character[] => { const id = `${g.id}.${name.toLowerCase().replace(/ /g, "-")}`; if (set) return [{ id, kind: CREATURES.has(id) ? 1 : 0, name: CALLED[id] ?? name }]; if (ROYAL[name]) return [{ id, kind: 0, name, sex: ROYAL[name] }]; return [{ id: id + "-m", kind: 0, name, sex: "m" }, { id: id + "-f", kind: 0, name: name === "Cowboy" ? "Cowgirl" : name, sex: "f" }]; }));
const BY = new Map(CHARACTERS.map((c) => [c.id, c]));
/** the character without its colors; the colors; and both together */
export const plain = (l: Look): Look => l.split(/[#@]/)[0];
export const character = (l: Look) => BY.get(plain(l)) ?? CHARACTERS[0];
const known = (c?: string) => (c && COLORS.some((x) => x.id === c) ? c : undefined);
export const paintOf = (l: Look): Paint => { const [a, b] = (l.split("#")[1] ?? "").split(".").map(known); return character(l).kind ? { body: a } : { skin: a, outfit: b }; };
export const paintLook = (l: Look, p: Paint): Look => { const id = plain(l), c = character(id).kind ? (p.body ?? "") : `${p.skin ?? ""}.${p.outfit ?? ""}`; return c.length > (character(id).kind ? 0 : 1) ? `${id}#${c}` : id; };
export const hexOf = (c?: string) => COLORS.find((x) => x.id === c)?.hex;
/** The same job as the other sex */
export const partner = (l: Look): Look => { const id = plain(l); return paintLook(id === "human.king" ? "human.queen" : id === "human.queen" ? "human.king" : id.replace(/-[mf]$/, (x) => (x === "-m" ? "-f" : "-m")), paintOf(l)); };
/** Who the four seats are until somebody chooses */
export const PRESETS: Look[] = ["human.explorer-f", "scifi.robot", "fantasy.wizard", "animal.fox"];
/** What the computer wears instead when somebody has chosen its character, so no two on the board look the same */
export const SPARES: Look[] = ["human.pirate-m", "scifi.alien", "mythical.unicorn", "animal.bear"];
const exists = (x: string): Look | undefined => (x === "human.athlete" ? "human.sprinter-m" : BY.has(x) ? x : BY.has(x + "-m") ? x + (FIRST.has(x) ? "-f" : "-m") : undefined);
/** For a few hours there was one color for everybody ("animal.fox@blue"). On these it was the skin, on all other humanoids the clothes. */
const BARE = new Set("fantasy.goblin fantasy.orc fantasy.troll fantasy.ogre fantasy.genie fantasy.djinn monster.zombie monster.demon monster.skeleton monster.werewolf monster.cyclops monster.pumpkin-monster scifi.alien scifi.mutant scifi.hologram scifi.alien-warrior mythical.kitsune mythical.minotaur mythical.sphinx mythical.oni mythical.gorgon".split(" "));
/** Anything that is no character (also an avatar of an earlier version) gives nothing, and the seat plays as it is. A color nobody knows is left out; the character stays. */
export const readLook = (x: unknown): Look | undefined => { if (typeof x !== "string") return undefined; const id = exists(plain(x)); if (!id) return undefined; const old = known(x.split("@")[1]); return paintLook(id, old ? (character(id).kind ? { body: old } : BARE.has(id) ? { skin: old } : { outfit: old }) : paintOf(id + "#" + (x.split("#")[1] ?? ""))); };
/** People chosen before there were two of each: these were women */
const FIRST = new Set(["explorer", "doctor", "police-officer", "teacher", "astronaut"].map((k) => "human." + k));
