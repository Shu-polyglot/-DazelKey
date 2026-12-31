using System;
using System.Collections.Generic;
using System.Linq;

namespace HotSpot.Core
{
public readonly struct Outcome { public readonly int Pts; public readonly Text Words; public Outcome(int pts, Text words) { Pts = pts; Words = words; } }
public sealed class Option { public Text Label, Note; public Func<Rand, Outcome> Play; }
/** Best: the option with the best odds, or -1 */
public sealed class Ask { public Text Words; public List<Option> Options = new List<Option>(); public int Best = -1; }
/** Games of choice and luck: people and computer travelers use exactly the same chances. */
public static class Chance
{
	public const int Tiles = 9, Bombs = 3, BombGold = 3, HuntMax = 20, HuntTries = 5, HuntRounds = 2, BoxRounds = 3, BoxOpen = 3, Races = 3, RaceFirst = 5, RaceSecond = 2;
	public static int Roll(Rand r, int n) => (int)(r() * n); public static int HuntPoints(int n) => 12 - 2 * n; public static int Round(double x) => (int)Math.Floor(x + 0.5);
	public static List<T> Shuffled<T>(IEnumerable<T> from, Rand r) { List<T> a = new List<T>(from); for (int i = a.Count - 1; i > 0; i--) { int k = Roll(r, i + 1); T t = a[i]; a[i] = a[k]; a[k] = t; } return a; }
	public static string Percent(double p) { int t = Round(p * 1000); return t / 10 + (t % 10 != 0 ? "." + t % 10 : "") + "%"; }
	static Text Points(int n) { string s = (n > 0 ? "+" : "") + n; return new Text(s + " pt", s + "点"); }
	static Option Bet(string en, string ja, double p, int n) => new Option { Label = new Text(en, ja), Note = new Text(Percent(p) + ": +" + n + (p < 1 ? ", else 0" : ""), Percent(p) + "で+" + n + "点" + (p < 1 ? "、外れ0点" : "")), Play = r => { int got = r() < p ? n : 0; return new Outcome(got, Points(got)); } };
	static List<int> Locals(Rand r, double[] w) { List<int> o = new List<int>(); for (int i = 0; i < 3; i++) { double x = r(); int k = 0; while (k < w.Length - 1 && x >= w[k]) x -= w[k++]; o.Add(k); } return o; }
	static readonly string[][] Tastes = { new[] { "Beach", "海", "Mountains", "山", "City", "街" }, new[] { "Tea", "お茶", "Coffee", "コーヒー", "Juice", "ジュース" }, new[] { "Cat", "ネコ", "Dog", "イヌ", "Rabbit", "ウサギ" }, new[] { "Spring", "春", "Summer", "夏", "Winter", "冬" }, new[] { "Pizza", "ピザ", "Sushi", "すし", "Curry", "カレー" } };
	static readonly Text[] Colors = { new Text("Red", "赤"), new Text("Blue", "青"), new Text("Green", "緑"), new Text("Yellow", "黄") }; static readonly double[] Quarters = { 0.25, 0.25, 0.25, 0.25 }, Thirds = { 0.5, 0.3, 0.2 }, Lies = { 0.2, 0.35, 0.65, 0.8 }; static readonly int[] Bids = { 1, 2, 4, 6 };
	public static int PickRounds(string g) => g == "bluff_master" ? 5 : g == "trust_or_steal" ? 4 : 3;
	public static Ask PickAsk(string g, Rand r, int last)
	{
		Ask a = new Ask(); switch (g)
		{
		case "roulette": a.Words = new Text("Where do you place your chip?", "どこに賭ける？"); a.Options.Add(Bet("Red", "赤", 0.5, 4)); a.Options.Add(Bet("Dozen", "12個の数字", 1.0 / 3, 6)); a.Options.Add(Bet("Corner", "4個の数字", 0.1, 20)); break;
		case "safe_risk": a.Words = new Text("Safe or risky?", "安全？それとも勝負？"); a.Options.Add(Bet("Safe", "安全", 1, 3)); a.Options.Add(Bet("Risk", "勝負", 0.5, 7)); a.Options.Add(Bet("Big risk", "大勝負", 0.2, 17)); break;
		case "bluff_master":
		{
			double lie = Lies[Roll(r, 4)]; int n = 2 + Roll(r, 9); a.Words = new Text("\"My card is a " + n + ".\" This traveler lies " + Percent(lie) + " of the time.", "「私のカードは" + n + "です」— この人がうそをつく確率は" + Percent(lie)); a.Best = lie < 0.5 ? 0 : 1;
			for (int k = 0; k < 2; k++) { int me = k; a.Options.Add(new Option { Label = k == 0 ? new Text("Believe", "信じる") : new Text("It's a lie", "うそだ"), Play = q => { bool lied = q() < lie, ok = lied == (me == 1); return new Outcome(ok ? 2 : 0, new Text("It was " + (lied ? "a lie" : "true") + ". " + (ok ? "+2" : "0"), (lied ? "うそ" : "本当") + "でした。" + (ok ? "+2" : "0") + "点")); } }); } break;
		}
		case "same_wavelength":
		{
			string[] t = Tastes[Roll(r, 5)]; List<int> T = Shuffled(new[] { 0, 1, 2 }, r); a.Words = new Text("Pick what the 3 others pick. +3 for each match.", "ほかの3人と同じものをえらぼう。1人一致ごとに+3点。"); a.Best = 0;
			for (int i = 0; i < 3; i++) { int me = i; a.Options.Add(new Option { Label = new Text(t[T[i] * 2], t[T[i] * 2 + 1]), Note = new Text("each picks it with " + Percent(Thirds[i]), "1人がえらぶ確率 " + Percent(Thirds[i])), Play = q => { int n = Locals(q, Thirds).Count(x => x == me); return new Outcome(n * 3, new Text(n + " matched. +" + n * 3, n + "人一致。+" + n * 3 + "点")); } }); } break;
		}
		case "dont_match":
			a.Words = new Text("Pick what nobody else picks. The 3 others pick at random (25% each).", "だれともかぶらない色をえらぼう。ほかの3人はランダム（各25%）。");
			for (int i = 0; i < 4; i++) { int me = i; a.Options.Add(new Option { Label = Colors[i], Play = q => { int n = Locals(q, Quarters).Count(x => x == me); return new Outcome(n > 0 ? 0 : 5, n > 0 ? new Text(n + " had the same. 0", n + "人とかぶった。0点") : new Text("Only you! +5", "ひとりだけ！+5点")); } }); } break;
		case "silent_auction":
		{
			int v = 7 + Roll(r, 4); a.Best = 3; a.Words = new Text("A prize worth " + v + ". The highest bid gets " + v + " minus the bid. A tie gets nothing. The 3 others bid 1, 2, 4 or 6 (25% each).", v + "点の賞品。最高額の人が「" + v + "−入札額」を獲得、同額なら0点。ほかの3人は1・2・4・6のどれか（各25%）。");
			for (int i = 0; i < 4; i++) { int me = i; a.Options.Add(new Option { Label = new Text("Bid " + Bids[i], Bids[i] + "で入札"), Play = q => { int top = Locals(q, Quarters).Max(), n = top < me ? v - Bids[me] : 0; return new Outcome(n, top < me ? new Text("You won it. +" + n, "落札！+" + n + "点") : new Text("Highest other bid: " + Bids[top] + ". 0", "ほかの最高額は" + Bids[top] + "。0点")); } }); } break;
		}
		default: // trust_or_steal
		{
			double p = last == 1 ? 0.2 : 0.8; a.Words = new Text("Your partner trusts you with " + Percent(p) + " this time. After a steal it drops to 20%, after trust it is 80%.", "相手が協力する確率は今回" + Percent(p) + "。裏切った次は20%、協力した次は80%になります。");
			for (int k = 0; k < 2; k++) { bool steal = k == 1; a.Options.Add(new Option { Label = steal ? new Text("Steal", "裏切る") : new Text("Trust", "協力する"), Note = steal ? new Text("6 if they trust, 1 if both steal", "相手が協力なら6点、両方裏切りなら1点") : new Text("4 if both trust, 0 if they steal", "両方協力なら4点、裏切られたら0点"), Play = q => { bool t = q() < p; int n = steal ? (t ? 6 : 1) : t ? 4 : 0; return new Outcome(n, new Text("They " + (t ? "trusted" : "stole") + ". +" + n, "相手は" + (t ? "協力" : "裏切り") + "。+" + n + "点")); } }); } break;
		}
		}
		return a;
	}
	public static int BoxOf(Rand r) { double left = r(); if (left < 0.5) return 2; left -= 0.5; return left < 0.3 ? 5 : 10; }
	public static List<double> Racers(Rand r) => Shuffled(new[] { 1, 0.88, 0.76 }, r);
	public static List<double> RaceFinish(List<double> v, Rand r) { List<double> f = new List<double>(); foreach (double x in v) f.Add(x + (r() - 0.5) * 2 * 0.16); return f; }

