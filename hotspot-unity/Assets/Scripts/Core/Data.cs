// Written by Tools/data_to_cs.py from the data of the live game; the tables of the mini-games were taken out by hand on 2027-01-01.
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
}
}
