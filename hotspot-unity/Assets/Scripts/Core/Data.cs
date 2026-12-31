// Written by Tools/data_to_cs.py from the data of the live game. Do not edit.
namespace HotSpot.Core
{
public static class Data
{
	public static readonly Place[] PLACES =
	{
		new Place("start", new Text("Japan", "日本"), 139, 39, SpaceKind.Start, "tokyo"),
		new Place("france", new Text("France", "フランス"), 4, 50, SpaceKind.Country, "paris"),
		new Place("spain", new Text("Spain", "スペイン"), -8, 37, SpaceKind.Country, "madrid"),
		new Place("greece", new Text("Greece", "ギリシャ"), 24, 41, SpaceKind.Country, "athens"),
		new Place("egypt", new Text("Egypt", "エジプト"), 30, 23, SpaceKind.Country, "cairo"),
		new Place("kenya", new Text("Kenya", "ケニア"), 38, -3, SpaceKind.Country, "nairobi"),
		new Place("india", new Text("India", "インド"), 77, 21, SpaceKind.Country, "mumbai"),
		new Place("thailand", new Text("Thailand", "タイ"), 100, 10, SpaceKind.Country, "bangkok"),
		new Place("china", new Text("China", "中国"), 107, 40, SpaceKind.Country, "beijing"),
		new Place("australia", new Text("Australia", "オーストラリア"), 140, -28, SpaceKind.Country, "sydney"),
		new Place("usa", new Text("United States", "アメリカ"), -77, 42, SpaceKind.Country, "newyork"),
		new Place("peru", new Text("Peru", "ペルー"), -74, -15, SpaceKind.Country, "lima"),
		new Place("brazil", new Text("Brazil", "ブラジル"), -46, -14, SpaceKind.Country, "rio"),
		new Place("finland", new Text("Finland", "フィンランド"), 27, 64, SpaceKind.Airport, "baikal"),
		new Place("westcoast", new Text("US West Coast", "アメリカ西海岸"), -119, 39, SpaceKind.Airport, "losangeles"),
		new Place("hongkong", new Text("Hong Kong", "香港"), 117, 22, SpaceKind.Airport, "manila"),
		new Place("panama", new Text("Panama", "パナマ"), -80, 11, SpaceKind.Seaport, "havana"),
		new Place("newzealand", new Text("New Zealand", "ニュージーランド"), 174, -42, SpaceKind.Seaport, "auckland"),
		new Place("southafrica", new Text("South Africa", "南アフリカ"), 23, -31, SpaceKind.Seaport, "capetown")
	};
	public static readonly Road[] ROADS =
	{
		new Road(0, 8),
		new Road(0, 15),
		new Road(0, 14),
		new Road(0, 9),
		new Road(8, 15),
		new Road(8, 13),
		new Road(8, 6),
		new Road(15, 7),
		new Road(7, 6),
		new Road(7, 9),
		new Road(9, 17),
		new Road(17, 11),
		new Road(17, 14),
		new Road(6, 4),
		new Road(6, 5),
		new Road(4, 3),
		new Road(4, 5),
		new Road(4, 2),
		new Road(5, 18),
		new Road(18, 9),
		new Road(18, 12),
		new Road(3, 1),
		new Road(3, 13),
		new Road(1, 2),
		new Road(1, 13),
		new Road(2, 12),
		new Road(2, 10),
		new Road(13, 10),
		new Road(10, 14),
		new Road(10, 16),
		new Road(14, 16),
		new Road(16, 11),
		new Road(16, 12),
		new Road(11, 12)
	};
	public static readonly VehicleDef[] VEHICLE =
	{
		new VehicleDef("train", new Text("Express train", "特急列車"), new Text("Move 4 to 6. Drawn by lot, every number is equally likely.", "4〜6マス進む。数は抽選（どれも同じ確率）。"), 5, new int[] { 0, 0, 0 }, 0, 4, 6, "4–6"),
		new VehicleDef("balloon", new Text("Hot-air balloon", "熱気球"), new Text("Move 3 to 8. Drawn by lot, every number is equally likely.", "3〜8マス進む。数は抽選（どれも同じ確率）。"), 5, new int[] { 0, 0, 0 }, 0, 3, 8, "3–8"),
		new VehicleDef("taxi", new Text("Taxi", "タクシー"), new Text("Move 1, 2 or 3. You choose.", "1・2・3マスから選んで進む。"), 10, new int[] { 1, 2, 3 }, 3, 0, 0, "1–3"),
		new VehicleDef("heli", new Text("Helicopter", "ヘリコプター"), new Text("Move exactly 8.", "ちょうど8マス進む。"), 10, new int[] { 8, 0, 0 }, 1, 0, 0, "8"),
		new VehicleDef("plane", new Text("Charter plane", "チャーター機"), new Text("Fly to any airport.", "好きな空港へ飛ぶ。"), 10, new int[] { 0, 0, 0 }, 0, 0, 0, "FLY"),
		new VehicleDef("coach", new Text("Star coach", "スターバス"), new Text("Straight to a hot spot of your choice.", "好きなホットスポットへ直行。"), 20, new int[] { 0, 0, 0 }, 0, 0, 0, "HOT")
	};
	public static readonly Text[] THEMES =
	{
		new Text("Shopping", "お買い物"),
		new Text("Sightseeing", "観光"),
		new Text("Taste", "グルメ")
	};
	public static readonly Text[][] SOUVENIRS =
	{
		new[] { new Text("Perfume bottles", "香水びん"), new Text("Eiffel Tower", "エッフェル塔"), new Text("Croissants", "クロワッサン") },
		new[] { new Text("Painted fans", "絵つきの扇子"), new Text("Guitar plaza", "ギターの広場"), new Text("Paella", "パエリア") },
		new[] { new Text("Olive soap", "オリーブせっけん"), new Text("Marble temple", "大理石の神殿"), new Text("Greek salad", "ギリシャ風サラダ") },
		new[] { new Text("Papyrus pictures", "パピルスの絵"), new Text("The pyramids", "ピラミッド"), new Text("Date sweets", "デーツのお菓子") },
		new[] { new Text("Bead necklaces", "ビーズの首かざり"), new Text("Safari camp", "サファリキャンプ"), new Text("Grilled corn", "焼きとうもろこし") },
		new[] { new Text("Silk scarves", "絹のスカーフ"), new Text("Spice market", "スパイス市場"), new Text("Curry", "カレー") },
		new[] { new Text("Woven baskets", "編みかご"), new Text("Golden spires", "金色の塔"), new Text("Mango with sticky rice", "マンゴーともち米") },
		new[] { new Text("Tea sets", "茶器セット"), new Text("Great Wall", "万里の長城"), new Text("Dumplings", "餃子") },
		new[] { new Text("Boomerangs", "ブーメラン"), new Text("Harbour shells", "港の貝がら屋根"), new Text("Meat pie", "ミートパイ") },
		new[] { new Text("Baseball caps", "野球帽"), new Text("City skyline", "摩天楼"), new Text("Hamburger", "ハンバーガー") },
		new[] { new Text("Alpaca hats", "アルパカの帽子"), new Text("Llama terraces", "リャマの段々畑"), new Text("Ceviche", "セビーチェ") },
		new[] { new Text("Beach sandals", "ビーチサンダル"), new Text("Hilltop statue", "丘の上の像"), new Text("Barbecue", "バーベキュー") }
	};
	public static readonly Text[] FIGURES =
	{
		new Text("Rosa", "ローザ"),
		new Text("Finn", "フィン"),
		new Text("Nia", "ニア"),
		new Text("Otto", "オットー")
	};
	public static readonly JobDef[] JOBS =
	{
		new JobDef("dishes", new Text("Washing dishes", "皿洗い"), new Text("A tall pile, all done.", "山もりのお皿をぜんぶ洗った。"), 3),
		new JobDef("dogs", new Text("Walking dogs", "犬の散歩"), new Text("Five dogs, five directions.", "5匹が5つの方向へ。なんとか完走。"), 4),
		new JobDef("bags", new Text("Carrying suitcases", "荷物はこび"), new Text("The lift was out of order.", "エレベーターは故障中だった。"), 5),
		new JobDef("fruit", new Text("Selling fruit", "くだもの売り"), new Text("Sold out before noon.", "お昼前に売り切れた。"), 6),
		new JobDef("guide", new Text("Guiding a tour", "ツアーガイド"), new Text("Nobody got lost.", "だれも迷子にならなかった。"), 7),
		new JobDef("mural", new Text("Painting a wall", "壁の絵かき"), new Text("The whole street came to look.", "近所じゅうの人が見に来た。"), 8)
	};
	public static readonly SurpriseDef[] SURPRISES =
	{
		new SurpriseDef("wallet", new Text("A lost wallet", "落とし物のさいふ"), new Text("You bring it back and get 5 coins as a thank-you.", "持ち主に届けて、お礼に5コインもらいます。"), true),
		new SurpriseDef("show", new Text("Street show", "大道芸"), new Text("You join in and the hat fills up: 8 coins.", "飛び入り参加で大ウケ。8コインもらいます。"), true),
		new SurpriseDef("parade", new Text("Parade in town", "街のパレード"), new Text("Sweets for all! Every traveler gets 3 coins.", "みんなにおすそ分け。全員が3コインもらいます。"), true),
		new SurpriseDef("treat", new Text("It's your birthday", "今日は誕生日"), new Text("Every other traveler gives you {n} coins.", "ほかの旅人がそれぞれ{n}コインくれます。"), true),
		new SurpriseDef("round", new Text("Snacks are on you", "おやつをごちそう"), new Text("You give every other traveler {n} coins.", "ほかの旅人全員に{n}コインずつあげます。"), false),
		new SurpriseDef("rain", new Text("Sudden rain", "急な雨"), new Text("You need an umbrella: 3 coins.", "かさを買って3コイン払います。"), false),
		new SurpriseDef("repair", new Text("A broken suitcase", "スーツケースがこわれた"), new Text("The repair takes 5 coins.", "修理に5コインかかります。"), false),
		new SurpriseDef("parcel", new Text("A parcel from home", "家からの荷物"), new Text("Inside is a vehicle card.", "中身は乗り物カード1枚です。"), true),
		new SurpriseDef("ticket", new Text("Free film", "無料のフィルム"), new Text("Your next souvenir photo costs nothing.", "次の記念写真が無料になります。"), true),
		new SurpriseDef("swap", new Text("Mixed-up tours", "ツアーの取りちがえ"), new Text("You trade places with another traveler.", "ほかの旅人1人と場所が入れかわります。"), true),
		new SurpriseDef("wind", new Text("Wrong gate", "搭乗口をまちがえた"), new Text("You board a plane to a random airport.", "どこかの空港へ飛びます。"), true),
		new SurpriseDef("shortcut", new Text("A shortcut", "近道"), new Text("Walk 3 more spaces.", "さらに3マス進みます。"), true),
		new SurpriseDef("shoes", new Text("New shoes", "新しいくつ"), new Text("All your face-down cards become 3s.", "裏向きのカードがすべて3になります。"), true),
		new SurpriseDef("blister", new Text("A blister", "くつずれ"), new Text("All your face-down cards become 1s.", "裏向きのカードがすべて1になります。"), false),
		new SurpriseDef("rumour", new Text("A new rumour", "新しいうわさ"), new Text("One hot spot moves to another country.", "ホットスポットの1つが別の国へ移ります。"), true)
	};
	public static readonly MiniDef[] MINIS =
	{
		new MiniDef("red_light_green_light", new Text("RED LIGHT GREEN LIGHT", "だるまさんがころんだ"), Cat.Reflex, Engine.RedLight, 20, new Text("Tap to run, tap again to stop. Run only while the light is green: on red you go back 15. Reach 100; seconds left count extra.", "タップで走る、もう一度タップで止まる。青の間だけ走ろう。赤で走ると15もどる。100でゴール、残り秒数はボーナス。"), Unit.Points, false, 45, 105, ""),
		new MiniDef("first_touch", new Text("FIRST TOUCH", "ファーストタッチ"), Cat.Reflex, Engine.Signal, 20, new Text("Tap as soon as the panel turns green. 3 tries, the average counts. Too early costs 1 second.", "パネルが緑になったらすぐタップ。3回の平均タイム。早すぎると1秒のペナルティ。"), Unit.Ms, false, 620, 270, ""),
		new MiniDef("whack_the_dot", new Text("WHACK THE DOT", "ドットたたき"), Cat.Reflex, Engine.Targets, 15, new Text("Tap as many dots as you can.", "出てくる丸をできるだけ多くタップ。"), Unit.Points, false, 12, 26, ""),
		new MiniDef("color_panic", new Text("COLOR PANIC", "カラーパニック"), Cat.Reflex, Engine.Quiz, 15, new Text("Choose the color of the ink, not the word. A mistake costs 1.", "書かれた言葉ではなく、文字の「色」をえらぶ。まちがいは−1点。"), Unit.Points, false, 5, 13, "bank=color"),
		new MiniDef("quick_math", new Text("QUICK MATH", "はやわざ計算"), Cat.Reflex, Engine.Quiz, 20, new Text("Solve as many as you can. A mistake costs 1.", "できるだけ多く計算する。まちがいは−1点。"), Unit.Points, false, 5, 13, "bank=math"),
		new MiniDef("dodge_it", new Text("DODGE IT", "よけろ！"), Cat.Reflex, Engine.Dodge, 20, new Text("Tap or slide to change lanes and dodge the rocks. 10 points per second survived. It ends after 3 hits.", "タップかスライドで道を変え、岩をよける。1秒につき10点。3回当たると終了。"), Unit.Points, false, 80, 190, ""),
		new MiniDef("tap_the_number", new Text("TAP THE NUMBER", "数字タッチ"), Cat.Reflex, Engine.Order, 30, new Text("Tap 1 to 12 in order, as fast as you can.", "1から12まで順番に、できるだけ速くタップ。"), Unit.Ms, false, 17000, 8500, ""),
		new MiniDef("fake_button", new Text("FAKE BUTTON", "にせボタン"), Cat.Reflex, Engine.GoNoGo, 15, new Text("Tap the button only when it says TAP. A fake costs 1.", "「TAP」と書いてあるときだけ押す。にせものを押すと−1点。"), Unit.Points, false, 6, 11, ""),
		new MiniDef("flash_memory", new Text("FLASH MEMORY", "フラッシュメモリー"), Cat.Memory, Engine.Cells, 30, new Text("Some squares light up. Tap the same ones. 3 levels, 1 point for each right one.", "光ったマスをおぼえて、同じマスをタップ。全3問、正解1マスにつき1点。"), Unit.Points, false, 7, 14, "show=1400"),
		new MiniDef("what_changed", new Text("WHAT CHANGED", "どこが変わった？"), Cat.Memory, Engine.Changed, 30, new Text("Look at the pictures. One of them changes. Tap it. 4 rounds.", "絵をおぼえよう。1つだけ変わるので、それをタップ。全4問。"), Unit.Points, false, 1, 4, ""),
		new MiniDef("number_flash", new Text("NUMBER FLASH", "ナンバーフラッシュ"), Cat.Memory, Engine.Recall, 30, new Text("A number is shown for a moment. Type it. It gets longer each time. The longest right one counts. One mistake is forgiven.", "一瞬だけ出る数字を入力。1けたずつ長くなる。正解できた最長のけた数が得点。1回だけやり直せる。"), Unit.Points, false, 4, 8, ""),
		new MiniDef("sound_memory", new Text("SOUND MEMORY", "サウンドメモリー"), Cat.Memory, Engine.Sequence, 30, new Text("Repeat the tune. The pads also light up, so it works without sound. The longest right one counts. One mistake is forgiven.", "音の順番をまねする。光るので音なしでもOK。正解できた最長の長さが得点。1回だけやり直せる。"), Unit.Points, false, 4, 8, "pads=4;from=3;pace=420"),
		new MiniDef("memory_map", new Text("MEMORY MAP", "メモリーマップ"), Cat.Memory, Engine.Where, 30, new Text("Remember where everything is. Then find each thing. 6 questions.", "どこに何があるかをおぼえて、聞かれたものの場所をタップ。全6問。"), Unit.Points, false, 2, 6, ""),
		new MiniDef("odd_one_out", new Text("ODD ONE OUT", "なかまはずれ"), Cat.Memory, Engine.Quiz, 20, new Text("Find the one that is different. A mistake costs 1.", "1つだけちがうものをタップ。まちがいは−1点。"), Unit.Points, false, 6, 13, "bank=odd"),
		new MiniDef("sequence_master", new Text("SEQUENCE MASTER", "順番マスター"), Cat.Memory, Engine.Sequence, 30, new Text("Repeat the order of the lights on 9 pads. The longest right one counts. One mistake is forgiven.", "9つのパネルが光った順番をまねする。正解できた最長の長さが得点。1回だけやり直せる。"), Unit.Points, false, 5, 9, "pads=9;from=4;pace=300"),
		new MiniDef("true_or_false", new Text("TRUE OR FALSE", "○×クイズ"), Cat.Quiz, Engine.Quiz, 20, new Text("True or false? A mistake costs 1.", "正しければ○、ちがえば×。まちがいは−1点。"), Unit.Points, false, 3, 8, "bank=truth"),
		new MiniDef("flag_race", new Text("FLAG RACE", "国旗レース"), Cat.Quiz, Engine.Quiz, 20, new Text("Whose flag is it? A mistake costs 1.", "どの国の国旗？まちがいは−1点。"), Unit.Points, false, 4, 10, "bank=flag"),
		new MiniDef("estimate_it", new Text("ESTIMATE IT", "ぴったり予想"), Cat.Quiz, Engine.Slider, 30, new Text("Set the slider to your best guess. 3 questions. The average distance in % counts.", "スライダーで数を予想。全3問、ズレ（%）の平均で勝負。"), Unit.Dev, false, 60, 18, "bank=estimate"),
		new MiniDef("word_scramble", new Text("WORD SCRAMBLE", "文字ならべ"), Cat.Quiz, Engine.Scramble, 30, new Text("Tap the letters in the right order to spell a place on the map. 1 point per word.", "文字を正しい順にタップして、マップにある地名を作る。1語1点。"), Unit.Points, false, 1, 4, ""),
		new MiniDef("who_am_i", new Text("WHO AM I", "わたしはだれ？"), Cat.Quiz, Engine.Quiz, 25, new Text("Read the hint and choose the answer. A mistake costs 1.", "ヒントを読んで答えをえらぶ。まちがいは−1点。"), Unit.Points, false, 2, 6, "bank=who"),
		new MiniDef("odd_fact", new Text("ODD FACT", "うそ見つけ"), Cat.Quiz, Engine.Quiz, 30, new Text("Two facts are true, one is made up. Tap the false one. A mistake costs 1.", "2つは本当、1つはうそ。うそをタップ。まちがいは−1点。"), Unit.Points, false, 1, 4, "bank=fact"),
		new MiniDef("higher_or_lower", new Text("HIGHER OR LOWER", "どっちが高い？"), Cat.Quiz, Engine.Quiz, 20, new Text("Which one is taller? A mistake costs 1.", "高いのはどっち？まちがいは−1点。"), Unit.Points, false, 4, 9, "bank=height"),
		new MiniDef("lucky_number", new Text("LUCKY NUMBER", "ラッキーナンバー"), Cat.Luck, Engine.Hunt, 30, new Text("Find the secret number from 1 to 20. You hear \"higher\" or \"lower\". The first try is worth 10, every further one 2 less. 2 numbers, 5 tries each.", "1〜20の秘密の数字を当てよう。「もっと上」「もっと下」のヒントつき。1回目で10点、1回ふえるごとに−2点。2問、各5回まで。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("roulette", new Text("ROULETTE", "ルーレット"), Cat.Luck, Engine.Picks, 20, new Text("3 spins. Red 50%: 4 points, dozen 33.3%: 6, corner 10%: 20. On average all three are worth 2.", "全3回。赤50%で4点、12個の数字33.3%で6点、4個の数字10%で20点。平均はどれも同じ2点。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("bomb_or_gold", new Text("BOMB OR GOLD", "爆弾か金か"), Cat.Luck, Engine.Bomb, 25, new Text("9 tiles: 6 gold (+3 each), 3 bombs. Stop whenever you like. A bomb ends it and takes half of your points.", "9枚のうち金6枚（各+3点）、爆弾3枚。いつでもやめられる。爆弾を引くと終了し、得点は半分。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("dice_duel", new Text("DICE DUEL", "サイコロ対決"), Cat.Luck, Engine.Dice, 20, new Text("Roll two dice. You may throw both again once, but then the new result counts.", "サイコロを2個振る。1回だけ振り直せるが、その場合は新しい目が得点。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("pick_a_chest", new Text("PICK A CHEST", "宝箱をえらべ"), Cat.Luck, Engine.Shells, 30, new Text("The treasure goes into one chest. The chests change places. Tap the one with the treasure. 5 rounds, faster every time.", "宝物が入った宝箱を目で追おう。入れかわったあと、宝物の箱をタップ。全5回、だんだん速くなる。"), Unit.Points, false, 2, 5, ""),
		new MiniDef("safe_or_risk", new Text("SAFE OR RISK", "安全か勝負か"), Cat.Luck, Engine.Picks, 20, new Text("3 rounds. Safe 100%: 3 points, risk 50%: 7, big risk 20%: 17. A miss gives 0.", "全3回。安全100%で3点、勝負50%で7点、大勝負20%で17点。外れは0点。"), Unit.Points, true, 0, 0, "safe_risk"),
		new MiniDef("mystery_box", new Text("MYSTERY BOX", "ミステリーボックス"), Cat.Luck, Engine.Boxes, 30, new Text("Open a box: 50% 2, 30% 5, 20% 10 points. Keep it, or give it up for the next box. The third box has to be kept. 3 rounds.", "箱の中身は50%で2点、30%で5点、20%で10点。もらうか、あきらめて次の箱を開けるか。3箱目は必ずもらう。全3回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("bluff_master", new Text("BLUFF MASTER", "うそつきはだれ？"), Cat.Social, Engine.Picks, 25, new Text("A traveler names a card. You see how often they lie. Believe it or not? 2 points for each right call, 5 rounds.", "旅人がカードの数字を言います。うそをつく確率を見て、信じるか決めよう。正解2点、全5回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("same_wavelength", new Text("SAME WAVELENGTH", "気が合うかな？"), Cat.Social, Engine.Picks, 20, new Text("Pick the same as 3 locals. 3 points for each match, 3 rounds.", "地元の3人と同じものをえらぶ。1人一致につき3点、全3回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("dont_match", new Text("DON'T MATCH", "かぶっちゃダメ"), Cat.Social, Engine.Picks, 20, new Text("Pick a color that none of the 3 locals picks: 5 points. 3 rounds.", "地元の3人とかぶらない色をえらべたら5点。全3回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("who_will_win", new Text("WHO WILL WIN", "勝つのはだれ？"), Cat.Social, Engine.Race, 30, new Text("Watch the trial run, then back the winner of the race. The speeds stay nearly the same. First 5 points, second 2. 3 races.", "練習の走りをよく見て、本番で勝つ人をえらぼう。速さはほぼ同じ。1着5点、2着2点。全3レース。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("silent_auction", new Text("SILENT AUCTION", "ないしょの入札"), Cat.Social, Engine.Picks, 25, new Text("Bid in secret against 3 locals. The highest single bid wins the value minus the bid. 3 rounds.", "地元の3人とこっそり入札。単独で最高額なら「賞品の価値−入札額」を獲得。全3回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("trust_or_steal", new Text("TRUST OR STEAL", "協力か裏切りか"), Cat.Social, Engine.Picks, 20, new Text("Both trust: 4 each. You steal from a truster: 6. You are stolen from: 0. Both steal: 1. Your partner remembers! 4 rounds.", "両方協力で4点、自分だけ裏切れば6点、裏切られたら0点、両方裏切りで1点。相手は前回をおぼえています。全4回。"), Unit.Points, true, 0, 0, ""),
		new MiniDef("predict_the_crowd", new Text("PREDICT THE CROWD", "みんなの予想"), Cat.Social, Engine.Slider, 30, new Text("100 virtual travelers choose. You see the first 10. Guess how many of all 100 say yes. 3 questions, the average difference counts.", "仮想の旅人100人のうち、最初の10人の答えを見て、100人中何人が「はい」か予想。全3問、ズレの平均で勝負。"), Unit.Dev, false, 22, 8, "bank=crowd"),
		new MiniDef("draw_the_word", new Text("DRAW THE WORD", "お題をかこう"), Cat.Drawing, Engine.Draw, 20, new Text("Draw the word. It is compared with a model (up to 80 points). You give yourself 1 to 5 stars (4 points each).", "お題の絵をかく。お手本との近さを採点（最大80点）、さらに自己評価星1〜5（1つ4点）。"), Unit.Points, false, 45, 82, "show=word;self=1"),
		new MiniDef("one_line_art", new Text("ONE LINE ART", "ひとふでがき"), Cat.Drawing, Engine.Draw, 15, new Text("Draw the shape in a single line. When you lift your finger, it is over. Closeness to the model counts.", "一筆でかく。指をはなしたら終了。お手本との近さが得点。"), Unit.Points, false, 45, 85, "show=sample;one=1;shapes=star,heart,bolt,house,arrow,fish"),
		new MiniDef("draw_blind", new Text("DRAW BLIND", "見えないお絵かき"), Cat.Drawing, Engine.Draw, 15, new Text("Draw the shape, but you cannot see your line until the end. Closeness to the model counts.", "かいた線は最後まで見えない。お手本との近さが得点。"), Unit.Points, false, 35, 72, "show=sample;blind=1"),
		new MiniDef("finish_the_drawing", new Text("FINISH THE DRAWING", "つづきをかこう"), Cat.Drawing, Engine.Draw, 20, new Text("The left half is there. Draw the right half as a mirror image.", "左半分はかいてあります。右半分を左右対称にかこう。"), Unit.Points, false, 45, 85, "show=half;shapes=heart,star,house,tree,umbrella,arrow"),
		new MiniDef("fast_doodle", new Text("FAST DOODLE", "はやがき"), Cat.Drawing, Engine.Draw, 10, new Text("Only 10 seconds! Draw the word. Closeness to the model counts.", "たった10秒！お題をかこう。お手本との近さが得点。"), Unit.Points, false, 38, 75, "show=word"),
		new MiniDef("copy_the_shape", new Text("COPY THE SHAPE", "かたちをまねよう"), Cat.Drawing, Engine.Draw, 20, new Text("Copy the shape as exactly as you can.", "お手本の形をできるだけ正確にまねする。"), Unit.Points, false, 50, 90, "show=sample"),
		new MiniDef("pixel_art_race", new Text("PIXEL ART RACE", "ドット絵レース"), Cat.Drawing, Engine.Pixel, 30, new Text("Copy the 5 × 5 picture by tapping squares. The fastest wins. Not finished: 30 seconds plus 1 per wrong square.", "5×5のドット絵を同じようにぬる。速い人の勝ち。未完成は30秒＋まちがい1マスにつき1秒。"), Unit.Ms, false, 26000, 13000, ""),
		new MiniDef("stop_at_10", new Text("STOP AT 10", "10秒で止めろ"), Cat.Timing, Engine.Clock, 20, new Text("Stop the clock at exactly 10.00 seconds. It is hidden after 3 seconds.", "ちょうど10.00秒で止めよう。3秒をすぎると時計は見えなくなる。"), Unit.Off, false, 900, 120, "target=10000;hide=3000"),
		new MiniDef("perfect_drop", new Text("PERFECT DROP", "ぴったり落とし"), Cat.Timing, Engine.Bar, 25, new Text("Drop the block when it is right over the base. 3 drops, the average difference counts.", "ブロックが土台の真上に来たら落とす。全3回、ズレの平均で勝負。"), Unit.Dev, false, 14, 4, "mode=drop"),
		new MiniDef("beat_stop", new Text("BEAT STOP", "ビートストップ"), Cat.Timing, Engine.Clock, 15, new Text("Four beats, then silence. Tap exactly on the 8th beat.", "4拍で音と光が消える。8拍目ぴったりでタップ。"), Unit.Off, false, 260, 45, "mode=beat;beat=700"),
		new MiniDef("hold_it", new Text("HOLD IT", "そのまま！"), Cat.Timing, Engine.Clock, 15, new Text("Hold the button for exactly 4.00 seconds. There is no clock.", "ボタンをちょうど4.00秒押しつづける。時計は出ません。"), Unit.Off, false, 420, 70, "mode=hold;target=4000"),
		new MiniDef("target_zone", new Text("TARGET ZONE", "ターゲットゾーン"), Cat.Timing, Engine.Bar, 25, new Text("Stop the needle in the middle of the zone. It gets faster. 3 tries, the average difference counts.", "針をゾーンの真ん中で止めよう。だんだん速くなる。全3回、ズレの平均で勝負。"), Unit.Dev, false, 13, 3, "mode=zone"),
		new MiniDef("countdown_zero", new Text("COUNTDOWN ZERO", "カウントゼロ"), Cat.Timing, Engine.Clock, 15, new Text("The count goes down from 7 and is hidden at 4. Tap at exactly 0.", "7からのカウントダウンが4で消える。ちょうど0でタップ。"), Unit.Off, false, 600, 90, "target=7000;hide=3000;down=1"),
		new MiniDef("perfect_100", new Text("PERFECT 100", "パーフェクト100"), Cat.Timing, Engine.Bar, 25, new Text("The gauge gets faster and faster. Stop it as close to 100 as you can. 3 tries, the average difference counts.", "どんどん速くなるゲージを、できるだけ100の近くで止める。全3回、ズレの平均で勝負。"), Unit.Dev, false, 9, 1, "mode=gauge")
	};
	public static readonly double[][] SKILL =
	{
		new[] { 0.7, 0.45, 0.6, 0.25 },
		new[] { 0.4, 0.7, 0.35, 0.55 },
		new[] { 0.35, 0.65, 0.5, 0.5 },
		new[] { 0.5, 0.5, 0.5, 0.5 },
		new[] { 0.5, 0.35, 0.6, 0.55 },
		new[] { 0.6, 0.35, 0.6, 0.45 },
		new[] { 0.45, 0.5, 0.35, 0.7 }
	};
	public static readonly Truth[] TRUTHS =
	{
		new Truth(true, new Text("Octopuses have three hearts.", "タコには心臓が3つある。")),
		new Truth(false, new Text("Bats are birds.", "コウモリは鳥のなかまだ。")),
		new Truth(true, new Text("Honey can stay good for a very long time.", "はちみつはとても長く保存できる。")),
		new Truth(false, new Text("The Sun goes around the Earth.", "太陽は地球のまわりを回っている。")),
		new Truth(true, new Text("Bananas are berries for botanists.", "植物学では、バナナはベリー（液果）の一種だ。")),
		new Truth(false, new Text("Spiders have six legs.", "クモの足は6本だ。")),
		new Truth(true, new Text("Mount Everest is the highest mountain above sea level.", "海抜で世界一高い山はエベレストだ。")),
		new Truth(false, new Text("Australia is north of the equator.", "オーストラリアは赤道より北にある。")),
		new Truth(true, new Text("Water boils at a lower temperature on a high mountain.", "高い山では、水は低い温度で沸騰する。")),
		new Truth(false, new Text("Penguins live at the North Pole in the wild.", "野生のペンギンは北極にすんでいる。")),
		new Truth(true, new Text("An adult human usually has 206 bones.", "大人の骨はふつう206本ある。")),
		new Truth(false, new Text("Gold is lighter than water.", "金は水より軽い。")),
		new Truth(true, new Text("The Pacific is the largest ocean.", "世界でいちばん広い海は太平洋だ。")),
		new Truth(false, new Text("A year on Mars is shorter than on Earth.", "火星の1年は地球の1年より短い。")),
		new Truth(true, new Text("Whales are mammals.", "クジラはほ乳類だ。")),
		new Truth(false, new Text("Tomatoes grow under the ground.", "トマトは土の中で育つ。")),
		new Truth(true, new Text("Light is faster than sound.", "光は音より速い。")),
		new Truth(false, new Text("There are 50 minutes in an hour.", "1時間は50分だ。")),
		new Truth(true, new Text("Koalas eat eucalyptus leaves.", "コアラはユーカリの葉を食べる。")),
		new Truth(false, new Text("The Moon makes its own light.", "月は自分で光を出している。")),
		new Truth(true, new Text("The Nile flows through Egypt.", "ナイル川はエジプトを流れている。")),
		new Truth(false, new Text("Sharks have bones like people.", "サメには人間と同じような硬い骨がある。"))
	};
	public static readonly Who[] WHO =
	{
		new Who(new Text("I have a long neck and eat leaves from tall trees.", "首が長く、高い木の葉を食べます。"), new Text("Giraffe", "キリン")),
		new Who(new Text("I carry my baby in a pouch and jump.", "おなかの袋で子どもを育て、はねて進みます。"), new Text("Kangaroo", "カンガルー")),
		new Who(new Text("I am black and white and love bamboo.", "白黒で、竹が大好きです。"), new Text("Panda", "パンダ")),
		new Who(new Text("I cannot fly, but I swim very well. I wear a tuxedo.", "飛べないけれど泳ぎは得意。タキシード姿です。"), new Text("Penguin", "ペンギン")),
		new Who(new Text("I have a trunk and big ears.", "長い鼻と大きな耳があります。"), new Text("Elephant", "ゾウ")),
		new Who(new Text("I can change my color and look in two directions.", "体の色を変え、左右の目を別々に動かせます。"), new Text("Chameleon", "カメレオン")),
		new Who(new Text("I carry my house on my back and live for a long time.", "こうらを背負い、とても長生きです。"), new Text("Turtle", "カメ")),
		new Who(new Text("My hump stores fat, and I live in the desert.", "背中のこぶに脂肪をため、砂漠でくらします。"), new Text("Camel", "ラクダ")),
		new Who(new Text("I have eight arms and squirt ink.", "8本のうでがあり、すみをはきます。"), new Text("Octopus", "タコ")),
		new Who(new Text("I hang upside down and fly at night.", "さかさまにぶら下がり、夜に飛びます。"), new Text("Bat", "コウモリ")),
		new Who(new Text("I make honey.", "はちみつを作ります。"), new Text("Bee", "ミツバチ")),
		new Who(new Text("I have black and white stripes and look like a horse.", "白黒のしま模様で、馬に似ています。"), new Text("Zebra", "シマウマ"))
	};
	public static readonly Text[] FAKES =
	{
		new Text("The Eiffel Tower is painted blue every summer.", "エッフェル塔は毎年夏に青くぬられる。"),
		new Text("Penguins can fly for short distances.", "ペンギンは短い距離なら飛べる。"),
		new Text("The Great Wall of China is made of glass bricks.", "万里の長城はガラスのレンガでできている。"),
		new Text("It snows every day in Cairo.", "カイロでは毎日雪が降る。"),
		new Text("Lake Baikal is less than ten meters deep.", "バイカル湖の深さは10メートルもない。"),
		new Text("Sydney is the capital of Australia.", "オーストラリアの首都はシドニーだ。"),
		new Text("Kangaroos lay eggs.", "カンガルーは卵を産む。"),
		new Text("The Statue of Liberty stands in London.", "自由の女神像はロンドンに立っている。"),
		new Text("New York is the capital of the United States.", "アメリカの首都はニューヨークだ。"),
		new Text("Hawaii is in Europe.", "ハワイはヨーロッパにある。")
	};
	public static readonly Text[] FACTS =
	{
		new Text("The Eiffel Tower grows about 15 cm in summer, because the iron gets warm.", "エッフェル塔は夏になると、鉄があたたまって約15cm高くなります。"),
		new Text("Spain has more than 40 World Heritage sites.", "スペインには世界遺産が40か所以上あります。"),
		new Text("Greece has thousands of islands. People live on only about 200 of them.", "ギリシャには数千の島があり、人が住むのは約200島だけです。"),
		new Text("The Great Pyramid was the tallest building in the world for more than 3,800 years.", "大ピラミッドは3800年以上、世界一高い建物でした。"),
		new Text("Nairobi in Kenya has a national park with lions and giraffes right next to the city.", "ケニアのナイロビには、街のすぐ隣にライオンやキリンのいる国立公園があります。"),
		new Text("The number zero as we use it today was first written about in India.", "いま使われている数字のゼロは、インドで生まれたとされています。"),
		new Text("The full name of Bangkok, the capital of Thailand, is one of the longest place names in the world.", "タイの首都バンコクの正式名は、世界でも特に長い地名です。"),
		new Text("The Great Wall is not one wall but many, built over some 2,000 years.", "万里の長城は1つの壁ではなく、約2000年かけて造られた多くの壁の集まりです。"),
		new Text("The Great Barrier Reef in Australia is the largest coral reef system in the world.", "オーストラリアのグレートバリアリーフは、世界最大のサンゴ礁です。"),
		new Text("The Statue of Liberty was a present from France.", "自由の女神像は、フランスからの贈り物です。"),
		new Text("The potato comes from the Andes. Peru grows thousands of kinds.", "じゃがいもはアンデス生まれ。ペルーには数千種類もあります。"),
		new Text("Brazil shares a border with almost every country in South America. Only Chile and Ecuador have none.", "ブラジルは南米のほとんどの国と接しています。接していないのはチリとエクアドルだけです。"),
		new Text("Finland has more saunas than cars, people like to say. There are about three million of them.", "フィンランドには約300万のサウナがあり、「車より多い」とも言われます。"),
		new Text("The Hollywood Sign first read \"Hollywoodland\".", "ハリウッドサインは、もともと「HOLLYWOODLAND」と書かれていました。"),
		new Text("Hong Kong has more skyscrapers than any other city in the world.", "香港は、超高層ビルの数が世界でいちばん多い街です。"),
		new Text("A ship going through the Panama Canal is lifted 26 meters above the sea and lowered again.", "パナマ運河を通る船は、海面から26m持ち上げられ、また下ろされます。"),
		new Text("In 1893 New Zealand became the first country where women could vote for parliament.", "1893年、ニュージーランドは世界で初めて女性が国会の選挙で投票できる国になりました。"),
		new Text("South Africa has twelve official languages, and one of them is a sign language.", "南アフリカには公用語が12あり、その1つは手話です。")
	};
	public static readonly Text[] CROWD =
	{
		new Text("Do you drink coffee in the morning?", "朝、コーヒーを飲む？"),
		new Text("Do you like rainy days?", "雨の日は好き？"),
		new Text("Do you sing in the shower?", "お風呂で歌う？"),
		new Text("Would you try skydiving?", "スカイダイビングをしてみたい？"),
		new Text("Do you like spicy food?", "辛い食べ物は好き？"),
		new Text("Do you get up early on Sundays?", "日曜日も早起きする？")
	};
	public static readonly Height[] HEIGHTS =
	{
		new Height(new Text("Eiffel Tower", "エッフェル塔"), 330),
		new Height(new Text("Burj Khalifa", "ブルジュ・ハリファ"), 828),
		new Height(new Text("Mount Fuji", "富士山"), 3776),
		new Height(new Text("Mount Everest", "エベレスト"), 8849),
		new Height(new Text("Kilimanjaro", "キリマンジャロ"), 5895),
		new Height(new Text("Tokyo Skytree", "東京スカイツリー"), 634),
		new Height(new Text("Tokyo Tower", "東京タワー"), 333),
		new Height(new Text("Statue of Liberty", "自由の女神像（台座こみ）"), 93),
		new Height(new Text("Empire State Building (with antenna)", "エンパイアステートビル（アンテナこみ）"), 443),
		new Height(new Text("Mont Blanc", "モンブラン"), 4806),
		new Height(new Text("Table Mountain", "テーブルマウンテン"), 1085),
		new Height(new Text("A giraffe", "キリン"), 5),
		new Height(new Text("Leaning Tower of Pisa", "ピサの斜塔"), 56),
		new Height(new Text("Great Pyramid of Giza", "ギザの大ピラミッド"), 139)
	};
	public static readonly Guess[] GUESSES =
	{
		new Guess(new Text("How tall is the Eiffel Tower?", "エッフェル塔の高さは？"), 330, 100, 1000, new Text("m", "m")),
		new Guess(new Text("How tall is Mount Fuji?", "富士山の高さは？"), 3776, 1000, 9000, new Text("m", "m")),
		new Guess(new Text("How many bones does an adult usually have?", "大人の骨はふつう何本？"), 206, 50, 500, new Text("bones", "本")),
		new Guess(new Text("How many keys does a standard piano have?", "一般的なピアノの鍵盤の数は？"), 88, 40, 140, new Text("keys", "鍵")),
		new Guess(new Text("How many squares are there on a chessboard (8 × 8)?", "チェス盤（8×8）のマスの数は？"), 64, 20, 120, new Text("squares", "マス")),
		new Guess(new Text("How many hours are there in a week?", "1週間は何時間？"), 168, 80, 300, new Text("hours", "時間")),
		new Guess(new Text("How long is a marathon?", "マラソンの距離は？"), 42, 10, 100, new Text("km", "km")),
		new Guess(new Text("How tall is the Burj Khalifa?", "ブルジュ・ハリファの高さは？"), 828, 200, 1500, new Text("m", "m")),
		new Guess(new Text("In which year were the first modern Olympic Games held?", "最初の近代オリンピックは西暦何年？"), 1896, 1800, 2000, new Text("", "年")),
		new Guess(new Text("How many minutes are there in a day?", "1日は何分？"), 1440, 500, 3000, new Text("minutes", "分"))
	};
	public static readonly Swatch[] SWATCHES =
	{
		new Swatch("#d3263c", new Text("RED", "あか")),
		new Swatch("#1f62d6", new Text("BLUE", "あお")),
		new Swatch("#12834d", new Text("GREEN", "みどり")),
		new Swatch("#7a3fe0", new Text("PURPLE", "むらさき"))
	};
	public static readonly FlagDef[] FLAGS =
	{
		new FlagDef(new Text("France", "フランス"), 'v', new string[] { "#1b3f94", "#fff", "#e1323d" }),
		new FlagDef(new Text("Italy", "イタリア"), 'v', new string[] { "#0a8f48", "#fff", "#cf2a37" }),
		new FlagDef(new Text("Ireland", "アイルランド"), 'v', new string[] { "#169b62", "#fff", "#ff883e" }),
		new FlagDef(new Text("Belgium", "ベルギー"), 'v', new string[] { "#111", "#fdda24", "#ef3340" }),
		new FlagDef(new Text("Nigeria", "ナイジェリア"), 'v', new string[] { "#008751", "#fff", "#008751" }),
		new FlagDef(new Text("Germany", "ドイツ"), 'h', new string[] { "#111", "#d00", "#fc0" }),
		new FlagDef(new Text("Ukraine", "ウクライナ"), 'h', new string[] { "#0057b7", "#ffd700" }),
		new FlagDef(new Text("Poland", "ポーランド"), 'h', new string[] { "#fff", "#dc143c" }),
		new FlagDef(new Text("Austria", "オーストリア"), 'h', new string[] { "#d8232f", "#fff", "#d8232f" }),
		new FlagDef(new Text("Hungary", "ハンガリー"), 'h', new string[] { "#ce2939", "#fff", "#477050" }),
		new FlagDef(new Text("Bulgaria", "ブルガリア"), 'h', new string[] { "#fff", "#00966e", "#d62612" }),
		new FlagDef(new Text("Estonia", "エストニア"), 'h', new string[] { "#0072ce", "#111", "#fff" }),
		new FlagDef(new Text("Lithuania", "リトアニア"), 'h', new string[] { "#fdb913", "#006a44", "#c1272d" }),
		new FlagDef(new Text("Armenia", "アルメニア"), 'h', new string[] { "#d90012", "#0033a0", "#f2a800" }),
		new FlagDef(new Text("Japan", "日本"), 'o', new string[] { "#fff", "#bc002d" }),
		new FlagDef(new Text("Bangladesh", "バングラデシュ"), 'o', new string[] { "#006a4e", "#f42a41" }),
		new FlagDef(new Text("Sweden", "スウェーデン"), 'x', new string[] { "#006aa7", "#fecc00" }),
		new FlagDef(new Text("Denmark", "デンマーク"), 'x', new string[] { "#c8102e", "#fff" }),
		new FlagDef(new Text("Finland", "フィンランド"), 'x', new string[] { "#fff", "#18447e" }),
		new FlagDef(new Text("Norway", "ノルウェー"), 'x', new string[] { "#ba0c2f", "#fff", "#00205b" }),
		new FlagDef(new Text("Switzerland", "スイス"), 'p', new string[] { "#da291c", "#fff" })
	};
	public static readonly Shape[] SHAPES =
	{
		new Shape("star", new Text("Star", "星"), new[] { new[] { new P2(50, 5), new P2(61.16791979355699, 36.628677106876), new P2(94.69965626587222, 37.47620126437747), new P2(68.07007380960792, 57.871322893124), new P2(77.62590685774623, 90.02379873562253), new P2(50, 71), new P2(22.374093142253766, 90.02379873562253), new P2(31.929926190392084, 57.871322893124), new P2(5.300343734127779, 37.47620126437748), new P2(38.83208020644301, 36.628677106876), new P2(49.99999999999999, 5) } }),
		new Shape("heart", new Text("Heart", "ハート"), new[] { new[] { new P2(50, 30.5), new P2(50.17762958642129, 29.06845616982291), new P2(51.36919426949878, 25.181219501093146), new P2(54.34168464003263, 19.943110809885383), new P2(59.422671190754286, 14.84235787943918), new P2(66.4048773235279, 11.340855018385184), new P2(74.56919426949878, 10.497472491937785), new P2(82.82166683622188, 12.736930342439074), new P2(89.91507569366402, 17.823163609940398), new P2(94.70722993329586, 25.025105566901544), new P2(96.4, 33.4), new P2(94.70722993329585, 42.08655402791371), new P2(89.91507569366405, 50.50764212056082), new P2(82.82166683622188, 58.4249987737045), new P2(74.56919426949878, 65.84873610381403), new P2(66.4048773235279, 72.8591449816148), new P2(59.422671190754286, 79.4268363900596), new P2(54.34168464003263, 85.31036293922165), new P2(51.369194269498784, 90.07257190315502), new P2(50.17762958642129, 93.20448137011122), new P2(50, 94.3), new P2(49.82237041357871, 93.20448137011124), new P2(48.630805730501216, 90.07257190315502), new P2(45.65831535996738, 85.31036293922166), new P2(40.57732880924572, 79.4268363900596), new P2(33.5951226764721, 72.85914498161482), new P2(25.43080573050123, 65.84873610381405), new P2(17.178333163778127, 58.42499877370451), new P2(10.08492430633597, 50.50764212056083), new P2(5.292770066704151, 42.08655402791371), new P2(3.6000000000000014, 33.40000000000001), new P2(5.292770066704136, 25.02510556690155), new P2(10.084924306335957, 17.823163609940405), new P2(17.178333163778106, 12.736930342439088), new P2(25.43080573050121, 10.497472491937785), new P2(33.59512267647209, 11.340855018385184), new P2(40.57732880924571, 14.842357879439163), new P2(45.65831535996736, 19.94311080988537), new P2(48.630805730501216, 25.18121950109314), new P2(49.82237041357871, 29.068456169822916), new P2(50, 30.5) } }),
		new Shape("house", new Text("House", "家"), new[] { new[] { new P2(15, 92), new P2(15, 48), new P2(50, 12), new P2(85, 48), new P2(85, 92), new P2(15, 92) } }),
		new Shape("fish", new Text("Fish", "魚"), new[] { new[] { new P2(66, 50), new P2(52, 34), new P2(30, 28), new P2(12, 40), new P2(6, 50), new P2(12, 60), new P2(30, 72), new P2(52, 66), new P2(66, 50), new P2(92, 30), new P2(92, 70), new P2(66, 50) } }),
		new Shape("tree", new Text("Tree", "木"), new[] { new[] { new P2(42, 95), new P2(42, 72), new P2(12, 72), new P2(50, 8), new P2(88, 72), new P2(58, 72), new P2(58, 95), new P2(42, 95) } }),
		new Shape("boat", new Text("Sailing boat", "ヨット"), new[] { new[] { new P2(10, 70), new P2(90, 70), new P2(74, 92), new P2(26, 92), new P2(10, 70) }, new[] { new P2(48, 70), new P2(48, 10), new P2(82, 60), new P2(48, 60) } }),
		new Shape("arrow", new Text("Arrow (up)", "上向きの矢印"), new[] { new[] { new P2(50, 6), new P2(86, 46), new P2(64, 46), new P2(64, 94), new P2(36, 94), new P2(36, 46), new P2(14, 46), new P2(50, 6) } }),
		new Shape("bolt", new Text("Lightning", "いなずま"), new[] { new[] { new P2(58, 5), new P2(22, 55), new P2(47, 55), new P2(38, 95), new P2(78, 40), new P2(53, 40), new P2(58, 5) } }),
		new Shape("umbrella", new Text("Umbrella", "かさ"), new[] { new[] { new P2(8, 50.00000000000001), new P2(8.359315822299962, 44.51789992675784), new P2(9.43111529585913, 39.129600105694145), new P2(11.19705963452595, 33.927295840666254), new P2(13.626933041053576, 28.999999999999996), new P2(16.67915970776812, 24.432019981633733), new P2(20.301515190165, 20.301515190165006), new P2(24.432019981633722, 16.679159707768136), new P2(28.999999999999982, 13.626933041053583), new P2(33.92729584066624, 11.19705963452595), new P2(39.12960010569414, 9.43111529585913), new P2(44.517899926757835, 8.359315822299962), new P2(49.99999999999999, 8), new P2(55.48210007324219, 8.359315822299962), new P2(60.87039989430589, 9.431115295859136), new P2(66.07270415933378, 11.197059634525964), new P2(71, 13.626933041053576), new P2(75.56798001836626, 16.67915970776812), new P2(79.69848480983498, 20.301515190165), new P2(83.32084029223186, 24.432019981633722), new P2(86.37306695894641, 28.999999999999982), new P2(88.80294036547406, 33.92729584066624), new P2(90.56888470414087, 39.12960010569413), new P2(91.64068417770004, 44.51789992675783), new P2(92, 49.99999999999999), new P2(8, 50) }, new[] { new P2(50, 50), new P2(50, 94) } }),
		new Shape("moon", new Text("Crescent moon", "三日月"), new[] { new[] { new P2(74.99707960683466, 82.17386661099707), new P2(68.46877270734419, 86.67464170043222), new P2(61.210879758367774, 89.86819103006742), new P2(53.48210007324217, 91.64068417770004), new P2(45.55791718576002, 91.92894264739326), new P2(37.720779553918405, 90.72269179488087), new P2(30.25003300689063, 88.0649270555393), new P2(23.4119637816625, 84.05038142114893), new P2(17.450307053931954, 78.8221487904868), new P2(12.577559275858803, 72.5665835505666), new P2(8.967403982473463, 65.50665818713276), new P2(6.748521040233506, 57.894015684804685), new P2(6, 50.00000000000001), new P2(6.748521040233506, 42.1059843151953), new P2(8.96740398247345, 34.49334181286727), new P2(12.577559275858796, 27.43341644943341), new P2(17.45030705393196, 21.177851209513186), new P2(23.411963781662507, 15.94961857885108), new P2(30.250033006890604, 11.935072944460714), new P2(37.72077955391838, 9.277308205119134), new P2(45.55791718575996, 8.071057352606736), new P2(53.48210007324219, 8.359315822299962), new P2(61.210879758367795, 10.131808969932585), new P2(68.46877270734414, 13.325358299567753), new P2(74.99707960683465, 17.82613338900292), new P2(71.0841201138075, 17.90012893065802), new P2(66.42541185606869, 17.502784353844774), new P2(61.75789875284832, 17.77804200535116), new P2(57.178185379385084, 18.720204815256462), new P2(52.7810591000365, 20.30977262661547), new P2(48.657528232742635, 22.513845794620867), new P2(44.892938429269016, 25.286806117999006), new P2(41.56520625693324, 28.571261009247763), new P2(38.743206541773716, 32.299231362011625), new P2(36.48534685068486, 36.39355853003359), new P2(34.83835861678372, 40.769501297122524), new P2(33.83632992836072, 45.33648978528668), new P2(33.5, 50.00000000000001), new P2(33.83632992836072, 54.66351021471333), new P2(34.83835861678372, 59.23049870287748), new P2(36.485346850684856, 63.60644146996641), new P2(38.743206541773716, 67.70076863798838), new P2(41.56520625693322, 71.42873899075224), new P2(44.89293842926904, 74.71319388200101), new P2(48.65752823274263, 77.48615420537914), new P2(52.7810591000365, 79.69022737338453), new P2(57.178185379385084, 81.27979518474353), new P2(61.757898752848334, 82.22195799464885), new P2(66.42541185606869, 82.49721564615523), new P2(71.0841201138075, 82.09987106934199) } }),
		new Shape("cup", new Text("Cup", "カップ"), new[] { new[] { new P2(18, 22), new P2(70, 22), new P2(64, 84), new P2(24, 84), new P2(18, 22) }, new[] { new P2(70.77837084267088, 32.24307595180467), new P2(72.75577610565772, 32.723135346778285), new P2(74.6562606174259, 33.45028541197784), new P2(76.44908561040589, 34.41276509557474), new P2(78.10525362083996, 35.59500708349655), new P2(79.59797749881261, 36.97788958787672), new P2(80.90311366827973, 38.539045626182684), new P2(81.99955262947351, 40.253224788687795), new P2(82.86956038762916, 42.09270164299705), new P2(83.49906528570548, 44.02772417002054), new P2(83.87788560181735, 46.02699497831325), new P2(83.99989423017911, 48.05817751353645), new P2(83.86311778198096, 50.088419075520825), new P2(83.4697685033234, 52.08488218356215), new P2(82.82620849396329, 54.01527569555469), new P2(81.94284680560418, 55.84837709054893), new P2(80.8339710840807, 57.55453746724458), new P2(79.5175164784858, 59.10616109048523), new P2(78.01477555494495, 60.47815172948611), new P2(76.35005390694229, 61.64831856864272), new P2(74.55027703241748, 62.59773512564823), new P2(72.64455483607139, 63.311045371715345), new P2(70.66371080069639, 63.77671210266111), new P2(68.63978344279595, 63.98720354365716), new P2(66.60550811603747, 63.939115169467925) } })
	};
	public static readonly string[] PIXELS =
	{
		"0101011111111110111000100",
		"0010001110111110010000100",
		"0111010101111110111001010",
		"1000101010001000101010001",
		"0010001110011101111101010",
		"1111110001101011000111111"
	};
	public static readonly string[][] WORDS_EN =
	{
		new[] { "F", "R", "A", "N", "C", "E" },
		new[] { "S", "P", "A", "I", "N" },
		new[] { "G", "R", "E", "E", "C", "E" },
		new[] { "E", "G", "Y", "P", "T" },
		new[] { "K", "E", "N", "Y", "A" },
		new[] { "I", "N", "D", "I", "A" },
		new[] { "C", "H", "I", "N", "A" },
		new[] { "P", "E", "R", "U" },
		new[] { "B", "R", "A", "Z", "I", "L" },
		new[] { "F", "I", "N", "L", "A", "N", "D" },
		new[] { "P", "A", "N", "A", "M", "A" }
	};
	public static readonly string[][] WORDS_JA =
	{
		new[] { "フ", "ラ", "ン", "ス" },
		new[] { "ス", "ペ", "イ", "ン" },
		new[] { "ギ", "リ", "シ", "ャ" },
		new[] { "エ", "ジ", "プ", "ト" },
		new[] { "ケ", "ニ", "ア" },
		new[] { "イ", "ン", "ド" },
		new[] { "ア", "メ", "リ", "カ" },
		new[] { "ペ", "ル", "ー" },
		new[] { "ブ", "ラ", "ジ", "ル" },
		new[] { "フ", "ィ", "ン", "ラ", "ン", "ド" },
		new[] { "パ", "ナ", "マ" }
	};
}
}
