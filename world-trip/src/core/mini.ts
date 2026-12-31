/* 50 mini-games as data. One of them follows every round. The engine named here plays it (src/mini/engines.ts); this file knows the rules, the
   winner and how a computer traveler scores, so a server could run it. To add a game: one line in MINIS, with an engine that exists. */
export type Pair = [en: string, ja: string];
export type Cat = "reflex" | "memory" | "quiz" | "luck" | "social" | "drawing" | "timing";
export type Engine = "redlight" | "signal" | "targets" | "quiz" | "dodge" | "order" | "gonogo" | "cells" | "changed" | "recall" | "sequence" | "where" | "slider" | "scramble" | "picks" | "bomb" | "dice" | "draw" | "pixel" | "clock" | "bar" | "hunt" | "shells" | "race" | "boxes";
/** pt: points. ms: time. off: time off the mark. dev: distance off the mark. */
export type Unit = "pt" | "ms" | "off" | "dev";
type Rand = () => number;
export interface Mini { no: number; id: string; name: Pair; cat: Cat; engine: Engine; /** longest playing time in seconds */ sec: number; rule: Pair; unit: Unit; better: "high" | "low"; /** what a weak and a strong computer traveler scores; games of chance are really played instead */ cpu: [number, number] | ((r: Rand) => number); first?: true; arg?: Record<string, unknown> }
export const CAT: Record<Cat, Pair> = { reflex: ["Reflex", "反射神経"], memory: ["Memory", "記憶"], quiz: ["Quiz", "クイズ"], luck: ["Luck", "運"], social: ["Mind games", "かけひき"], drawing: ["Drawing", "お絵かき"], timing: ["Timing", "タイミング"] };
export const WINS: Record<Unit, Pair> = { pt: ["Most points win.", "得点が高い人の勝ち。"], ms: ["The fastest wins.", "いちばん速い人の勝ち。"], off: ["The smallest time difference wins.", "時間のズレが小さい人の勝ち。"], dev: ["The smallest difference wins.", "ズレが小さい人の勝ち。"] };

