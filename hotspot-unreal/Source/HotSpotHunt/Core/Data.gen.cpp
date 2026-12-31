// Written by Tools/export.mjs from world-trip/src. Do not edit.
#include "Data.h"

namespace hsh
{
const std::vector<Place> PLACES = {
	{ "start", { "Japan", "日本" }, 139, 39, SpaceKind::Start, "tokyo" },
	{ "france", { "France", "フランス" }, 4, 50, SpaceKind::Country, "paris" },
	{ "spain", { "Spain", "スペイン" }, -8, 37, SpaceKind::Country, "madrid" },
	{ "greece", { "Greece", "ギリシャ" }, 24, 41, SpaceKind::Country, "athens" },
	{ "egypt", { "Egypt", "エジプト" }, 30, 23, SpaceKind::Country, "cairo" },
	{ "kenya", { "Kenya", "ケニア" }, 38, -3, SpaceKind::Country, "nairobi" },
	{ "india", { "India", "インド" }, 77, 21, SpaceKind::Country, "mumbai" },
	{ "thailand", { "Thailand", "タイ" }, 100, 10, SpaceKind::Country, "bangkok" },
	{ "china", { "China", "中国" }, 107, 40, SpaceKind::Country, "beijing" },
	{ "australia", { "Australia", "オーストラリア" }, 140, -28, SpaceKind::Country, "sydney" },
	{ "usa", { "United States", "アメリカ" }, -77, 42, SpaceKind::Country, "newyork" },
	{ "peru", { "Peru", "ペルー" }, -74, -15, SpaceKind::Country, "lima" },
	{ "brazil", { "Brazil", "ブラジル" }, -46, -14, SpaceKind::Country, "rio" },
	{ "finland", { "Finland", "フィンランド" }, 27, 64, SpaceKind::Airport, "baikal" },
	{ "westcoast", { "US West Coast", "アメリカ西海岸" }, -119, 39, SpaceKind::Airport, "losangeles" },
	{ "hongkong", { "Hong Kong", "香港" }, 117, 22, SpaceKind::Airport, "manila" },
	{ "panama", { "Panama", "パナマ" }, -80, 11, SpaceKind::Seaport, "havana" },
	{ "newzealand", { "New Zealand", "ニュージーランド" }, 174, -42, SpaceKind::Seaport, "auckland" },
	{ "southafrica", { "South Africa", "南アフリカ" }, 23, -31, SpaceKind::Seaport, "capetown" }
};

const std::vector<Road> ROADS = {
	{ 0, 8 }, { 0, 15 }, { 0, 14 }, { 0, 9 }, { 8, 15 }, { 8, 13 }, { 8, 6 }, { 15, 7 }, { 7, 6 }, { 7, 9 }, { 9, 17 }, { 17, 11 }, { 17, 14 }, { 6, 4 }, { 6, 5 }, { 4, 3 }, { 4, 5 }, { 4, 2 }, { 5, 18 }, { 18, 9 }, { 18, 12 }, { 3, 1 }, { 3, 13 }, { 1, 2 }, { 1, 13 }, { 2, 12 }, { 2, 10 }, { 13, 10 }, { 10, 14 }, { 10, 16 }, { 14, 16 }, { 16, 11 }, { 16, 12 }, { 11, 12 }
};

const VehicleDef VEHICLE[VehicleCount] = {
	{ "train", { "Express train", "特急列車" }, { "Move 4 to 6. Drawn by lot, every number is equally likely.", "4〜6マス進む。数は抽選（どれも同じ確率）。" }, 5, { 0, 0, 0 }, 0, 4, 6, "4–6" },
	{ "balloon", { "Hot-air balloon", "熱気球" }, { "Move 3 to 8. Drawn by lot, every number is equally likely.", "3〜8マス進む。数は抽選（どれも同じ確率）。" }, 5, { 0, 0, 0 }, 0, 3, 8, "3–8" },
	{ "taxi", { "Taxi", "タクシー" }, { "Move 1, 2 or 3. You choose.", "1・2・3マスから選んで進む。" }, 10, { 1, 2, 3 }, 3, 0, 0, "1–3" },
	{ "heli", { "Helicopter", "ヘリコプター" }, { "Move exactly 8.", "ちょうど8マス進む。" }, 10, { 8, 0, 0 }, 1, 0, 0, "8" },
	{ "plane", { "Charter plane", "チャーター機" }, { "Fly to any airport.", "好きな空港へ飛ぶ。" }, 10, { 0, 0, 0 }, 0, 0, 0, "FLY" },
	{ "coach", { "Star coach", "スターバス" }, { "Straight to a hot spot of your choice.", "好きなホットスポットへ直行。" }, 20, { 0, 0, 0 }, 0, 0, 0, "HOT" }
};
const Pair THEMES[3] = { { "Shopping", "お買い物" }, { "Sightseeing", "観光" }, { "Taste", "グルメ" } };
const Pair SOUVENIRS[12][3] = {
	{ { "Perfume bottles", "香水びん" }, { "Eiffel Tower", "エッフェル塔" }, { "Croissants", "クロワッサン" } },
	{ { "Painted fans", "絵つきの扇子" }, { "Guitar plaza", "ギターの広場" }, { "Paella", "パエリア" } },
	{ { "Olive soap", "オリーブせっけん" }, { "Marble temple", "大理石の神殿" }, { "Greek salad", "ギリシャ風サラダ" } },
	{ { "Papyrus pictures", "パピルスの絵" }, { "The pyramids", "ピラミッド" }, { "Date sweets", "デーツのお菓子" } },
	{ { "Bead necklaces", "ビーズの首かざり" }, { "Safari camp", "サファリキャンプ" }, { "Grilled corn", "焼きとうもろこし" } },
	{ { "Silk scarves", "絹のスカーフ" }, { "Spice market", "スパイス市場" }, { "Curry", "カレー" } },
	{ { "Woven baskets", "編みかご" }, { "Golden spires", "金色の塔" }, { "Mango with sticky rice", "マンゴーともち米" } },
	{ { "Tea sets", "茶器セット" }, { "Great Wall", "万里の長城" }, { "Dumplings", "餃子" } },
	{ { "Boomerangs", "ブーメラン" }, { "Harbour shells", "港の貝がら屋根" }, { "Meat pie", "ミートパイ" } },
	{ { "Baseball caps", "野球帽" }, { "City skyline", "摩天楼" }, { "Hamburger", "ハンバーガー" } },
	{ { "Alpaca hats", "アルパカの帽子" }, { "Llama terraces", "リャマの段々畑" }, { "Ceviche", "セビーチェ" } },
	{ { "Beach sandals", "ビーチサンダル" }, { "Hilltop statue", "丘の上の像" }, { "Barbecue", "バーベキュー" } }
};
const Pair FIGURES[4] = { { "Rosa", "ローザ" }, { "Finn", "フィン" }, { "Nia", "ニア" }, { "Otto", "オットー" } };
const std::vector<JobDef> JOBS = {
	{ "dishes", { "Washing dishes", "皿洗い" }, { "A tall pile, all done.", "山もりのお皿をぜんぶ洗った。" }, 3 },
	{ "dogs", { "Walking dogs", "犬の散歩" }, { "Five dogs, five directions.", "5匹が5つの方向へ。なんとか完走。" }, 4 },
	{ "bags", { "Carrying suitcases", "荷物はこび" }, { "The lift was out of order.", "エレベーターは故障中だった。" }, 5 },
	{ "fruit", { "Selling fruit", "くだもの売り" }, { "Sold out before noon.", "お昼前に売り切れた。" }, 6 },
	{ "guide", { "Guiding a tour", "ツアーガイド" }, { "Nobody got lost.", "だれも迷子にならなかった。" }, 7 },
	{ "mural", { "Painting a wall", "壁の絵かき" }, { "The whole street came to look.", "近所じゅうの人が見に来た。" }, 8 }
};

const std::vector<SurpriseDef> SURPRISES = {
	{ "wallet", { "A lost wallet", "落とし物のさいふ" }, { "You bring it back and get 5 coins as a thank-you.", "持ち主に届けて、お礼に5コインもらいます。" }, true },
	{ "show", { "Street show", "大道芸" }, { "You join in and the hat fills up: 8 coins.", "飛び入り参加で大ウケ。8コインもらいます。" }, true },
	{ "parade", { "Parade in town", "街のパレード" }, { "Sweets for all! Every traveler gets 3 coins.", "みんなにおすそ分け。全員が3コインもらいます。" }, true },
	{ "treat", { "It's your birthday", "今日は誕生日" }, { "Every other traveler gives you {n} coins.", "ほかの旅人がそれぞれ{n}コインくれます。" }, true },
	{ "round", { "Snacks are on you", "おやつをごちそう" }, { "You give every other traveler {n} coins.", "ほかの旅人全員に{n}コインずつあげます。" }, false },
	{ "rain", { "Sudden rain", "急な雨" }, { "You need an umbrella: 3 coins.", "かさを買って3コイン払います。" }, false },
	{ "repair", { "A broken suitcase", "スーツケースがこわれた" }, { "The repair takes 5 coins.", "修理に5コインかかります。" }, false },
	{ "parcel", { "A parcel from home", "家からの荷物" }, { "Inside is a vehicle card.", "中身は乗り物カード1枚です。" }, true },
	{ "ticket", { "Free film", "無料のフィルム" }, { "Your next souvenir photo costs nothing.", "次の記念写真が無料になります。" }, true },
	{ "swap", { "Mixed-up tours", "ツアーの取りちがえ" }, { "You trade places with another traveler.", "ほかの旅人1人と場所が入れかわります。" }, true },
	{ "wind", { "Wrong gate", "搭乗口をまちがえた" }, { "You board a plane to a random airport.", "どこかの空港へ飛びます。" }, true },
	{ "shortcut", { "A shortcut", "近道" }, { "Walk 3 more spaces.", "さらに3マス進みます。" }, true },
	{ "shoes", { "New shoes", "新しいくつ" }, { "All your face-down cards become 3s.", "裏向きのカードがすべて3になります。" }, true },
	{ "blister", { "A blister", "くつずれ" }, { "All your face-down cards become 1s.", "裏向きのカードがすべて1になります。" }, false },
	{ "rumour", { "A new rumour", "新しいうわさ" }, { "One hot spot moves to another country.", "ホットスポットの1つが別の国へ移ります。" }, true }
};

const std::vector<MiniDef> MINIS = {
	{ "red_light_green_light", { "RED LIGHT GREEN LIGHT", "だるまさんがころんだ" }, Cat::Reflex, Engine::RedLight, 20, { "Tap to run, tap again to stop. Run only while the light is green: on red you go back 15. Reach 100; seconds left count extra.", "タップで走る、もう一度タップで止まる。青の間だけ走ろう。赤で走ると15もどる。100でゴール、残り秒数はボーナス。" }, Unit::Points, false, 45, 105, "" },
	{ "first_touch", { "FIRST TOUCH", "ファーストタッチ" }, Cat::Reflex, Engine::Signal, 20, { "Tap as soon as the panel turns green. 3 tries, the average counts. Too early costs 1 second.", "パネルが緑になったらすぐタップ。3回の平均タイム。早すぎると1秒のペナルティ。" }, Unit::Ms, false, 620, 270, "" },
	{ "whack_the_dot", { "WHACK THE DOT", "ドットたたき" }, Cat::Reflex, Engine::Targets, 15, { "Tap as many dots as you can.", "出てくる丸をできるだけ多くタップ。" }, Unit::Points, false, 12, 26, "" },
	{ "color_panic", { "COLOR PANIC", "カラーパニック" }, Cat::Reflex, Engine::Quiz, 15, { "Choose the color of the ink, not the word. A mistake costs 1.", "書かれた言葉ではなく、文字の「色」をえらぶ。まちがいは−1点。" }, Unit::Points, false, 5, 13, "bank=color" },
	{ "quick_math", { "QUICK MATH", "はやわざ計算" }, Cat::Reflex, Engine::Quiz, 20, { "Solve as many as you can. A mistake costs 1.", "できるだけ多く計算する。まちがいは−1点。" }, Unit::Points, false, 5, 13, "bank=math" },
	{ "dodge_it", { "DODGE IT", "よけろ！" }, Cat::Reflex, Engine::Dodge, 20, { "Tap or slide to change lanes and dodge the rocks. 10 points per second survived. It ends after 3 hits.", "タップかスライドで道を変え、岩をよける。1秒につき10点。3回当たると終了。" }, Unit::Points, false, 80, 190, "" },
	{ "tap_the_number", { "TAP THE NUMBER", "数字タッチ" }, Cat::Reflex, Engine::Order, 30, { "Tap 1 to 12 in order, as fast as you can.", "1から12まで順番に、できるだけ速くタップ。" }, Unit::Ms, false, 17000, 8500, "" },
	{ "fake_button", { "FAKE BUTTON", "にせボタン" }, Cat::Reflex, Engine::GoNoGo, 15, { "Tap the button only when it says TAP. A fake costs 1.", "「TAP」と書いてあるときだけ押す。にせものを押すと−1点。" }, Unit::Points, false, 6, 11, "" },
	{ "flash_memory", { "FLASH MEMORY", "フラッシュメモリー" }, Cat::Memory, Engine::Cells, 30, { "Some squares light up. Tap the same ones. 3 levels, 1 point for each right one.", "光ったマスをおぼえて、同じマスをタップ。全3問、正解1マスにつき1点。" }, Unit::Points, false, 7, 14, "show=1400" },
	{ "what_changed", { "WHAT CHANGED", "どこが変わった？" }, Cat::Memory, Engine::Changed, 30, { "Look at the pictures. One of them changes. Tap it. 4 rounds.", "絵をおぼえよう。1つだけ変わるので、それをタップ。全4問。" }, Unit::Points, false, 1, 4, "" },
	{ "number_flash", { "NUMBER FLASH", "ナンバーフラッシュ" }, Cat::Memory, Engine::Recall, 30, { "A number is shown for a moment. Type it. It gets longer each time. The longest right one counts. One mistake is forgiven.", "一瞬だけ出る数字を入力。1けたずつ長くなる。正解できた最長のけた数が得点。1回だけやり直せる。" }, Unit::Points, false, 4, 8, "" },
	{ "sound_memory", { "SOUND MEMORY", "サウンドメモリー" }, Cat::Memory, Engine::Sequence, 30, { "Repeat the tune. The pads also light up, so it works without sound. The longest right one counts. One mistake is forgiven.", "音の順番をまねする。光るので音なしでもOK。正解できた最長の長さが得点。1回だけやり直せる。" }, Unit::Points, false, 4, 8, "pads=4;from=3;pace=420" },
	{ "memory_map", { "MEMORY MAP", "メモリーマップ" }, Cat::Memory, Engine::Where, 30, { "Remember where everything is. Then find each thing. 6 questions.", "どこに何があるかをおぼえて、聞かれたものの場所をタップ。全6問。" }, Unit::Points, false, 2, 6, "" },
	{ "odd_one_out", { "ODD ONE OUT", "なかまはずれ" }, Cat::Memory, Engine::Quiz, 20, { "Find the one that is different. A mistake costs 1.", "1つだけちがうものをタップ。まちがいは−1点。" }, Unit::Points, false, 6, 13, "bank=odd" },
	{ "sequence_master", { "SEQUENCE MASTER", "順番マスター" }, Cat::Memory, Engine::Sequence, 30, { "Repeat the order of the lights on 9 pads. The longest right one counts. One mistake is forgiven.", "9つのパネルが光った順番をまねする。正解できた最長の長さが得点。1回だけやり直せる。" }, Unit::Points, false, 5, 9, "pads=9;from=4;pace=300" },
	{ "true_or_false", { "TRUE OR FALSE", "○×クイズ" }, Cat::Quiz, Engine::Quiz, 20, { "True or false? A mistake costs 1.", "正しければ○、ちがえば×。まちがいは−1点。" }, Unit::Points, false, 3, 8, "bank=truth" },
	{ "flag_race", { "FLAG RACE", "国旗レース" }, Cat::Quiz, Engine::Quiz, 20, { "Whose flag is it? A mistake costs 1.", "どの国の国旗？まちがいは−1点。" }, Unit::Points, false, 4, 10, "bank=flag" },
	{ "estimate_it", { "ESTIMATE IT", "ぴったり予想" }, Cat::Quiz, Engine::Slider, 30, { "Set the slider to your best guess. 3 questions. The average distance in % counts.", "スライダーで数を予想。全3問、ズレ（%）の平均で勝負。" }, Unit::Dev, false, 60, 18, "bank=estimate" },
	{ "word_scramble", { "WORD SCRAMBLE", "文字ならべ" }, Cat::Quiz, Engine::Scramble, 30, { "Tap the letters in the right order to spell a place on the map. 1 point per word.", "文字を正しい順にタップして、マップにある地名を作る。1語1点。" }, Unit::Points, false, 1, 4, "" },
	{ "who_am_i", { "WHO AM I", "わたしはだれ？" }, Cat::Quiz, Engine::Quiz, 25, { "Read the hint and choose the answer. A mistake costs 1.", "ヒントを読んで答えをえらぶ。まちがいは−1点。" }, Unit::Points, false, 2, 6, "bank=who" },
	{ "odd_fact", { "ODD FACT", "うそ見つけ" }, Cat::Quiz, Engine::Quiz, 30, { "Two facts are true, one is made up. Tap the false one. A mistake costs 1.", "2つは本当、1つはうそ。うそをタップ。まちがいは−1点。" }, Unit::Points, false, 1, 4, "bank=fact" },
	{ "higher_or_lower", { "HIGHER OR LOWER", "どっちが高い？" }, Cat::Quiz, Engine::Quiz, 20, { "Which one is taller? A mistake costs 1.", "高いのはどっち？まちがいは−1点。" }, Unit::Points, false, 4, 9, "bank=height" },
	{ "lucky_number", { "LUCKY NUMBER", "ラッキーナンバー" }, Cat::Luck, Engine::Hunt, 30, { "Find the secret number from 1 to 20. You hear \"higher\" or \"lower\". The first try is worth 10, every further one 2 less. 2 numbers, 5 tries each.", "1〜20の秘密の数字を当てよう。「もっと上」「もっと下」のヒントつき。1回目で10点、1回ふえるごとに−2点。2問、各5回まで。" }, Unit::Points, true, 0, 0, "" },
	{ "roulette", { "ROULETTE", "ルーレット" }, Cat::Luck, Engine::Picks, 20, { "3 spins. Red 50%: 4 points, dozen 33.3%: 6, corner 10%: 20. On average all three are worth 2.", "全3回。赤50%で4点、12個の数字33.3%で6点、4個の数字10%で20点。平均はどれも同じ2点。" }, Unit::Points, true, 0, 0, "" },
	{ "bomb_or_gold", { "BOMB OR GOLD", "爆弾か金か" }, Cat::Luck, Engine::Bomb, 25, { "9 tiles: 6 gold (+3 each), 3 bombs. Stop whenever you like. A bomb ends it and takes half of your points.", "9枚のうち金6枚（各+3点）、爆弾3枚。いつでもやめられる。爆弾を引くと終了し、得点は半分。" }, Unit::Points, true, 0, 0, "" },
	{ "dice_duel", { "DICE DUEL", "サイコロ対決" }, Cat::Luck, Engine::Dice, 20, { "Roll two dice. You may throw both again once, but then the new result counts.", "サイコロを2個振る。1回だけ振り直せるが、その場合は新しい目が得点。" }, Unit::Points, true, 0, 0, "" },
	{ "pick_a_chest", { "PICK A CHEST", "宝箱をえらべ" }, Cat::Luck, Engine::Shells, 30, { "The treasure goes into one chest. The chests change places. Tap the one with the treasure. 5 rounds, faster every time.", "宝物が入った宝箱を目で追おう。入れかわったあと、宝物の箱をタップ。全5回、だんだん速くなる。" }, Unit::Points, false, 2, 5, "" },
	{ "safe_or_risk", { "SAFE OR RISK", "安全か勝負か" }, Cat::Luck, Engine::Picks, 20, { "3 rounds. Safe 100%: 3 points, risk 50%: 7, big risk 20%: 17. A miss gives 0.", "全3回。安全100%で3点、勝負50%で7点、大勝負20%で17点。外れは0点。" }, Unit::Points, true, 0, 0, "safe_risk" },
	{ "mystery_box", { "MYSTERY BOX", "ミステリーボックス" }, Cat::Luck, Engine::Boxes, 30, { "Open a box: 50% 2, 30% 5, 20% 10 points. Keep it, or give it up for the next box. The third box has to be kept. 3 rounds.", "箱の中身は50%で2点、30%で5点、20%で10点。もらうか、あきらめて次の箱を開けるか。3箱目は必ずもらう。全3回。" }, Unit::Points, true, 0, 0, "" },
	{ "bluff_master", { "BLUFF MASTER", "うそつきはだれ？" }, Cat::Social, Engine::Picks, 25, { "A traveler names a card. You see how often they lie. Believe it or not? 2 points for each right call, 5 rounds.", "旅人がカードの数字を言います。うそをつく確率を見て、信じるか決めよう。正解2点、全5回。" }, Unit::Points, true, 0, 0, "" },
	{ "same_wavelength", { "SAME WAVELENGTH", "気が合うかな？" }, Cat::Social, Engine::Picks, 20, { "Pick the same as 3 locals. 3 points for each match, 3 rounds.", "地元の3人と同じものをえらぶ。1人一致につき3点、全3回。" }, Unit::Points, true, 0, 0, "" },
	{ "dont_match", { "DON'T MATCH", "かぶっちゃダメ" }, Cat::Social, Engine::Picks, 20, { "Pick a color that none of the 3 locals picks: 5 points. 3 rounds.", "地元の3人とかぶらない色をえらべたら5点。全3回。" }, Unit::Points, true, 0, 0, "" },
	{ "who_will_win", { "WHO WILL WIN", "勝つのはだれ？" }, Cat::Social, Engine::Race, 30, { "Watch the trial run, then back the winner of the race. The speeds stay nearly the same. First 5 points, second 2. 3 races.", "練習の走りをよく見て、本番で勝つ人をえらぼう。速さはほぼ同じ。1着5点、2着2点。全3レース。" }, Unit::Points, true, 0, 0, "" },
	{ "silent_auction", { "SILENT AUCTION", "ないしょの入札" }, Cat::Social, Engine::Picks, 25, { "Bid in secret against 3 locals. The highest single bid wins the value minus the bid. 3 rounds.", "地元の3人とこっそり入札。単独で最高額なら「賞品の価値−入札額」を獲得。全3回。" }, Unit::Points, true, 0, 0, "" },
	{ "trust_or_steal", { "TRUST OR STEAL", "協力か裏切りか" }, Cat::Social, Engine::Picks, 20, { "Both trust: 4 each. You steal from a truster: 6. You are stolen from: 0. Both steal: 1. Your partner remembers! 4 rounds.", "両方協力で4点、自分だけ裏切れば6点、裏切られたら0点、両方裏切りで1点。相手は前回をおぼえています。全4回。" }, Unit::Points, true, 0, 0, "" },
	{ "predict_the_crowd", { "PREDICT THE CROWD", "みんなの予想" }, Cat::Social, Engine::Slider, 30, { "100 virtual travelers choose. You see the first 10. Guess how many of all 100 say yes. 3 questions, the average difference counts.", "仮想の旅人100人のうち、最初の10人の答えを見て、100人中何人が「はい」か予想。全3問、ズレの平均で勝負。" }, Unit::Dev, false, 22, 8, "bank=crowd" },
	{ "draw_the_word", { "DRAW THE WORD", "お題をかこう" }, Cat::Drawing, Engine::Draw, 20, { "Draw the word. It is compared with a model (up to 80 points). You give yourself 1 to 5 stars (4 points each).", "お題の絵をかく。お手本との近さを採点（最大80点）、さらに自己評価星1〜5（1つ4点）。" }, Unit::Points, false, 45, 82, "show=word;self=1" },
	{ "one_line_art", { "ONE LINE ART", "ひとふでがき" }, Cat::Drawing, Engine::Draw, 15, { "Draw the shape in a single line. When you lift your finger, it is over. Closeness to the model counts.", "一筆でかく。指をはなしたら終了。お手本との近さが得点。" }, Unit::Points, false, 45, 85, "show=sample;one=1;shapes=star,heart,bolt,house,arrow,fish" },
	{ "draw_blind", { "DRAW BLIND", "見えないお絵かき" }, Cat::Drawing, Engine::Draw, 15, { "Draw the shape, but you cannot see your line until the end. Closeness to the model counts.", "かいた線は最後まで見えない。お手本との近さが得点。" }, Unit::Points, false, 35, 72, "show=sample;blind=1" },
	{ "finish_the_drawing", { "FINISH THE DRAWING", "つづきをかこう" }, Cat::Drawing, Engine::Draw, 20, { "The left half is there. Draw the right half as a mirror image.", "左半分はかいてあります。右半分を左右対称にかこう。" }, Unit::Points, false, 45, 85, "show=half;shapes=heart,star,house,tree,umbrella,arrow" },
	{ "fast_doodle", { "FAST DOODLE", "はやがき" }, Cat::Drawing, Engine::Draw, 10, { "Only 10 seconds! Draw the word. Closeness to the model counts.", "たった10秒！お題をかこう。お手本との近さが得点。" }, Unit::Points, false, 38, 75, "show=word" },
	{ "copy_the_shape", { "COPY THE SHAPE", "かたちをまねよう" }, Cat::Drawing, Engine::Draw, 20, { "Copy the shape as exactly as you can.", "お手本の形をできるだけ正確にまねする。" }, Unit::Points, false, 50, 90, "show=sample" },
	{ "pixel_art_race", { "PIXEL ART RACE", "ドット絵レース" }, Cat::Drawing, Engine::Pixel, 30, { "Copy the 5 × 5 picture by tapping squares. The fastest wins. Not finished: 30 seconds plus 1 per wrong square.", "5×5のドット絵を同じようにぬる。速い人の勝ち。未完成は30秒＋まちがい1マスにつき1秒。" }, Unit::Ms, false, 26000, 13000, "" },
	{ "stop_at_10", { "STOP AT 10", "10秒で止めろ" }, Cat::Timing, Engine::Clock, 20, { "Stop the clock at exactly 10.00 seconds. It is hidden after 3 seconds.", "ちょうど10.00秒で止めよう。3秒をすぎると時計は見えなくなる。" }, Unit::Off, false, 900, 120, "target=10000;hide=3000" },
	{ "perfect_drop", { "PERFECT DROP", "ぴったり落とし" }, Cat::Timing, Engine::Bar, 25, { "Drop the block when it is right over the base. 3 drops, the average difference counts.", "ブロックが土台の真上に来たら落とす。全3回、ズレの平均で勝負。" }, Unit::Dev, false, 14, 4, "mode=drop" },
	{ "beat_stop", { "BEAT STOP", "ビートストップ" }, Cat::Timing, Engine::Clock, 15, { "Four beats, then silence. Tap exactly on the 8th beat.", "4拍で音と光が消える。8拍目ぴったりでタップ。" }, Unit::Off, false, 260, 45, "mode=beat;beat=700" },
	{ "hold_it", { "HOLD IT", "そのまま！" }, Cat::Timing, Engine::Clock, 15, { "Hold the button for exactly 4.00 seconds. There is no clock.", "ボタンをちょうど4.00秒押しつづける。時計は出ません。" }, Unit::Off, false, 420, 70, "mode=hold;target=4000" },
	{ "target_zone", { "TARGET ZONE", "ターゲットゾーン" }, Cat::Timing, Engine::Bar, 25, { "Stop the needle in the middle of the zone. It gets faster. 3 tries, the average difference counts.", "針をゾーンの真ん中で止めよう。だんだん速くなる。全3回、ズレの平均で勝負。" }, Unit::Dev, false, 13, 3, "mode=zone" },
	{ "countdown_zero", { "COUNTDOWN ZERO", "カウントゼロ" }, Cat::Timing, Engine::Clock, 15, { "The count goes down from 7 and is hidden at 4. Tap at exactly 0.", "7からのカウントダウンが4で消える。ちょうど0でタップ。" }, Unit::Off, false, 600, 90, "target=7000;hide=3000;down=1" },
	{ "perfect_100", { "PERFECT 100", "パーフェクト100" }, Cat::Timing, Engine::Bar, 25, { "The gauge gets faster and faster. Stop it as close to 100 as you can. 3 tries, the average difference counts.", "どんどん速くなるゲージを、できるだけ100の近くで止める。全3回、ズレの平均で勝負。" }, Unit::Dev, false, 9, 1, "mode=gauge" }
};

const double SKILL[7][4] = { { 0.7, 0.45, 0.6, 0.25 }, { 0.4, 0.7, 0.35, 0.55 }, { 0.35, 0.65, 0.5, 0.5 }, { 0.5, 0.5, 0.5, 0.5 }, { 0.5, 0.35, 0.6, 0.55 }, { 0.6, 0.35, 0.6, 0.45 }, { 0.45, 0.5, 0.35, 0.7 } };
const std::vector<Truth> TRUTHS = {
	{ true, { "Octopuses have three hearts.", "タコには心臓が3つある。" } },
	{ false, { "Bats are birds.", "コウモリは鳥のなかまだ。" } },
	{ true, { "Honey can stay good for a very long time.", "はちみつはとても長く保存できる。" } },
	{ false, { "The Sun goes around the Earth.", "太陽は地球のまわりを回っている。" } },
	{ true, { "Bananas are berries for botanists.", "植物学では、バナナはベリー（液果）の一種だ。" } },
	{ false, { "Spiders have six legs.", "クモの足は6本だ。" } },
	{ true, { "Mount Everest is the highest mountain above sea level.", "海抜で世界一高い山はエベレストだ。" } },
	{ false, { "Australia is north of the equator.", "オーストラリアは赤道より北にある。" } },
	{ true, { "Water boils at a lower temperature on a high mountain.", "高い山では、水は低い温度で沸騰する。" } },
	{ false, { "Penguins live at the North Pole in the wild.", "野生のペンギンは北極にすんでいる。" } },
	{ true, { "An adult human usually has 206 bones.", "大人の骨はふつう206本ある。" } },
	{ false, { "Gold is lighter than water.", "金は水より軽い。" } },
	{ true, { "The Pacific is the largest ocean.", "世界でいちばん広い海は太平洋だ。" } },
	{ false, { "A year on Mars is shorter than on Earth.", "火星の1年は地球の1年より短い。" } },
	{ true, { "Whales are mammals.", "クジラはほ乳類だ。" } },
	{ false, { "Tomatoes grow under the ground.", "トマトは土の中で育つ。" } },
	{ true, { "Light is faster than sound.", "光は音より速い。" } },
	{ false, { "There are 50 minutes in an hour.", "1時間は50分だ。" } },
	{ true, { "Koalas eat eucalyptus leaves.", "コアラはユーカリの葉を食べる。" } },
	{ false, { "The Moon makes its own light.", "月は自分で光を出している。" } },
	{ true, { "The Nile flows through Egypt.", "ナイル川はエジプトを流れている。" } },
	{ false, { "Sharks have bones like people.", "サメには人間と同じような硬い骨がある。" } }
};

const std::vector<Who> WHO = {
	{ { "I have a long neck and eat leaves from tall trees.", "首が長く、高い木の葉を食べます。" }, { "Giraffe", "キリン" } },
	{ { "I carry my baby in a pouch and jump.", "おなかの袋で子どもを育て、はねて進みます。" }, { "Kangaroo", "カンガルー" } },
	{ { "I am black and white and love bamboo.", "白黒で、竹が大好きです。" }, { "Panda", "パンダ" } },
	{ { "I cannot fly, but I swim very well. I wear a tuxedo.", "飛べないけれど泳ぎは得意。タキシード姿です。" }, { "Penguin", "ペンギン" } },
	{ { "I have a trunk and big ears.", "長い鼻と大きな耳があります。" }, { "Elephant", "ゾウ" } },
	{ { "I can change my color and look in two directions.", "体の色を変え、左右の目を別々に動かせます。" }, { "Chameleon", "カメレオン" } },
	{ { "I carry my house on my back and live for a long time.", "こうらを背負い、とても長生きです。" }, { "Turtle", "カメ" } },
	{ { "My hump stores fat, and I live in the desert.", "背中のこぶに脂肪をため、砂漠でくらします。" }, { "Camel", "ラクダ" } },
	{ { "I have eight arms and squirt ink.", "8本のうでがあり、すみをはきます。" }, { "Octopus", "タコ" } },
	{ { "I hang upside down and fly at night.", "さかさまにぶら下がり、夜に飛びます。" }, { "Bat", "コウモリ" } },
	{ { "I make honey.", "はちみつを作ります。" }, { "Bee", "ミツバチ" } },
	{ { "I have black and white stripes and look like a horse.", "白黒のしま模様で、馬に似ています。" }, { "Zebra", "シマウマ" } }
};

const std::vector<Pair> FAKES = {
	{ "The Eiffel Tower is painted blue every summer.", "エッフェル塔は毎年夏に青くぬられる。" },
	{ "Penguins can fly for short distances.", "ペンギンは短い距離なら飛べる。" },
	{ "The Great Wall of China is made of glass bricks.", "万里の長城はガラスのレンガでできている。" },
	{ "It snows every day in Cairo.", "カイロでは毎日雪が降る。" },
	{ "Lake Baikal is less than ten meters deep.", "バイカル湖の深さは10メートルもない。" },
	{ "Sydney is the capital of Australia.", "オーストラリアの首都はシドニーだ。" },
	{ "Kangaroos lay eggs.", "カンガルーは卵を産む。" },
	{ "The Statue of Liberty stands in London.", "自由の女神像はロンドンに立っている。" },
	{ "New York is the capital of the United States.", "アメリカの首都はニューヨークだ。" },
	{ "Hawaii is in Europe.", "ハワイはヨーロッパにある。" }
};

const std::vector<Pair> FACTS = {
	{ "The Eiffel Tower grows about 15 cm in summer, because the iron gets warm.", "エッフェル塔は夏になると、鉄があたたまって約15cm高くなります。" },
	{ "Spain has more than 40 World Heritage sites.", "スペインには世界遺産が40か所以上あります。" },
	{ "Greece has thousands of islands. People live on only about 200 of them.", "ギリシャには数千の島があり、人が住むのは約200島だけです。" },
	{ "The Great Pyramid was the tallest building in the world for more than 3,800 years.", "大ピラミッドは3800年以上、世界一高い建物でした。" },
	{ "Nairobi in Kenya has a national park with lions and giraffes right next to the city.", "ケニアのナイロビには、街のすぐ隣にライオンやキリンのいる国立公園があります。" },
	{ "The number zero as we use it today was first written about in India.", "いま使われている数字のゼロは、インドで生まれたとされています。" },
	{ "The full name of Bangkok, the capital of Thailand, is one of the longest place names in the world.", "タイの首都バンコクの正式名は、世界でも特に長い地名です。" },
	{ "The Great Wall is not one wall but many, built over some 2,000 years.", "万里の長城は1つの壁ではなく、約2000年かけて造られた多くの壁の集まりです。" },
	{ "The Great Barrier Reef in Australia is the largest coral reef system in the world.", "オーストラリアのグレートバリアリーフは、世界最大のサンゴ礁です。" },
	{ "The Statue of Liberty was a present from France.", "自由の女神像は、フランスからの贈り物です。" },
	{ "The potato comes from the Andes. Peru grows thousands of kinds.", "じゃがいもはアンデス生まれ。ペルーには数千種類もあります。" },
	{ "Brazil shares a border with almost every country in South America. Only Chile and Ecuador have none.", "ブラジルは南米のほとんどの国と接しています。接していないのはチリとエクアドルだけです。" },
	{ "Finland has more saunas than cars, people like to say. There are about three million of them.", "フィンランドには約300万のサウナがあり、「車より多い」とも言われます。" },
	{ "The Hollywood Sign first read \"Hollywoodland\".", "ハリウッドサインは、もともと「HOLLYWOODLAND」と書かれていました。" },
	{ "Hong Kong has more skyscrapers than any other city in the world.", "香港は、超高層ビルの数が世界でいちばん多い街です。" },
	{ "A ship going through the Panama Canal is lifted 26 meters above the sea and lowered again.", "パナマ運河を通る船は、海面から26m持ち上げられ、また下ろされます。" },
	{ "In 1893 New Zealand became the first country where women could vote for parliament.", "1893年、ニュージーランドは世界で初めて女性が国会の選挙で投票できる国になりました。" },
	{ "South Africa has twelve official languages, and one of them is a sign language.", "南アフリカには公用語が12あり、その1つは手話です。" }
};

const std::vector<Pair> CROWD = {
	{ "Do you drink coffee in the morning?", "朝、コーヒーを飲む？" },
	{ "Do you like rainy days?", "雨の日は好き？" },
	{ "Do you sing in the shower?", "お風呂で歌う？" },
	{ "Would you try skydiving?", "スカイダイビングをしてみたい？" },
	{ "Do you like spicy food?", "辛い食べ物は好き？" },
	{ "Do you get up early on Sundays?", "日曜日も早起きする？" }
};

const std::vector<Height> HEIGHTS = {
	{ { "Eiffel Tower", "エッフェル塔" }, 330 },
	{ { "Burj Khalifa", "ブルジュ・ハリファ" }, 828 },
	{ { "Mount Fuji", "富士山" }, 3776 },
	{ { "Mount Everest", "エベレスト" }, 8849 },
	{ { "Kilimanjaro", "キリマンジャロ" }, 5895 },
	{ { "Tokyo Skytree", "東京スカイツリー" }, 634 },
	{ { "Tokyo Tower", "東京タワー" }, 333 },
	{ { "Statue of Liberty", "自由の女神像（台座こみ）" }, 93 },
	{ { "Empire State Building (with antenna)", "エンパイアステートビル（アンテナこみ）" }, 443 },
	{ { "Mont Blanc", "モンブラン" }, 4806 },
	{ { "Table Mountain", "テーブルマウンテン" }, 1085 },
	{ { "A giraffe", "キリン" }, 5 },
	{ { "Leaning Tower of Pisa", "ピサの斜塔" }, 56 },
	{ { "Great Pyramid of Giza", "ギザの大ピラミッド" }, 139 }
};

const std::vector<Guess> GUESSES = {
	{ { "How tall is the Eiffel Tower?", "エッフェル塔の高さは？" }, 330, 100, 1000, { "m", "m" } },
	{ { "How tall is Mount Fuji?", "富士山の高さは？" }, 3776, 1000, 9000, { "m", "m" } },
	{ { "How many bones does an adult usually have?", "大人の骨はふつう何本？" }, 206, 50, 500, { "bones", "本" } },
	{ { "How many keys does a standard piano have?", "一般的なピアノの鍵盤の数は？" }, 88, 40, 140, { "keys", "鍵" } },
	{ { "How many squares are there on a chessboard (8 × 8)?", "チェス盤（8×8）のマスの数は？" }, 64, 20, 120, { "squares", "マス" } },
	{ { "How many hours are there in a week?", "1週間は何時間？" }, 168, 80, 300, { "hours", "時間" } },
	{ { "How long is a marathon?", "マラソンの距離は？" }, 42, 10, 100, { "km", "km" } },
	{ { "How tall is the Burj Khalifa?", "ブルジュ・ハリファの高さは？" }, 828, 200, 1500, { "m", "m" } },
	{ { "In which year were the first modern Olympic Games held?", "最初の近代オリンピックは西暦何年？" }, 1896, 1800, 2000, { "", "年" } },
	{ { "How many minutes are there in a day?", "1日は何分？" }, 1440, 500, 3000, { "minutes", "分" } }
};

const std::vector<Swatch> SWATCHES = {
	{ "#d3263c", { "RED", "あか" } },
	{ "#1f62d6", { "BLUE", "あお" } },
	{ "#12834d", { "GREEN", "みどり" } },
	{ "#7a3fe0", { "PURPLE", "むらさき" } }
};

const std::vector<FlagDef> FLAGS = {
	{ { "France", "フランス" }, 'v', { "#1b3f94", "#fff", "#e1323d" } },
	{ { "Italy", "イタリア" }, 'v', { "#0a8f48", "#fff", "#cf2a37" } },
	{ { "Ireland", "アイルランド" }, 'v', { "#169b62", "#fff", "#ff883e" } },
	{ { "Belgium", "ベルギー" }, 'v', { "#111", "#fdda24", "#ef3340" } },
	{ { "Nigeria", "ナイジェリア" }, 'v', { "#008751", "#fff", "#008751" } },
	{ { "Germany", "ドイツ" }, 'h', { "#111", "#d00", "#fc0" } },
	{ { "Ukraine", "ウクライナ" }, 'h', { "#0057b7", "#ffd700" } },
	{ { "Poland", "ポーランド" }, 'h', { "#fff", "#dc143c" } },
	{ { "Austria", "オーストリア" }, 'h', { "#d8232f", "#fff", "#d8232f" } },
	{ { "Hungary", "ハンガリー" }, 'h', { "#ce2939", "#fff", "#477050" } },
	{ { "Bulgaria", "ブルガリア" }, 'h', { "#fff", "#00966e", "#d62612" } },
	{ { "Estonia", "エストニア" }, 'h', { "#0072ce", "#111", "#fff" } },
	{ { "Lithuania", "リトアニア" }, 'h', { "#fdb913", "#006a44", "#c1272d" } },
	{ { "Armenia", "アルメニア" }, 'h', { "#d90012", "#0033a0", "#f2a800" } },
	{ { "Japan", "日本" }, 'o', { "#fff", "#bc002d" } },
	{ { "Bangladesh", "バングラデシュ" }, 'o', { "#006a4e", "#f42a41" } },
	{ { "Sweden", "スウェーデン" }, 'x', { "#006aa7", "#fecc00" } },
	{ { "Denmark", "デンマーク" }, 'x', { "#c8102e", "#fff" } },
	{ { "Finland", "フィンランド" }, 'x', { "#fff", "#18447e" } },
	{ { "Norway", "ノルウェー" }, 'x', { "#ba0c2f", "#fff", "#00205b" } },
	{ { "Switzerland", "スイス" }, 'p', { "#da291c", "#fff" } }
};

const std::vector<Shape> SHAPES = {
	{ "star", { "Star", "星" }, { { { 50, 5 }, { 61.16791979355699, 36.628677106876 }, { 94.69965626587222, 37.47620126437747 }, { 68.07007380960792, 57.871322893124 }, { 77.62590685774623, 90.02379873562253 }, { 50, 71 }, { 22.374093142253766, 90.02379873562253 }, { 31.929926190392084, 57.871322893124 }, { 5.300343734127779, 37.47620126437748 }, { 38.83208020644301, 36.628677106876 }, { 49.99999999999999, 5 } } } },
	{ "heart", { "Heart", "ハート" }, { { { 50, 30.5 }, { 50.17762958642129, 29.06845616982291 }, { 51.36919426949878, 25.181219501093146 }, { 54.34168464003263, 19.943110809885383 }, { 59.422671190754286, 14.84235787943918 }, { 66.4048773235279, 11.340855018385184 }, { 74.56919426949878, 10.497472491937785 }, { 82.82166683622188, 12.736930342439074 }, { 89.91507569366402, 17.823163609940398 }, { 94.70722993329586, 25.025105566901544 }, { 96.4, 33.4 }, { 94.70722993329585, 42.08655402791371 }, { 89.91507569366405, 50.50764212056082 }, { 82.82166683622188, 58.4249987737045 }, { 74.56919426949878, 65.84873610381403 }, { 66.4048773235279, 72.8591449816148 }, { 59.422671190754286, 79.4268363900596 }, { 54.34168464003263, 85.31036293922165 }, { 51.369194269498784, 90.07257190315502 }, { 50.17762958642129, 93.20448137011122 }, { 50, 94.3 }, { 49.82237041357871, 93.20448137011124 }, { 48.630805730501216, 90.07257190315502 }, { 45.65831535996738, 85.31036293922166 }, { 40.57732880924572, 79.4268363900596 }, { 33.5951226764721, 72.85914498161482 }, { 25.43080573050123, 65.84873610381405 }, { 17.178333163778127, 58.42499877370451 }, { 10.08492430633597, 50.50764212056083 }, { 5.292770066704151, 42.08655402791371 }, { 3.6000000000000014, 33.40000000000001 }, { 5.292770066704136, 25.02510556690155 }, { 10.084924306335957, 17.823163609940405 }, { 17.178333163778106, 12.736930342439088 }, { 25.43080573050121, 10.497472491937785 }, { 33.59512267647209, 11.340855018385184 }, { 40.57732880924571, 14.842357879439163 }, { 45.65831535996736, 19.94311080988537 }, { 48.630805730501216, 25.18121950109314 }, { 49.82237041357871, 29.068456169822916 }, { 50, 30.5 } } } },
	{ "house", { "House", "家" }, { { { 15, 92 }, { 15, 48 }, { 50, 12 }, { 85, 48 }, { 85, 92 }, { 15, 92 } } } },
	{ "fish", { "Fish", "魚" }, { { { 66, 50 }, { 52, 34 }, { 30, 28 }, { 12, 40 }, { 6, 50 }, { 12, 60 }, { 30, 72 }, { 52, 66 }, { 66, 50 }, { 92, 30 }, { 92, 70 }, { 66, 50 } } } },
	{ "tree", { "Tree", "木" }, { { { 42, 95 }, { 42, 72 }, { 12, 72 }, { 50, 8 }, { 88, 72 }, { 58, 72 }, { 58, 95 }, { 42, 95 } } } },
	{ "boat", { "Sailing boat", "ヨット" }, { { { 10, 70 }, { 90, 70 }, { 74, 92 }, { 26, 92 }, { 10, 70 } }, { { 48, 70 }, { 48, 10 }, { 82, 60 }, { 48, 60 } } } },
	{ "arrow", { "Arrow (up)", "上向きの矢印" }, { { { 50, 6 }, { 86, 46 }, { 64, 46 }, { 64, 94 }, { 36, 94 }, { 36, 46 }, { 14, 46 }, { 50, 6 } } } },
	{ "bolt", { "Lightning", "いなずま" }, { { { 58, 5 }, { 22, 55 }, { 47, 55 }, { 38, 95 }, { 78, 40 }, { 53, 40 }, { 58, 5 } } } },
	{ "umbrella", { "Umbrella", "かさ" }, { { { 8, 50.00000000000001 }, { 8.359315822299962, 44.51789992675784 }, { 9.43111529585913, 39.129600105694145 }, { 11.19705963452595, 33.927295840666254 }, { 13.626933041053576, 28.999999999999996 }, { 16.67915970776812, 24.432019981633733 }, { 20.301515190165, 20.301515190165006 }, { 24.432019981633722, 16.679159707768136 }, { 28.999999999999982, 13.626933041053583 }, { 33.92729584066624, 11.19705963452595 }, { 39.12960010569414, 9.43111529585913 }, { 44.517899926757835, 8.359315822299962 }, { 49.99999999999999, 8 }, { 55.48210007324219, 8.359315822299962 }, { 60.87039989430589, 9.431115295859136 }, { 66.07270415933378, 11.197059634525964 }, { 71, 13.626933041053576 }, { 75.56798001836626, 16.67915970776812 }, { 79.69848480983498, 20.301515190165 }, { 83.32084029223186, 24.432019981633722 }, { 86.37306695894641, 28.999999999999982 }, { 88.80294036547406, 33.92729584066624 }, { 90.56888470414087, 39.12960010569413 }, { 91.64068417770004, 44.51789992675783 }, { 92, 49.99999999999999 }, { 8, 50 } }, { { 50, 50 }, { 50, 94 } } } },
	{ "moon", { "Crescent moon", "三日月" }, { { { 74.99707960683466, 82.17386661099707 }, { 68.46877270734419, 86.67464170043222 }, { 61.210879758367774, 89.86819103006742 }, { 53.48210007324217, 91.64068417770004 }, { 45.55791718576002, 91.92894264739326 }, { 37.720779553918405, 90.72269179488087 }, { 30.25003300689063, 88.0649270555393 }, { 23.4119637816625, 84.05038142114893 }, { 17.450307053931954, 78.8221487904868 }, { 12.577559275858803, 72.5665835505666 }, { 8.967403982473463, 65.50665818713276 }, { 6.748521040233506, 57.894015684804685 }, { 6, 50.00000000000001 }, { 6.748521040233506, 42.1059843151953 }, { 8.96740398247345, 34.49334181286727 }, { 12.577559275858796, 27.43341644943341 }, { 17.45030705393196, 21.177851209513186 }, { 23.411963781662507, 15.94961857885108 }, { 30.250033006890604, 11.935072944460714 }, { 37.72077955391838, 9.277308205119134 }, { 45.55791718575996, 8.071057352606736 }, { 53.48210007324219, 8.359315822299962 }, { 61.210879758367795, 10.131808969932585 }, { 68.46877270734414, 13.325358299567753 }, { 74.99707960683465, 17.82613338900292 }, { 71.0841201138075, 17.90012893065802 }, { 66.42541185606869, 17.502784353844774 }, { 61.75789875284832, 17.77804200535116 }, { 57.178185379385084, 18.720204815256462 }, { 52.7810591000365, 20.30977262661547 }, { 48.657528232742635, 22.513845794620867 }, { 44.892938429269016, 25.286806117999006 }, { 41.56520625693324, 28.571261009247763 }, { 38.743206541773716, 32.299231362011625 }, { 36.48534685068486, 36.39355853003359 }, { 34.83835861678372, 40.769501297122524 }, { 33.83632992836072, 45.33648978528668 }, { 33.5, 50.00000000000001 }, { 33.83632992836072, 54.66351021471333 }, { 34.83835861678372, 59.23049870287748 }, { 36.485346850684856, 63.60644146996641 }, { 38.743206541773716, 67.70076863798838 }, { 41.56520625693322, 71.42873899075224 }, { 44.89293842926904, 74.71319388200101 }, { 48.65752823274263, 77.48615420537914 }, { 52.7810591000365, 79.69022737338453 }, { 57.178185379385084, 81.27979518474353 }, { 61.757898752848334, 82.22195799464885 }, { 66.42541185606869, 82.49721564615523 }, { 71.0841201138075, 82.09987106934199 } } } },
	{ "cup", { "Cup", "カップ" }, { { { 18, 22 }, { 70, 22 }, { 64, 84 }, { 24, 84 }, { 18, 22 } }, { { 70.77837084267088, 32.24307595180467 }, { 72.75577610565772, 32.723135346778285 }, { 74.6562606174259, 33.45028541197784 }, { 76.44908561040589, 34.41276509557474 }, { 78.10525362083996, 35.59500708349655 }, { 79.59797749881261, 36.97788958787672 }, { 80.90311366827973, 38.539045626182684 }, { 81.99955262947351, 40.253224788687795 }, { 82.86956038762916, 42.09270164299705 }, { 83.49906528570548, 44.02772417002054 }, { 83.87788560181735, 46.02699497831325 }, { 83.99989423017911, 48.05817751353645 }, { 83.86311778198096, 50.088419075520825 }, { 83.4697685033234, 52.08488218356215 }, { 82.82620849396329, 54.01527569555469 }, { 81.94284680560418, 55.84837709054893 }, { 80.8339710840807, 57.55453746724458 }, { 79.5175164784858, 59.10616109048523 }, { 78.01477555494495, 60.47815172948611 }, { 76.35005390694229, 61.64831856864272 }, { 74.55027703241748, 62.59773512564823 }, { 72.64455483607139, 63.311045371715345 }, { 70.66371080069639, 63.77671210266111 }, { 68.63978344279595, 63.98720354365716 }, { 66.60550811603747, 63.939115169467925 } } } }
};

const std::vector<const char*> PIXELS = {
	"0101011111111110111000100",
	"0010001110111110010000100",
	"0111010101111110111001010",
	"1000101010001000101010001",
	"0010001110011101111101010",
	"1111110001101011000111111"
};

const std::vector<std::vector<const char*>> WORDS_EN = {
	{ "F", "R", "A", "N", "C", "E" },
	{ "S", "P", "A", "I", "N" },
	{ "G", "R", "E", "E", "C", "E" },
	{ "E", "G", "Y", "P", "T" },
	{ "K", "E", "N", "Y", "A" },
	{ "I", "N", "D", "I", "A" },
	{ "C", "H", "I", "N", "A" },
	{ "P", "E", "R", "U" },
	{ "B", "R", "A", "Z", "I", "L" },
	{ "F", "I", "N", "L", "A", "N", "D" },
	{ "P", "A", "N", "A", "M", "A" }
};

const std::vector<std::vector<const char*>> WORDS_JA = {
	{ "フ", "ラ", "ン", "ス" },
	{ "ス", "ペ", "イ", "ン" },
	{ "ギ", "リ", "シ", "ャ" },
	{ "エ", "ジ", "プ", "ト" },
	{ "ケ", "ニ", "ア" },
	{ "イ", "ン", "ド" },
	{ "ア", "メ", "リ", "カ" },
	{ "ペ", "ル", "ー" },
	{ "ブ", "ラ", "ジ", "ル" },
	{ "フ", "ィ", "ン", "ラ", "ン", "ド" },
	{ "パ", "ナ", "マ" }
};

}