	static int PlayPicks(string id, Rand r) { int sum = 0, last = -1; for (int i = 0; i < PickRounds(id); i++) { Ask a = PickAsk(id, r, last); int k = a.Best >= 0 && r() < 0.4 ? a.Best : Roll(r, a.Options.Count); sum += a.Options[k].Play(r).Pts; last = k; } return sum; }
	static int TwoDice(Rand r) { int a = Roll(r, 6), b = Roll(r, 6); return 2 + a + b; }
	static int CpuBomb(Rand r) { int tiles = Tiles, sum = 0, stop = 2 + Roll(r, 3); for (int i = 0; i < stop; i++) { if (r() < (double)Bombs / tiles) return sum / 2; sum += BombGold; tiles--; } return sum; }
	static int CpuHunt(Rand r) { int sum = 0; for (int k = 0; k < HuntRounds; k++) { int x = 1 + Roll(r, HuntMax), lo = 1, hi = HuntMax; for (int n = 1; n <= HuntTries; n++) { int g = lo + (int)((hi - lo + 1) * (0.25 + r() * 0.5)); if (g == x) { sum += HuntPoints(n); break; } if (g < x) lo = g + 1; else hi = g - 1; } } return sum; }
	static int CpuBoxes(Rand r) { int sum = 0; for (int i = 0; i < BoxRounds; i++) { int v = BoxOf(r); for (int k = 1; k < BoxOpen; k++) { if (v < 5 || (v == 5 && r() < 0.3)) v = BoxOf(r); else break; } sum += v; } return sum; }
	static int CpuRace(Rand r) { int sum = 0; for (int i = 0; i < Races; i++) { List<double> v = Racers(r), f = RaceFinish(v, r), seen = new List<double>(); foreach (double x in v) seen.Add(x + (r() - 0.5) * 0.4); double mine = f[seen.IndexOf(seen.Max())]; int place = f.Count(x => x > mine); sum += place == 0 ? RaceFirst : place == 1 ? RaceSecond : 0; } return sum; }
	/** chara -1 = a person who skipped */
	public static int CpuScore(MiniDef g, int chara, Rand r)
	{
		if (g.Chance) switch (g.Engine) { case Engine.Hunt: return CpuHunt(r); case Engine.Bomb: return CpuBomb(r); case Engine.Dice: { int d = TwoDice(r); return d < 7 ? TwoDice(r) : d; } case Engine.Boxes: return CpuBoxes(r); case Engine.Race: return CpuRace(r); default: return PlayPicks(g.Arg != "" ? g.Arg : g.Id, r); }
		double skill = chara < 0 ? 0.5 : Data.SKILL[(int)g.Cat][chara], a = r(), b = r(), x = Math.Max(0, Math.Min(1, skill + (a + b - 1) * 0.45)); return Round(g.CpuLow + (g.CpuHigh - g.CpuLow) * x);
	}
	/** All 50 in random order, never the same kind twice in a row while there is a choice, lately played ones at the end */
	public static List<int> MiniOrder(Rand r, List<int> recent)
	{
		List<int> pool = new List<int>(), late = new List<int>(), o = new List<int>(); for (int i = 0; i < Data.MINIS.Length; i++) (recent.Contains(i) ? late : pool).Add(i); pool = Shuffled(pool, r); foreach (int i in recent) if (late.Contains(i) && !pool.Contains(i)) pool.Add(i);
		while (pool.Count > 0) { int last = o.Count > 0 ? o[o.Count - 1] : -1, k = 0; bool only = recent.Contains(pool[0]); for (int i = 0; i < pool.Count; i++) if ((last < 0 || Data.MINIS[pool[i]].Cat != Data.MINIS[last].Cat) && (!recent.Contains(pool[i]) || only)) { k = i; break; } o.Add(pool[k]); pool.RemoveAt(k); } return o;
	}
}
}