/* ---- games of picking: people and computer play by exactly the same chances ---- */
export interface Option { label: Pair; note: Pair; play: (r: Rand) => { pts: number; text: Pair } }
export interface Ask { ask: Pair; options: Option[]; /** the option with the best odds, for a clever computer traveler */ best?: number }
export interface Picks { rounds: number; ask: (r: Rand, i: number, last: number) => Ask }
const pc = (p: number) => `${Math.round(p * 1000) / 10}%`, pts = (n: number): Pair => [`${n > 0 ? "+" : ""}${n} pt`, `${n > 0 ? "+" : ""}${n}点`], shuffle = <T,>(a: readonly T[], r: Rand): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; } return b; };
/** A chance to win: p, points, else nothing (or `miss`) */
const bet = (label: Pair, p: number, n: number, miss = 0): Option => ({ label, note: [`${pc(p)}: +${n}${p < 1 ? `, else ${miss}` : ""}`, `${pc(p)}で+${n}点${p < 1 ? `、外れ${miss}点` : ""}`], play: (r) => { const n2 = r() < p ? n : miss; return { pts: n2, text: pts(n2) }; } });
const others = (r: Rand, w: number[]) => [0, 1, 2].map(() => { let x = r(), k = 0; while (k < w.length - 1 && x >= w[k]) x -= w[k++]; return k; });
const THEMES: Pair[][] = [[["Beach", "海"], ["Mountains", "山"], ["City", "街"]], [["Tea", "お茶"], ["Coffee", "コーヒー"], ["Juice", "ジュース"]], [["Cat", "ネコ"], ["Dog", "イヌ"], ["Rabbit", "ウサギ"]], [["Spring", "春"], ["Summer", "夏"], ["Winter", "冬"]], [["Pizza", "ピザ"], ["Sushi", "すし"], ["Curry", "カレー"]]];
const COLORS: Pair[] = [["Red", "赤"], ["Blue", "青"], ["Green", "緑"], ["Yellow", "黄"]];
export const PICKS: Record<string, Picks> = {
  roulette: { rounds: 3, ask: () => ({ ask: ["Where do you place your chip?", "どこに賭ける？"], options: [bet(["Red", "赤"], 0.5, 4), bet(["Dozen", "12個の数字"], 1 / 3, 6), bet(["Corner", "4個の数字"], 0.1, 20)] }) },
  safe_risk: { rounds: 3, ask: () => ({ ask: ["Safe or risky?", "安全？それとも勝負？"], options: [bet(["Safe", "安全"], 1, 3), bet(["Risk", "勝負"], 0.5, 7), bet(["Big risk", "大勝負"], 0.2, 17)] }) },
  bluff_master: { rounds: 5, ask: (r) => { const lie = [0.2, 0.35, 0.65, 0.8][Math.floor(r() * 4)], n = 2 + Math.floor(r() * 9), q = (believe: boolean): Option => ({ label: believe ? ["Believe", "信じる"] : ["It's a lie", "うそだ"], note: ["", ""], play: (r) => { const lied = r() < lie, ok = lied !== believe; return { pts: ok ? 2 : 0, text: [`It was ${lied ? "a lie" : "true"}. ${ok ? "+2" : "0"}`, `${lied ? "うそ" : "本当"}でした。${ok ? "+2" : "0"}点`] }; } }); return { ask: [`"My card is a ${n}." This traveler lies ${pc(lie)} of the time.`, `「私のカードは${n}です」— この人がうそをつく確率は${pc(lie)}`], options: [q(true), q(false)], best: lie < 0.5 ? 0 : 1 }; } },
  same_wavelength: { rounds: 3, ask: (r) => { const T = shuffle(THEMES[Math.floor(r() * THEMES.length)], r), w = [0.5, 0.3, 0.2]; return { ask: ["Pick what the 3 others pick. +3 for each match.", "ほかの3人と同じものをえらぼう。1人一致ごとに+3点。"], options: T.map((label, i) => ({ label, note: [`each picks it with ${pc(w[i])}`, `1人がえらぶ確率 ${pc(w[i])}`] as Pair, play: (r: Rand) => { const n = others(r, w).filter((x) => x === i).length; return { pts: n * 3, text: [`${n} matched. +${n * 3}`, `${n}人一致。+${n * 3}点`] as Pair }; } })), best: 0 }; } },
  dont_match: { rounds: 3, ask: () => ({ ask: ["Pick what nobody else picks. The 3 others pick at random (25% each).", "だれともかぶらない色をえらぼう。ほかの3人はランダム（各25%）。"], options: COLORS.map((label, i) => ({ label, note: ["", ""] as Pair, play: (r: Rand) => { const n = others(r, [0.25, 0.25, 0.25, 0.25]).filter((x) => x === i).length; return { pts: n ? 0 : 5, text: (n ? [`${n} had the same. 0`, `${n}人とかぶった。0点`] : ["Only you! +5", "ひとりだけ！+5点"]) as Pair }; } })) }) },
  silent_auction: { rounds: 3, ask: (r) => { const v = 7 + Math.floor(r() * 4), B = [1, 2, 4, 6]; return { ask: [`A prize worth ${v}. The highest bid gets ${v} minus the bid. A tie gets nothing. The 3 others bid 1, 2, 4 or 6 (25% each).`, `${v}点の賞品。最高額の人が「${v}−入札額」を獲得、同額なら0点。ほかの3人は1・2・4・6のどれか（各25%）。`], options: B.map((b, i) => ({ label: [`Bid ${b}`, `${b}で入札`] as Pair, note: ["", ""] as Pair, play: (r: Rand) => { const top = Math.max(...others(r, [0.25, 0.25, 0.25, 0.25])), won = top < i, n = won ? v - b : 0; return { pts: n, text: (won ? [`You won it. +${n}`, `落札！+${n}点`] : [`Highest other bid: ${B[top]}. 0`, `ほかの最高額は${B[top]}。0点`]) as Pair }; } })), best: 3 }; } },
  trust_or_steal: { rounds: 4, ask: (_r, _i, last) => { const p = last === 1 ? 0.2 : 0.8, q = (steal: boolean): Option => ({ label: steal ? ["Steal", "裏切る"] : ["Trust", "協力する"], note: steal ? ["6 if they trust, 1 if both steal", "相手が協力なら6点、両方裏切りなら1点"] : ["4 if both trust, 0 if they steal", "両方協力なら4点、裏切られたら0点"], play: (r) => { const t = r() < p, n = steal ? (t ? 6 : 1) : t ? 4 : 0; return { pts: n, text: [`They ${t ? "trusted" : "stole"}. +${n}`, `相手は${t ? "協力" : "裏切り"}。+${n}点`] }; } }); return { ask: [`Your partner trusts you with ${pc(p)} this time. After a steal it drops to 20%, after trust it is 80%.`, `相手が協力する確率は今回${pc(p)}。裏切った次は20%、協力した次は80%になります。`], options: [q(false), q(true)] }; } },
};
/** A computer traveler plays the same rounds. It takes the best option a little more often than chance. */
export function playPicks(id: string, r: Rand) { const G = PICKS[id]; let sum = 0, last = -1; for (let i = 0; i < G.rounds; i++) { const a = G.ask(r, i, last), k = a.best !== undefined && r() < 0.4 ? a.best : Math.floor(r() * a.options.length); sum += a.options[k].play(r).pts; last = k; } return sum; }
/** Dice: the sum of two; the pair may be thrown again once. Bomb or gold: 9 tiles, 3 bombs; a bomb takes half of the gold. */
export const BOMB = { tiles: 9, bombs: 3, gold: 3 };
const two = (r: Rand) => 2 + Math.floor(r() * 6) + Math.floor(r() * 6);
const cpuDice = (r: Rand) => { const a = two(r); return a < 7 ? two(r) : a; };
const cpuBomb = (r: Rand) => { let tiles = BOMB.tiles, sum = 0; const stop = 2 + Math.floor(r() * 3); for (let i = 0; i < stop; i++) { if (r() < BOMB.bombs / tiles) return Math.floor(sum / 2); sum += BOMB.gold; tiles--; } return sum; };

/* Four games that used to be a single blind tap. Now a clever traveler gets more out of them; the computer plays by the same rules. */
/** Find a number between 1 and `max` with "higher" and "lower": the first try is worth 10, every further one 2 less */
export const HUNT = { max: 20, tries: 5, rounds: 2, pts: (n: number) => 12 - 2 * n };
const cpuHunt = (r: Rand) => { let sum = 0; for (let k = 0; k < HUNT.rounds; k++) { const x = 1 + Math.floor(r() * HUNT.max); let lo = 1, hi = HUNT.max; for (let n = 1; n <= HUNT.tries; n++) { const g = lo + Math.floor((hi - lo + 1) * (0.25 + r() * 0.5)); if (g === x) { sum += HUNT.pts(n); break; } if (g < x) lo = g + 1; else hi = g - 1; } } return sum; };
/** Boxes one after the other: keep this one, or open the next and lose it. The last one has to be kept. */
export const BOXES = { rounds: 3, open: 3, odds: [[0.5, 2], [0.3, 5], [0.2, 10]] as [number, number][] };
export const boxOf = (r: Rand) => { let x = r(), k = 0; while (k < 2 && x >= BOXES.odds[k][0]) x -= BOXES.odds[k++][0]; return BOXES.odds[k][1]; };
const cpuBoxes = (r: Rand) => { let sum = 0; for (let i = 0; i < BOXES.rounds; i++) { let v = boxOf(r); for (let k = 1; k < BOXES.open; k++) if (v < 5 || (v === 5 && r() < 0.3)) v = boxOf(r); else break; sum += v; } return sum; };
/** Three racers. They run a trial first; the speeds stay, luck adds a little in the race itself. */
export const RACE = { rounds: 3, first: 5, second: 2, luck: 0.16 };
export const racers = (r: Rand) => { const v = [1, 0.88, 0.76]; return shuffle(v, r); };
export const finish = (v: number[], r: Rand) => v.map((x) => x + (r() - 0.5) * 2 * RACE.luck);
const cpuRace = (r: Rand) => { let sum = 0; for (let i = 0; i < RACE.rounds; i++) { const v = racers(r), f = finish(v, r), seen = v.map((x) => x + (r() - 0.5) * 0.4), k = seen.indexOf(Math.max(...seen)), place = f.filter((x) => x > f[k]).length; sum += place === 0 ? RACE.first : place === 1 ? RACE.second : 0; } return sum; };

let no = 0;
const G = (cat: Cat, id: string, en: string, ja: string, engine: Engine, sec: number, unit: Unit, cpu: Mini["cpu"], ruleEn: string, ruleJa: string, arg?: Mini["arg"], first?: true): Mini => ({ no: ++no, id, name: [en, ja], cat, engine, sec, unit, better: unit === "pt" ? "high" : "low", cpu, rule: [ruleEn, ruleJa], arg, first });
const pick = (id: string) => (r: Rand) => playPicks(id, r);
export const MINIS: Mini[] = [
  G("reflex", "red_light_green_light", "RED LIGHT GREEN LIGHT", "だるまさんがころんだ", "redlight", 20, "pt", [45, 105], "Tap to run, tap again to stop. Run only while the light is green: on red you go back 15. Reach 100; seconds left count extra.", "タップで走る、もう一度タップで止まる。青の間だけ走ろう。赤で走ると15もどる。100でゴール、残り秒数はボーナス。", undefined, true),
  G("reflex", "first_touch", "FIRST TOUCH", "ファーストタッチ", "signal", 20, "ms", [620, 270], "Tap as soon as the panel turns green. 3 tries, the average counts. Too early costs 1 second.", "パネルが緑になったらすぐタップ。3回の平均タイム。早すぎると1秒のペナルティ。"),
  G("reflex", "whack_the_dot", "WHACK THE DOT", "ドットたたき", "targets", 15, "pt", [12, 26], "Tap as many dots as you can.", "出てくる丸をできるだけ多くタップ。", undefined, true),
  G("reflex", "color_panic", "COLOR PANIC", "カラーパニック", "quiz", 15, "pt", [5, 13], "Choose the color of the ink, not the word. A mistake costs 1.", "書かれた言葉ではなく、文字の「色」をえらぶ。まちがいは−1点。", { bank: "color" }),
  G("reflex", "quick_math", "QUICK MATH", "はやわざ計算", "quiz", 20, "pt", [5, 13], "Solve as many as you can. A mistake costs 1.", "できるだけ多く計算する。まちがいは−1点。", { bank: "math" }),
  G("reflex", "dodge_it", "DODGE IT", "よけろ！", "dodge", 20, "pt", [80, 190], "Tap or slide to change lanes and dodge the rocks. 10 points per second survived. It ends after 3 hits.", "タップかスライドで道を変え、岩をよける。1秒につき10点。3回当たると終了。"),
  G("reflex", "tap_the_number", "TAP THE NUMBER", "数字タッチ", "order", 30, "ms", [17000, 8500], "Tap 1 to 12 in order, as fast as you can.", "1から12まで順番に、できるだけ速くタップ。"),
  G("reflex", "fake_button", "FAKE BUTTON", "にせボタン", "gonogo", 15, "pt", [6, 11], "Tap the button only when it says TAP. A fake costs 1.", "「TAP」と書いてあるときだけ押す。にせものを押すと−1点。"),
  G("memory", "flash_memory", "FLASH MEMORY", "フラッシュメモリー", "cells", 30, "pt", [7, 14], "Some squares light up. Tap the same ones. 3 levels, 1 point for each right one.", "光ったマスをおぼえて、同じマスをタップ。全3問、正解1マスにつき1点。", { size: 4, levels: [4, 5, 6], show: 1400 }, true),
  G("memory", "what_changed", "WHAT CHANGED", "どこが変わった？", "changed", 30, "pt", [1, 4], "Look at the pictures. One of them changes. Tap it. 4 rounds.", "絵をおぼえよう。1つだけ変わるので、それをタップ。全4問。"),
  G("memory", "number_flash", "NUMBER FLASH", "ナンバーフラッシュ", "recall", 30, "pt", [4, 8], "A number is shown for a moment. Type it. It gets longer each time. The longest right one counts. One mistake is forgiven.", "一瞬だけ出る数字を入力。1けたずつ長くなる。正解できた最長のけた数が得点。1回だけやり直せる。", undefined, true),
  G("memory", "sound_memory", "SOUND MEMORY", "サウンドメモリー", "sequence", 30, "pt", [4, 8], "Repeat the tune. The pads also light up, so it works without sound. The longest right one counts. One mistake is forgiven.", "音の順番をまねする。光るので音なしでもOK。正解できた最長の長さが得点。1回だけやり直せる。", { pads: 4, sound: true, from: 3, pace: 420 }),
  G("memory", "memory_map", "MEMORY MAP", "メモリーマップ", "where", 30, "pt", [2, 6], "Remember where everything is. Then find each thing. 6 questions.", "どこに何があるかをおぼえて、聞かれたものの場所をタップ。全6問。"),
  G("memory", "odd_one_out", "ODD ONE OUT", "なかまはずれ", "quiz", 20, "pt", [6, 13], "Find the one that is different. A mistake costs 1.", "1つだけちがうものをタップ。まちがいは−1点。", { bank: "odd" }),
  G("memory", "sequence_master", "SEQUENCE MASTER", "順番マスター", "sequence", 30, "pt", [5, 9], "Repeat the order of the lights on 9 pads. The longest right one counts. One mistake is forgiven.", "9つのパネルが光った順番をまねする。正解できた最長の長さが得点。1回だけやり直せる。", { pads: 9, from: 4, pace: 300 }),
  G("quiz", "true_or_false", "TRUE OR FALSE", "○×クイズ", "quiz", 20, "pt", [3, 8], "True or false? A mistake costs 1.", "正しければ○、ちがえば×。まちがいは−1点。", { bank: "truth" }),
  G("quiz", "flag_race", "FLAG RACE", "国旗レース", "quiz", 20, "pt", [4, 10], "Whose flag is it? A mistake costs 1.", "どの国の国旗？まちがいは−1点。", { bank: "flag" }, true),
  G("quiz", "estimate_it", "ESTIMATE IT", "ぴったり予想", "slider", 30, "dev", [60, 18], "Set the slider to your best guess. 3 questions. The average distance in % counts.", "スライダーで数を予想。全3問、ズレ（%）の平均で勝負。", { bank: "estimate" }),
  G("quiz", "word_scramble", "WORD SCRAMBLE", "文字ならべ", "scramble", 30, "pt", [1, 4], "Tap the letters in the right order to spell a place on the map. 1 point per word.", "文字を正しい順にタップして、マップにある地名を作る。1語1点。"),
  G("quiz", "who_am_i", "WHO AM I", "わたしはだれ？", "quiz", 25, "pt", [2, 6], "Read the hint and choose the answer. A mistake costs 1.", "ヒントを読んで答えをえらぶ。まちがいは−1点。", { bank: "who" }),
  G("quiz", "odd_fact", "ODD FACT", "うそ見つけ", "quiz", 30, "pt", [1, 4], "Two facts are true, one is made up. Tap the false one. A mistake costs 1.", "2つは本当、1つはうそ。うそをタップ。まちがいは−1点。", { bank: "fact" }),
  G("quiz", "higher_or_lower", "HIGHER OR LOWER", "どっちが高い？", "quiz", 20, "pt", [4, 9], "Which one is taller? A mistake costs 1.", "高いのはどっち？まちがいは−1点。", { bank: "height" }),
  G("luck", "lucky_number", "LUCKY NUMBER", "ラッキーナンバー", "hunt", 30, "pt", cpuHunt, "Find the secret number from 1 to 20. You hear \"higher\" or \"lower\". The first try is worth 10, every further one 2 less. 2 numbers, 5 tries each.", "1〜20の秘密の数字を当てよう。「もっと上」「もっと下」のヒントつき。1回目で10点、1回ふえるごとに−2点。2問、各5回まで。"),
  G("luck", "roulette", "ROULETTE", "ルーレット", "picks", 20, "pt", pick("roulette"), "3 spins. Red 50%: 4 points, dozen 33.3%: 6, corner 10%: 20. On average all three are worth 2.", "全3回。赤50%で4点、12個の数字33.3%で6点、4個の数字10%で20点。平均はどれも同じ2点。", undefined, true),
  G("luck", "bomb_or_gold", "BOMB OR GOLD", "爆弾か金か", "bomb", 25, "pt", cpuBomb, "9 tiles: 6 gold (+3 each), 3 bombs. Stop whenever you like. A bomb ends it and takes half of your points.", "9枚のうち金6枚（各+3点）、爆弾3枚。いつでもやめられる。爆弾を引くと終了し、得点は半分。"),
  G("luck", "dice_duel", "DICE DUEL", "サイコロ対決", "dice", 20, "pt", cpuDice, "Roll two dice. You may throw both again once, but then the new result counts.", "サイコロを2個振る。1回だけ振り直せるが、その場合は新しい目が得点。", undefined, true),
  G("luck", "pick_a_chest", "PICK A CHEST", "宝箱をえらべ", "shells", 30, "pt", [2, 5], "The treasure goes into one chest. The chests change places. Tap the one with the treasure. 5 rounds, faster every time.", "宝物が入った宝箱を目で追おう。入れかわったあと、宝物の箱をタップ。全5回、だんだん速くなる。"),
  G("luck", "safe_or_risk", "SAFE OR RISK", "安全か勝負か", "picks", 20, "pt", pick("safe_risk"), "3 rounds. Safe 100%: 3 points, risk 50%: 7, big risk 20%: 17. A miss gives 0.", "全3回。安全100%で3点、勝負50%で7点、大勝負20%で17点。外れは0点。", { picks: "safe_risk" }),
  G("luck", "mystery_box", "MYSTERY BOX", "ミステリーボックス", "boxes", 30, "pt", cpuBoxes, "Open a box: 50% 2, 30% 5, 20% 10 points. Keep it, or give it up for the next box. The third box has to be kept. 3 rounds.", "箱の中身は50%で2点、30%で5点、20%で10点。もらうか、あきらめて次の箱を開けるか。3箱目は必ずもらう。全3回。"),
  G("social", "bluff_master", "BLUFF MASTER", "うそつきはだれ？", "picks", 25, "pt", pick("bluff_master"), "A traveler names a card. You see how often they lie. Believe it or not? 2 points for each right call, 5 rounds.", "旅人がカードの数字を言います。うそをつく確率を見て、信じるか決めよう。正解2点、全5回。"),
  G("social", "same_wavelength", "SAME WAVELENGTH", "気が合うかな？", "picks", 20, "pt", pick("same_wavelength"), "Pick the same as 3 locals. 3 points for each match, 3 rounds.", "地元の3人と同じものをえらぶ。1人一致につき3点、全3回。"),
  G("social", "dont_match", "DON'T MATCH", "かぶっちゃダメ", "picks", 20, "pt", pick("dont_match"), "Pick a color that none of the 3 locals picks: 5 points. 3 rounds.", "地元の3人とかぶらない色をえらべたら5点。全3回。"),
  G("social", "who_will_win", "WHO WILL WIN", "勝つのはだれ？", "race", 30, "pt", cpuRace, "Watch the trial run, then back the winner of the race. The speeds stay nearly the same. First 5 points, second 2. 3 races.", "練習の走りをよく見て、本番で勝つ人をえらぼう。速さはほぼ同じ。1着5点、2着2点。全3レース。"),
  G("social", "silent_auction", "SILENT AUCTION", "ないしょの入札", "picks", 25, "pt", pick("silent_auction"), "Bid in secret against 3 locals. The highest single bid wins the value minus the bid. 3 rounds.", "地元の3人とこっそり入札。単独で最高額なら「賞品の価値−入札額」を獲得。全3回。"),
  G("social", "trust_or_steal", "TRUST OR STEAL", "協力か裏切りか", "picks", 20, "pt", pick("trust_or_steal"), "Both trust: 4 each. You steal from a truster: 6. You are stolen from: 0. Both steal: 1. Your partner remembers! 4 rounds.", "両方協力で4点、自分だけ裏切れば6点、裏切られたら0点、両方裏切りで1点。相手は前回をおぼえています。全4回。", undefined, true),
  G("social", "predict_the_crowd", "PREDICT THE CROWD", "みんなの予想", "slider", 30, "dev", [22, 8], "100 virtual travelers choose. You see the first 10. Guess how many of all 100 say yes. 3 questions, the average difference counts.", "仮想の旅人100人のうち、最初の10人の答えを見て、100人中何人が「はい」か予想。全3問、ズレの平均で勝負。", { bank: "crowd" }),
  G("drawing", "draw_the_word", "DRAW THE WORD", "お題をかこう", "draw", 20, "pt", [45, 82], "Draw the word. It is compared with a model (up to 80 points). You give yourself 1 to 5 stars (4 points each).", "お題の絵をかく。お手本との近さを採点（最大80点）、さらに自己評価星1〜5（1つ4点）。", { show: "word", self: true }, true),
  G("drawing", "one_line_art", "ONE LINE ART", "ひとふでがき", "draw", 15, "pt", [45, 85], "Draw the shape in a single line. When you lift your finger, it is over. Closeness to the model counts.", "一筆でかく。指をはなしたら終了。お手本との近さが得点。", { show: "sample", one: true, shapes: ["star", "heart", "bolt", "house", "arrow", "fish"] }),
  G("drawing", "draw_blind", "DRAW BLIND", "見えないお絵かき", "draw", 15, "pt", [35, 72], "Draw the shape, but you cannot see your line until the end. Closeness to the model counts.", "かいた線は最後まで見えない。お手本との近さが得点。", { show: "sample", blind: true }),
  G("drawing", "finish_the_drawing", "FINISH THE DRAWING", "つづきをかこう", "draw", 20, "pt", [45, 85], "The left half is there. Draw the right half as a mirror image.", "左半分はかいてあります。右半分を左右対称にかこう。", { show: "half", shapes: ["heart", "star", "house", "tree", "umbrella", "arrow"] }),
  G("drawing", "fast_doodle", "FAST DOODLE", "はやがき", "draw", 10, "pt", [38, 75], "Only 10 seconds! Draw the word. Closeness to the model counts.", "たった10秒！お題をかこう。お手本との近さが得点。", { show: "word" }),
  G("drawing", "copy_the_shape", "COPY THE SHAPE", "かたちをまねよう", "draw", 20, "pt", [50, 90], "Copy the shape as exactly as you can.", "お手本の形をできるだけ正確にまねする。", { show: "sample" }),
  G("drawing", "pixel_art_race", "PIXEL ART RACE", "ドット絵レース", "pixel", 30, "ms", [26000, 13000], "Copy the 5 × 5 picture by tapping squares. The fastest wins. Not finished: 30 seconds plus 1 per wrong square.", "5×5のドット絵を同じようにぬる。速い人の勝ち。未完成は30秒＋まちがい1マスにつき1秒。"),
  G("timing", "stop_at_10", "STOP AT 10", "10秒で止めろ", "clock", 20, "off", [900, 120], "Stop the clock at exactly 10.00 seconds. It is hidden after 3 seconds.", "ちょうど10.00秒で止めよう。3秒をすぎると時計は見えなくなる。", { target: 10000, hide: 3000 }, true),
  G("timing", "perfect_drop", "PERFECT DROP", "ぴったり落とし", "bar", 25, "dev", [14, 4], "Drop the block when it is right over the base. 3 drops, the average difference counts.", "ブロックが土台の真上に来たら落とす。全3回、ズレの平均で勝負。", { mode: "drop" }),
  G("timing", "beat_stop", "BEAT STOP", "ビートストップ", "clock", 15, "off", [260, 45], "Four beats, then silence. Tap exactly on the 8th beat.", "4拍で音と光が消える。8拍目ぴったりでタップ。", { mode: "beat", beat: 700 }),
  G("timing", "hold_it", "HOLD IT", "そのまま！", "clock", 15, "off", [420, 70], "Hold the button for exactly 4.00 seconds. There is no clock.", "ボタンをちょうど4.00秒押しつづける。時計は出ません。", { mode: "hold", target: 4000 }),
  G("timing", "target_zone", "TARGET ZONE", "ターゲットゾーン", "bar", 25, "dev", [13, 3], "Stop the needle in the middle of the zone. It gets faster. 3 tries, the average difference counts.", "針をゾーンの真ん中で止めよう。だんだん速くなる。全3回、ズレの平均で勝負。", { mode: "zone" }),
  G("timing", "countdown_zero", "COUNTDOWN ZERO", "カウントゼロ", "clock", 15, "off", [600, 90], "The count goes down from 7 and is hidden at 4. Tap at exactly 0.", "7からのカウントダウンが4で消える。ちょうど0でタップ。", { target: 7000, hide: 3000, down: true }),
  G("timing", "perfect_100", "PERFECT 100", "パーフェクト100", "bar", 25, "dev", [9, 1], "The gauge gets faster and faster. Stop it as close to 100 as you can. 3 tries, the average difference counts.", "どんどん速くなるゲージを、できるだけ100の近くで止める。全3回、ズレの平均で勝負。", { mode: "gauge" }),
];
export const miniOf = (id: string) => MINIS.find((m) => m.id === id)!;
/** How good each computer traveler is, per kind of game (0 to 1). Each adds up to the same. null = a person who skipped: 50%. */
export const SKILL: Record<Cat, [number, number, number, number]> = { reflex: [0.7, 0.45, 0.6, 0.25], memory: [0.4, 0.7, 0.35, 0.55], quiz: [0.35, 0.65, 0.5, 0.5], luck: [0.5, 0.5, 0.5, 0.5], social: [0.5, 0.35, 0.6, 0.55], drawing: [0.6, 0.35, 0.6, 0.45], timing: [0.45, 0.5, 0.35, 0.7] }, AUTO = 0.5;
export const byChance = (g: Mini) => typeof g.cpu === "function";
export function cpuScore(g: Mini, chara: number | null, r: Rand): number { if (typeof g.cpu === "function") return g.cpu(r); const skill = chara === null ? AUTO : SKILL[g.cat][chara], x = Math.max(0, Math.min(1, skill + (r() + r() - 1) * 0.45)); return Math.round(g.cpu[0] + (g.cpu[1] - g.cpu[0]) * x); }
/** All 50 in random order: never the same kind twice in a row while there is a choice, and lately played ones at the end */
export function order(r: Rand, recent: string[] = []): string[] {
  const late = MINIS.filter((m) => recent.includes(m.id)), pool = [...shuffle(MINIS.filter((m) => !recent.includes(m.id)), r), ...late.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id))], out: Mini[] = [];
  while (pool.length) { const last = out.at(-1), k = pool.findIndex((m) => m.cat !== last?.cat && (!recent.includes(m.id) || recent.includes(pool[0].id))); out.push(pool.splice(Math.max(0, k), 1)[0]); } return out.map((m) => m.id);
}
