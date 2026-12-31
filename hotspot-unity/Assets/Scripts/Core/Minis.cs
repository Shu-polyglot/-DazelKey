using System;
using System.Collections.Generic;
using System.Linq;

/* The 25 engines behind the 50 mini-games. Same times, points and chances as world-trip/src/mini. */
namespace HotSpot.Core
{
/** Deals every card once before one comes back */
sealed class Deck { readonly int n; List<int> left = new List<int>(); public Deck(int n) { this.n = n; } public int Next(Rand r) { if (left.Count == 0) left = Chance.Shuffled(Enumerable.Range(0, n), r); int x = left[left.Count - 1]; left.RemoveAt(left.Count - 1); return x; } }
static class Pics
{
	static Item P(string id, string en, string ja) => new Item(new Text(en, ja), id); public static Item Copy(Item i) => new Item(i.Label, i.Pic);
	public static readonly Item[] Animals = { P("dog", "Dog", "イヌ"), P("cat", "Cat", "ネコ"), P("bear", "Bear", "クマ"), P("fox", "Fox", "キツネ"), P("frog", "Frog", "カエル"), P("monkey", "Monkey", "サル"), P("penguin", "Penguin", "ペンギン"), P("turtle", "Turtle", "カメ"), P("octopus", "Octopus", "タコ"), P("lion", "Lion", "ライオン"), P("cow", "Cow", "ウシ"), P("pig", "Pig", "ブタ") };
	public static readonly Item[] Things = { P("key", "key", "カギ"), P("hat", "hat", "帽子"), P("ball", "ball", "ボール"), P("apple", "apple", "りんご"), P("bicycle", "bicycle", "自転車"), P("guitar", "guitar", "ギター"), P("cactus", "cactus", "サボテン"), P("camera", "camera", "カメラ"), P("clock", "clock", "時計") };
	public static readonly Item[][] Odds = { new[] { P("smile", "Smile", "えがお"), P("sad", "Sad", "なきがお") }, new[] { P("moon", "Moon", "月"), P("sun", "Sun", "太陽") }, new[] { P("bear", "Bear", "クマ"), P("panda", "Panda", "パンダ") }, new[] { P("orange", "Orange", "みかん"), P("apple", "Apple", "りんご") }, new[] { P("clock", "3:00", "3:00"), P("clock2", "9:00", "9:00") }, new[] { P("smile", "Smile", "えがお"), P("laugh", "Laugh", "わらい") }, new[] { P("monkey", "Monkey", "サル"), P("bear", "Bear", "クマ") }, new[] { P("dog", "Dog", "イヌ"), P("fox", "Fox", "キツネ") }, new[] { P("pine", "Pine", "松"), P("leaf", "Leaf", "葉") }, new[] { P("car", "Car", "車"), P("taxi", "Taxi", "タクシー") }, new[] { P("die4", "4", "4"), P("die5", "5", "5") }, new[] { P("left", "Left", "左"), P("up", "Up", "上") } };
}
sealed class RedLightGame : Play
{
	double at, next = 1700, safe; bool on, green = true, warn; void Set(bool v) { on = v; V.Buttons[0].Label = v ? T("Stop!", "とまる") : T("Run!", "走る"); V.Buttons[0].Look = v ? Look.Chosen : Look.Normal; }
	protected override void Begin() { V.Bar = true; V.Buttons.Add(new Item(T("Run!", "走る"))); Show(); } protected override int Timeout() => (int)at; protected override void OnPress(int i) { if (i == Button) Set(!on); }
	void Show() { V.Digits = !green ? T("STOP", "とまれ") : warn ? T("Careful…", "そろそろ…") : T("GO", "すすめ"); V.AskColor = !green ? "#d9372b" : warn ? "#f0b429" : "#2e9e5b"; V.Needle = at; V.Info = (int)at + " / 100"; }
	protected override void Frame(double dt)
	{
		if (Now > next) { if (green && !warn) { warn = true; next = Now + 650; } else { green = !green; warn = false; next = Now + (green ? 1500 + Rnd(1500) : 1100 + Rnd(900)); if (!green) safe = Now + 380; } }
		if (on && green) at = Math.Min(100, at + dt * 0.0125); if (on && !green && Now > safe) { at = Math.Max(0, at - 15); Set(false); } Show(); if (at >= 100) End(100 + Math.Max(0, Round(Def.Sec - Now / 1000)));
	}
}
sealed class SignalGame : Play
{
	readonly List<int> t = new List<int>(); double go; int wait; bool live; Item C => V.Cells[0]; protected override void Begin() { V.Cells.Add(new Item()); Again(); } protected override int Timeout() => Mean(t, 3, 1500); protected override void OnPress(int i) { if (live) { t.Add(Round(Now - go)); Again(); } else if (wait > 0) { t.Add(1000); Again(); } }
	void Again()
	{
		int mine = ++wait; live = false; V.Info = t.Count + " / 3"; if (t.Count == 3) { C.Label = Same(Mean(t, 3, 0) + " ms"); C.Look = Look.Off; wait = 0; After(500, () => End(Mean(t, 3, 0))); return; }
		C.Look = Look.Bad; C.Label = T("Wait for green…", "緑になるまで待つ…"); After(1100 + Rnd(2300), () => { if (mine != wait) return; C.Look = Look.Good; C.Label = T("TAP!", "タップ！"); go = Now; live = true; });
	}
}
sealed class TargetsGame : Play
{
	int n; void Put(Item i) { double size = (74 - Math.Min(22, n)) / 3.4; i.Pic = "target"; i.W = i.H = size; i.X = R() * (100 - size); i.Y = R() * (100 - size); } protected override void Begin() { V.Arena = true; for (int k = 0; k < 2; k++) { V.Actors.Add(new Item()); Put(V.Actors[k]); } V.Info = "0"; } protected override int Timeout() => n;
	protected override void OnTouch(Touch t, double x, double y) { if (t != Core.Touch.Down) return; foreach (Item i in V.Actors) if (x >= i.X && x <= i.X + i.W && y >= i.Y && y <= i.Y + i.H) { n++; V.Info = n.ToString(); Put(i); return; } }
}
sealed class QuizGame : Play
{
	string bank; Deck d, d2; int n, right, k; bool used; static readonly int[] Off = { -10, -3, -2, -1, 1, 2, 3, 10 }; protected override int Timeout() => n;
	protected override void Begin() { bank = Arg("bank"); d = new Deck(bank == "odd" ? 12 : bank == "truth" ? Data.TRUTHS.Length : bank == "flag" ? Data.FLAGS.Length : bank == "who" ? Data.WHO.Length : Data.FACTS.Length); d2 = new Deck(Data.FAKES.Length); V.Info = "0"; Draw(); }
	List<int> Among(int x, int size) { List<int> o = Range(size); o.RemoveAt(x); o = Chance.Shuffled(o, R).GetRange(0, 3); o.Add(x); o = Chance.Shuffled(o, R); right = o.IndexOf(x); return o; }
	void Draw()
	{
		used = false; V.Cells.Clear(); V.Ask = V.Digits = default; V.AskColor = ""; V.Flag = -1; V.Cols = 2; switch (bank)
		{
		case "color": { int m = Data.SWATCHES.Length, w = Rnd(m), ink = Rnd(m); while (ink == w && R() >= 0.15) ink = Rnd(m); V.Digits = Data.SWATCHES[w].Name; V.AskColor = Data.SWATCHES[ink].Color; foreach (Swatch s in Data.SWATCHES) V.Cells.Add(new Item(s.Name)); right = ink; break; }
		case "math":
		{
			int m = Rnd(3), a = 2 + Rnd(m == 2 ? 8 : 40), b = 2 + Rnd(m == 2 ? 8 : 40), x = Math.Max(a, b), y = Math.Min(a, b), v = m == 0 ? a + b : m == 1 ? x - y : a * b; V.Digits = Same(m == 0 ? a + " + " + b : m == 1 ? x + " − " + y : a + " × " + b);
			List<int> o = new List<int> { v }; while (o.Count < 4) { int e = v + Off[Rnd(8)]; if (e >= 0 && !o.Contains(e)) o.Add(e); } o = Chance.Shuffled(o, R); right = o.IndexOf(v); foreach (int e in o) V.Cells.Add(new Item(e.ToString())); break;
		}
		case "odd": { Item[] o = Pics.Odds[d.Next(R)]; int turn = R() < 0.5 ? 1 : 0, m = ++k < 4 ? 9 : 16; right = Rnd(m); V.Cols = m == 9 ? 3 : 4; for (int i = 0; i < m; i++) V.Cells.Add(Pics.Copy(o[i == right ? 1 - turn : turn])); break; }
		case "truth": { Truth t = Data.TRUTHS[d.Next(R)]; V.Ask = t.Words; V.Cells.Add(new Item(T("True", "正しい"), "yes")); V.Cells.Add(new Item(T("False", "ちがう"), "no")); right = t.Ok ? 0 : 1; break; }
		case "flag": V.Flag = d.Next(R); foreach (int i in Among(V.Flag, Data.FLAGS.Length)) V.Cells.Add(new Item(Data.FLAGS[i].Name)); break;
		case "who": { int w = d.Next(R); V.Ask = Data.WHO[w].Q; foreach (int i in Among(w, Data.WHO.Length)) V.Cells.Add(new Item(Data.WHO[i].A)); break; }
		case "fact": { V.Cols = 1; V.Ask = T("Which one is made up?", "うそはどれ？"); Text[] o = { Data.FACTS[d.Next(R)], Data.FACTS[d.Next(R)], Data.FAKES[d2.Next(R)] }; List<int> at = Chance.Shuffled(Range(3), R); for (int i = 0; i < 3; i++) V.Cells.Add(new Item(o[at[i]])); right = at.IndexOf(2); break; }
		default: { int m = Data.HEIGHTS.Length, a = 0, b = 0; while (Math.Abs(Data.HEIGHTS[a].M - Data.HEIGHTS[b].M) < 8) { a = Rnd(m); b = Rnd(m); } V.Ask = T("Which one is taller?", "高いのはどっち？"); V.Cells.Add(new Item(Data.HEIGHTS[a].Name)); V.Cells.Add(new Item(Data.HEIGHTS[b].Name)); right = Data.HEIGHTS[a].M > Data.HEIGHTS[b].M ? 0 : 1; break; }
		}
	}
	protected override void OnPress(int i) { if (used || i < 0 || i >= V.Cells.Count) return; used = true; bool ok = i == right; n = Math.Max(0, n + (ok ? 1 : -1)); V.Info = n.ToString(); V.Cells[i].Look = ok ? Look.Good : Look.Bad; V.Cells[right].Look = Look.Good; After(ok ? 160 : 650, Draw); }
}
sealed class DodgeGame : Play
{
	sealed class Rock { public int L; public double Y; } int lane = 1, hits; double born = 600, safe; readonly List<Rock> rocks = new List<Rock>(); protected override void Begin() { V.Arena = true; Show(); } protected override int Timeout() => (int)(Math.Min(Now, Def.Sec * 1000.0) / 100); static int Clamp(int l) => Math.Max(0, Math.Min(2, l));
	protected override void OnTouch(Touch t, double x, double y) { if (t != Core.Touch.Up) lane = Clamp((int)(x / 100 * 3)); } protected override void OnPress(int i) => lane = Clamp(lane + (i == Button ? -1 : 1));
	void Show() { V.Actors.Clear(); foreach (Rock r in rocks) V.Actors.Add(new Item("", "rock") { X = r.L * 33.33 + 8, Y = r.Y, W = 17, H = 11 }); V.Actors.Add(new Item("", "suitcase") { X = lane * 33.33 + 8, Y = 78, W = 17, H = 14, Look = Now < safe ? Look.Bad : Look.Normal }); V.Info = ((int)(Now / 100)).ToString(); V.Out = Same(new string('♥', Math.Max(0, 3 - hits))); }
	protected override void Frame(double dt)
	{
		double v = 0.055 + Now / 380000; if (Now > born) { born = Now + Math.Max(430, 900 - Now / 34); int n = R() < 0.3 ? 2 : 1; List<int> L = Chance.Shuffled(Range(3), R); for (int i = 0; i < n; i++) rocks.Add(new Rock { L = L[i], Y = -12 }); }
		foreach (Rock r in rocks) { r.Y += v * dt; if (r.Y > 70 && r.Y < 86 && r.L == lane && Now > safe) { hits++; safe = Now + 900; r.Y = 200; } } rocks.RemoveAll(r => r.Y > 105); Show(); if (hits >= 3) End(Math.Floor(Now / 100));
	}
}
sealed class OrderGame : Play
{
	int n = 1; List<int> at; protected override void Begin() { V.Cols = 4; at = Chance.Shuffled(Range(12), R); foreach (int v in at) V.Cells.Add(new Item((v + 1).ToString())); V.Info = "0 / 12"; } protected override int Timeout() => Def.Sec * 1000 + (13 - n) * 500;
	protected override void OnPress(int i) { if (i < 0 || i > 11 || V.Cells[i].Look == Look.Off) return; Item c = V.Cells[i]; if (at[i] + 1 != n) { c.Look = Look.Bad; After(250, () => { if (c.Look == Look.Bad) c.Look = Look.Normal; }); return; } n++; c.Look = Look.Off; V.Info = n - 1 + " / 12"; if (n > 12) End(Now); }
}
sealed class GoNoGoGame : Play
{
	static readonly string[] Fake = { "TOP", "TAB", "TIP", "PAT", "LAP", "TAR", "NAP", "MAP" }; int n, k; bool real, open; Item C => V.Cells[0]; protected override void Begin() { V.Cells.Add(new Item()); V.Info = "0"; Next(); } protected override int Timeout() => n;
	protected override void OnPress(int i) { if (!open) return; open = false; n = Math.Max(0, n + (real ? 1 : -1)); C.Look = real ? Look.Good : Look.Bad; V.Info = n.ToString(); }
	void Next() { real = k++ == 0 || R() < 0.55; open = true; C.Look = Rnd(2) > 0 ? Look.Lit : Look.Normal; C.Label = Same(real ? "TAP" : Fake[Rnd(8)]); After(1000, () => { open = false; C.Look = Look.Off; C.Label = Same("·"); After(220, Next); }); }
}
sealed class CellsGame : Play
{
	int i, n, left; bool ready; bool[] lit; static readonly int[] Levels = { 4, 5, 6 }; protected override void Begin() { V.Cols = 4; V.Info = "0"; Level(); } protected override int Timeout() => n;
	void Level() { left = Levels[i]; ready = false; List<int> P = Chance.Shuffled(Range(16), R); lit = new bool[16]; for (int k = 0; k < left; k++) lit[P[k]] = true; Fill(16, () => new Item()); After(350, Show); After(350 + Int("show", 1400), () => { foreach (Item c in V.Cells) c.Look = Look.Normal; ready = true; }); }
	void Show() { for (int k = 0; k < 16; k++) if (lit[k] && V.Cells[k].Look == Look.Normal) V.Cells[k].Look = Look.Lit; }
	protected override void OnPress(int k) { if (!ready || k < 0 || k >= 16 || V.Cells[k].Look != Look.Normal) return; V.Cells[k].Look = lit[k] ? Look.Good : Look.Bad; if (lit[k]) n++; V.Info = n.ToString(); if (--left > 0) return; ready = false; Show(); After(700, () => { if (++i < 3) Level(); else End(n); }); }
}
sealed class ChangedGame : Play
{
	int n, i, k; bool open; protected override void Begin() { V.Cols = 3; V.Info = "0 / 4"; Again(); } protected override int Timeout() => n;
	void Again()
	{
		List<int> A = Chance.Shuffled(Range(12), R); k = Rnd(6); open = false; V.Ask = T("Remember…", "おぼえて…"); V.Cells.Clear(); for (int j = 0; j < 6; j++) V.Cells.Add(Pics.Copy(Pics.Animals[A[j]]));
		After(2300, () => { Fill(6, () => new Item("?")); After(450, () => { V.Cells.Clear(); for (int j = 0; j < 6; j++) V.Cells.Add(Pics.Copy(Pics.Animals[A[j == k ? 7 : j]])); V.Ask = T("Which one changed?", "変わったのはどれ？"); open = true; }); });
	}
	protected override void OnPress(int j) { if (!open || j < 0 || j > 5) return; open = false; V.Cells[j].Look = j == k ? Look.Good : Look.Bad; V.Cells[k].Look = Look.Good; if (j == k) n++; V.Info = n + " / 4"; After(650, () => { if (++i < 4) Again(); else End(n); }); }
}
sealed class RecallGame : Play
{
	int len = 3, best; bool spare = true, ready; string typed = "", want = ""; protected override void Begin() { V.Cols = 3; for (int k = 1; k < 11; k++) V.Cells.Add(new Item((k % 10).ToString())); V.Info = "0"; Level(); } protected override int Timeout() => best;
	void Level() { typed = want = ""; ready = false; for (int k = 0; k < len; k++) want += Rnd(10); V.AskColor = ""; V.Digits = Same(want); After(700 + len * 170, () => { V.Digits = Same(new string('_', len)); ready = true; }); }
	protected override void OnPress(int k)
	{
		if (!ready || k < 0 || k > 9) return; typed += (k + 1) % 10; V.Digits = Same(typed + new string('_', len - typed.Length)); if (typed.Length < len) return; ready = false;
		if (typed != want) { V.Digits = Same(want); V.AskColor = "#d9372b"; if (spare) { spare = false; V.Ask = T("Once more!", "もう一度！"); After(1000, Level); } else After(900, () => End(best)); return; } V.AskColor = "#2e9e5b"; best = len++; V.Info = best.ToString(); After(450, () => { if (best >= 12) End(best); else Level(); });
	}
}
sealed class SequenceGame : Play
{
	int pads, pace, best, at; bool ready, spare = true; readonly List<int> seq = new List<int>(); protected override void Begin() { pads = Int("pads", 4); pace = Int("pace", 420); V.Cols = pads == 4 ? 2 : 3; Fill(pads, () => new Item()); for (int i = Int("from", 3); i > 0; i--) seq.Add(Rnd(pads)); V.Info = "0"; Show(); } protected override int Timeout() => best;
	void Flash(int i) { V.Cells[i].Look = Look.Lit; After(pace * 0.6, () => V.Cells[i].Look = Look.Normal); } void Show() { ready = false; V.Ask = T("Watch…", "見て（聞いて）…"); for (int k = 0; k < seq.Count; k++) { int i = seq[k]; After(250.0 + k * pace, () => Flash(i)); } After(300.0 + seq.Count * pace, () => { at = 0; ready = true; V.Ask = T("Your turn!", "まねしよう！"); }); }
	protected override void OnPress(int i)
	{
		if (!ready || i < 0 || i >= pads) return; Flash(i); if (seq[at] != i) { ready = false; V.Cells[i].Look = Look.Bad; if (spare) { spare = false; V.Ask = T("Once more, the same one!", "もう一度、同じ順番で！"); After(1100, Show); } else After(500, () => End(best)); return; }
		if (++at == seq.Count) { ready = false; best = seq.Count; V.Info = best.ToString(); After(420, () => { seq.Add(Rnd(pads)); Show(); }); }
	}
}
sealed class WhereGame : Play
{
	List<int> a, q; int n, i; bool open; protected override void Begin() { a = Chance.Shuffled(Range(9), R); q = Chance.Shuffled(a, R).GetRange(0, 6); V.Cols = 3; V.Ask = T("Remember where everything is…", "場所をおぼえて…"); foreach (int k in a) V.Cells.Add(Pics.Copy(Pics.Things[k])); V.Info = "0 / 6"; After(5000, Next); } protected override int Timeout() => n;
	void Next() { if (i == q.Count) { End(n); return; } Text p = Pics.Things[q[i]].Label; V.Ask = T("Where was the " + p.En + "?", p.Ja + "はどこ？"); Fill(9, () => new Item("?")); open = true; }
	protected override void OnPress(int k) { if (!open || k < 0 || k > 8) return; open = false; bool ok = a[k] == q[i]; V.Cells[k] = Pics.Copy(Pics.Things[a[k]]); V.Cells[k].Look = ok ? Look.Good : Look.Bad; if (ok) n++; i++; V.Info = n + " / 6"; After(500, Next); }
}
sealed class SliderGame : Play
{
	readonly List<Guess> qs = new List<Guess>(); readonly List<int> t = new List<int>(); int i; bool crowd, used; protected override int Timeout() => Mean(t, 3, 100);
	protected override void Begin()
	{
		crowd = Arg("bank") == "crowd"; V.Slider = true; V.Buttons.Add(new Item("OK")); Deck d = new Deck(crowd ? Data.CROWD.Length : Data.GUESSES.Length);
		for (int k = 0; k < 3; k++) { if (!crowd) { qs.Add(Data.GUESSES[d.Next(R)]); continue; } Text c = Data.CROWD[d.Next(R)]; double p = 0.15 + R() * 0.7; int yes = 0, first = 0; for (int j = 0; j < 100; j++) if (R() < p) { yes++; if (j < 10) first++; } qs.Add(new Guess(T(c.En + " Yes from the first 10: " + first + ". And of all 100?", "「" + c.Ja + "」最初の10人中「はい」は" + first + "人。100人では何人？"), yes, 0, 100, T("people", "人"))); } Next();
	}
	void Show() => V.Digits = T(V.Value + " " + qs[i].Unit.En, V.Value + " " + qs[i].Unit.Ja); void Next() { used = false; Guess q = qs[i]; V.Ask = q.Q; V.Min = q.Min; V.Max = q.Max; V.Value = Round((q.Min + q.Max) / 2.0); V.Info = i + 1 + " / 3"; Show(); } protected override void OnSlide(int v) { if (used) return; V.Value = Math.Max(V.Min, Math.Min(V.Max, v)); Show(); }
	protected override void OnPress(int b) { if (b != Button || used) return; used = true; int a = qs[i].A, d = Math.Min(100, Round(crowd ? Math.Abs(V.Value - a) : Math.Abs(V.Value - a) * 100.0 / a)); t.Add(d); string u = d + (crowd ? "" : "%"); V.Digits = T("Answer: " + a + " (off by " + u + ")", "正解: " + a + " (ズレ " + u + ")"); After(1300, () => { if (++i < 3) Next(); else End(Mean(t, 3, 0)); }); }
}
sealed class ScrambleGame : Play
{
	Deck d; string[] w; int typed, n; string[][] Words => Ja ? Data.WORDS_JA : Data.WORDS_EN; protected override void Begin() { V.Cols = 4; V.Ask = T("A place on the map:", "マップにある地名："); V.Info = "0"; d = new Deck(Words.Length); Word(); } protected override int Timeout() => n;
	void Show() { string s = ""; for (int k = 0; k < w.Length; k++) s += k < typed ? w[k] : " _"; V.Digits = Same(s); } void Word() { w = Words[d.Next(R)]; typed = 0; List<string> l; do l = Chance.Shuffled(w, R); while (string.Concat(l) == string.Concat(w)); V.Cells.Clear(); foreach (string c in l) V.Cells.Add(new Item(c)); Show(); }
	protected override void OnPress(int i) { if (i < 0 || i >= V.Cells.Count || V.Cells[i].Look == Look.Off || typed >= w.Length) return; Item c = V.Cells[i]; if (c.Label.En != w[typed]) { c.Look = Look.Bad; After(250, () => { if (c.Look == Look.Bad) c.Look = Look.Normal; }); return; } typed++; c.Look = Look.Off; Show(); if (typed == w.Length) { n++; V.Info = n.ToString(); After(500, Word); } }
}
sealed class PicksGame : Play
{
	string id; Ask a; int i, sum, last = -1; bool used; protected override void Begin() { id = Def.Arg != "" ? Def.Arg : Def.Id; Again(); } protected override int Timeout() => sum; void Info() => V.Info = sum + " · " + (i + 1) + " / " + Chance.PickRounds(id);
	void Again() { a = Chance.PickAsk(id, R, last); used = false; V.Ask = a.Words; V.Out = default; V.Cells.Clear(); V.Cols = a.Options.Count == 3 ? 3 : 2; foreach (Option o in a.Options) V.Cells.Add(new Item(o.Label) { Note = o.Note }); Info(); }
	protected override void OnPress(int k) { if (used || k < 0 || k >= a.Options.Count) return; used = true; Outcome o = a.Options[k].Play(R); sum += o.Pts; last = k; V.Cells[k].Look = Look.Chosen; V.Out = o.Words; Info(); After(1150, () => { if (++i < Chance.PickRounds(id)) Again(); else End(sum); }); }
}
sealed class BombGame : Play
{
	List<int> t; int sum, open; bool over; protected override void Begin() { t = Chance.Shuffled(Range(Chance.Tiles), R); V.Cols = 3; Fill(Chance.Tiles, () => new Item("?", "chest")); V.Buttons.Add(new Item(T("Stop and keep it", "やめて確定する"))); V.Info = "0"; Odds(); } protected override int Timeout() => sum; void Odds() { string p = Chance.Percent((double)Chance.Bombs / (Chance.Tiles - open)); V.Ask = T("Next tile: " + p + " bomb", "次の1枚が爆弾の確率：" + p); }
	protected override void OnPress(int i) { if (over) return; if (i == Button) { over = true; End(sum); return; } if (i < 0 || i >= Chance.Tiles || V.Cells[i].Look != Look.Normal) return; bool bad = t[i] < Chance.Bombs; V.Cells[i] = new Item(bad ? T("Bomb", "爆弾") : Same("+3"), bad ? "bomb" : "coin") { Look = bad ? Look.Bad : Look.Good }; open++; if (bad) { over = true; sum /= 2; V.Info = sum.ToString(); After(900, () => End(sum)); return; } sum += Chance.BombGold; V.Info = sum.ToString(); if (open == Chance.Tiles - Chance.Bombs) { over = true; After(500, () => End(sum)); } else Odds(); }
}
sealed class DiceGame : Play
{
	int v, rolls; bool busy; protected override void Begin() { V.Cols = 2; V.Cells.Add(new Item("3", "die3")); V.Cells.Add(new Item("5", "die5")); V.Buttons.Add(new Item(T("Roll", "振る"))); V.Buttons.Add(new Item(T("Keep it", "これで決定")) { Look = Look.Off }); V.Info = "–"; } protected override int Timeout() => v > 0 ? v : 2 + Rnd(6) + Rnd(6);
	protected override void OnPress(int i)
	{
		if (busy) return; if (i == Button + 1) { if (v > 0) End(v); return; } if (i != Button || rolls == 2) return; busy = true; rolls++; V.Buttons[1].Look = Look.Off;
		After(560, () => { int a = 1 + Rnd(6), b = 1 + Rnd(6), k = 0; v = a + b; busy = false; V.Cells[0] = new Item(a.ToString(), "die" + a); V.Cells[1] = new Item(b.ToString(), "die" + b); V.Info = v.ToString(); V.Buttons[1].Look = Look.Normal; if (rolls == 2) { V.Buttons[0].Look = Look.Off; V.Ask = default; After(900, () => End(v)); return; } for (int x = 1; x < 7; x++) for (int y = 1; y < 7; y++) if (x + y > v) k++; string p = Chance.Percent(k / 36.0); V.Buttons[0].Label = T("Roll again (once)", "振り直す（1回だけ）"); V.Ask = T("A new roll beats " + v + " with " + p + ".", "振り直しで" + v + "を上回る確率は" + p); });
	}
}
sealed class DrawGame : Play
{
	Shape shape; List<List<P2>> goal, whole; bool half, one, self, over, drawing; int rate = -1;
	protected override void Begin()
	{
		string show = Arg("show"), list = Arg("shapes"); half = show == "half"; one = Int("one") != 0; self = Int("self") != 0; V.InkHidden = Int("blind") != 0; List<Shape> P = Data.SHAPES.Where(s => list == "" || ("," + list + ",").Contains("," + s.Key + ",")).ToList(); shape = P[Rnd(P.Count)]; whole = shape.Lines.Select(l => l.ToList()).ToList(); goal = whole;
		if (half) { goal = new List<List<P2>>(); foreach (List<P2> l in whole) { List<P2> p = Dots(new List<List<P2>> { l, new List<P2> { l[l.Count - 1] } }, 1), r = p.FindAll(q => q.X >= 50), w = p.FindAll(q => q.X <= 50); if (r.Count > 0) goal.Add(r); if (w.Count > 0) V.Model.Add(w); } } else if (show == "sample") V.Model = whole; V.Canvas = true; V.Ask = shape.Name; V.Buttons.Add(new Item(T("Done", "できた！")));
	}
	int Value() => V.Ink.Count == 0 ? 0 : Likeness(V.Ink, goal, !half); protected override int Timeout() { if (rate >= 0) return rate + 12; int x = Value(); return self ? Round(x * 0.8) + 12 : x; }
	void Finish() { if (over) return; over = true; V.InkHidden = false; int x = Value(); V.Info = x.ToString(); V.Model = whole; V.Buttons.Clear(); if (!self) { After(1100, () => End(x)); return; } rate = Round(x * 0.8); V.Ask = T("Computer: " + rate + " of 80. How do you like it?", "CPUの採点：" + rate + "/80。自分ではどう？"); for (int s = 1; s < 6; s++) V.Buttons.Add(new Item("★" + s)); }
	protected override void OnPress(int i) { if (rate >= 0) { if (i >= Button && i < Button + 5) End(rate + (i - Button + 1) * 4); } else if (i == Button) Finish(); }
	protected override void OnTouch(Touch t, double x, double y) { if (over) return; if (t == Core.Touch.Down) { if (one && V.Ink.Count > 0) return; V.Ink.Add(new List<P2> { new P2(x, y) }); drawing = true; } else if (t == Core.Touch.Move) { if (drawing) V.Ink[V.Ink.Count - 1].Add(new P2(x, y)); } else if (drawing) { drawing = false; if (one) { if (Dots(V.Ink).Count > 6) Finish(); else V.Ink.Clear(); } } }
}
sealed class PixelGame : Play
{
	string p; readonly bool[] on = new bool[25]; int Wrong() { int n = 0; for (int i = 0; i < 25; i++) if (on[i] != (p[i] == '1')) n++; return n; } protected override int Timeout() => 30000 + Wrong() * 1000; void Say() { int w = Wrong(); V.Ask = T(w + " to go", "あと" + w + "マス"); }
	protected override void Begin() { p = Data.PIXELS[Rnd(Data.PIXELS.Length)]; V.Cols = 5; Fill(25, () => new Item()); for (int i = 0; i < 25; i++) if (p[i] == '1') V.Actors.Add(new Item("", "#28343a") { X = i % 5 * 20, Y = i / 5 * 20, W = 20, H = 20 }); Say(); } protected override void OnPress(int i) { if (i < 0 || i > 24) return; on[i] = !on[i]; V.Cells[i].Look = on[i] ? Look.Chosen : Look.Normal; Say(); if (Wrong() == 0) End(Now); }
}
sealed class ClockGame : Play
{
	double target, hide, from; int beat; bool downward, hold, holding, over; protected override int Timeout() => 9999; static string Sec(double ms) { int c = Round(ms / 10); return c / 100 + "." + (Math.Abs(c % 100) < 10 ? "0" : "") + Math.Abs(c % 100); }
	protected override void Begin()
	{
		string mode = Arg("mode"); target = Int("target"); hide = Int("hide"); beat = mode == "beat" ? Int("beat") : 0; downward = Int("down") != 0; hold = mode == "hold"; V.Buttons.Add(new Item(hold ? T("Hold for 4.00 s", "4.00秒 押しつづける") : beat > 0 ? T("Tap on beat 8", "8拍目でタップ") : T("Stop", "止める"))); if (hold) V.Digits = Same("4.00");
		if (beat > 0) { V.Cols = 8; for (int i = 1; i < 9; i++) V.Cells.Add(new Item(i.ToString())); for (int i = 0; i < 4; i++) { Item c = V.Cells[i]; After(600 + i * beat, () => c.Look = Look.Lit); } }
	}
	void Stop(double off) { if (over) return; over = true; int d = Round(off); string s = (d > 0 ? "+" : d < 0 ? "−" : "±") + Sec(Math.Abs(d)); V.Digits = T(s + " s", s + "秒"); V.Buttons[0].Look = Look.Off; After(1000, () => End(Math.Abs(d))); }
	protected override void OnPress(int i) { if (i != Button || over) return; if (hold) { if (!holding) { holding = true; from = Now; V.Buttons[0].Look = Look.Chosen; } } else if (beat > 0) { if (Now > 600 + 3.6 * beat) Stop(Now - (600 + beat * 7)); } else if (Now > 400) Stop(Now - target); }
	protected override void OnRelease() { if (hold && holding && !over) Stop(Now - from - target); } protected override void Frame(double dt) { if (!hold && beat == 0 && !over) V.Digits = Same(Now <= hide ? Sec(downward ? target - Now : Now) : "?"); }
}
sealed class BarGame : Play
{
	string mode; readonly List<int> t = new List<int>(); int i; double from, goal, v; bool still; protected override void Begin() { mode = Arg("mode"); V.Bar = true; V.Buttons.Add(new Item(mode == "drop" ? T("Drop", "落とす") : T("Stop", "止める"))); Next(); } protected override int Timeout() => Mean(t, 3, 50);
	void Next() { from = Now; still = false; goal = mode == "drop" ? 50 : mode == "gauge" ? 100 : 20 + Rnd(60); V.ZoneFrom = mode == "gauge" ? 98.5 : goal - 6; V.ZoneTo = mode == "gauge" ? 100 : goal + 6; V.Out = default; V.Info = i + 1 + " / 3"; }
	void Stop() { if (still || Now - from < 150) return; still = true; int d = Math.Min(100, Round(Math.Abs(v - goal))); t.Add(d); V.Out = T("Off by " + d, "ズレ " + d); After(900, () => { if (++i < 3) Next(); else End(Mean(t, 3, 0)); }); } protected override void OnPress(int b) { if (b == Button) Stop(); }
	protected override void Frame(double dt) { if (still) return; double s = (Now - from) / 1000; if (mode == "gauge") { v = Math.Min(130, 5 * s + 5.5 * s * s); if (v >= 130) Stop(); } else { double p = mode == "drop" ? 1.9 - i * 0.35 : 2.2 - i * 0.5, u = (s / p * 2 + (mode == "zone" ? 0 : i * 0.7)) % 2; v = (u > 1 ? 2 - u : u) * 100; } V.Needle = Math.Min(100, v); if (mode == "gauge" && !still) V.Out = v > 100 ? T("Over!", "こえた！") : default; }
}
sealed class HuntGame : Play
{
	int r, sum, n, x; bool locked; protected override void Begin() { V.Cols = 5; Next(); } protected override int Timeout() => sum; void Next() { x = 1 + Rnd(Chance.HuntMax); n = 0; locked = false; V.Ask = T("Number " + (r + 1) + " of " + Chance.HuntRounds + ": 1 to " + Chance.HuntMax, r + 1 + "問目：1〜" + Chance.HuntMax + "のどれ？"); V.Info = sum.ToString(); V.Cells.Clear(); for (int i = 1; i <= Chance.HuntMax; i++) V.Cells.Add(new Item(i.ToString())); }
	protected override void OnPress(int i)
	{
		if (locked || i < 0 || i >= Chance.HuntMax || V.Cells[i].Look != Look.Normal) return; n++; int g = i + 1; if (g == x || n == Chance.HuntTries) { locked = true; int won = g == x ? Chance.HuntPoints(n) : 0; sum += won; V.Cells[i].Look = won > 0 ? Look.Good : Look.Bad; V.Ask = won > 0 ? Same("+" + won) : T("It was " + x, "正解は" + x); V.Info = sum.ToString(); After(1100, () => { if (++r < Chance.HuntRounds) Next(); else End(sum); }); return; }
		string t = " (" + n + "/" + Chance.HuntTries + ")"; V.Ask = g < x ? T("Higher" + t, "もっと上" + t) : T("Lower" + t, "もっと下" + t); for (int k = 1; k <= Chance.HuntMax; k++) if (g < x ? k <= g : k >= g) V.Cells[k - 1].Look = Look.Off;
	}
}
sealed class ShellsGame : Play
{
	int r, sum, prize; bool open; readonly int[] slot = { 0, 1, 2 }; static readonly double[] X = { 2, 35, 68 }; readonly double[] from = { 2, 35, 68 }; double began, span; protected override int Timeout() => sum; protected override void Begin() { V.Arena = true; for (int k = 0; k < 3; k++) V.Actors.Add(new Item("", "chest") { X = X[k], Y = 35, W = 30, H = 30 }); V.Info = "0"; Next(); }
	protected override void Frame(double dt) { double u = span > 0 ? Math.Min(1, (Now - began) / span) : 1, e = u * u * (3 - 2 * u); for (int k = 0; k < 3; k++) V.Actors[k].X = from[k] + (X[slot[k]] - from[k]) * e; } void Lay(double ms) { for (int k = 0; k < 3; k++) from[k] = V.Actors[k].X; began = Now; span = ms; }
	void Next()
	{
		int moves = 4 + r; double ms = 520 - r * 75; open = false; prize = Rnd(3); foreach (Item c in V.Actors) { c.Look = Look.Normal; c.Pic = "chest"; } Item p = V.Actors[prize]; p.Look = Look.Lit; p.Pic = "chest-gold"; V.Ask = T("Look: here is the treasure", "よく見て！ここに宝物");
		After(900, () => { p.Look = Look.Normal; p.Pic = "chest"; V.Ask = T("Keep your eyes on it", "目をはなさないで"); for (int i = 0; i < moves; i++) After(350 + i * (ms + 40), () => { int a = Rnd(3), b = (a + 1 + Rnd(2)) % 3, s = slot[a]; Lay(ms); slot[a] = slot[b]; slot[b] = s; }); After(350 + moves * (ms + 40), () => { open = true; V.Ask = T("Where is it?", "宝物はどれ？"); }); });
	}
	protected override void OnTouch(Touch t, double x, double y) { if (t != Core.Touch.Down || !open) return; for (int k = 0; k < 3; k++) if (x >= V.Actors[k].X && x <= V.Actors[k].X + V.Actors[k].W) { open = false; bool ok = k == prize; if (ok) sum++; V.Actors[k].Look = ok ? Look.Good : Look.Bad; V.Actors[prize].Pic = "chest-gold"; V.Info = sum.ToString(); V.Ask = ok ? Same("+1") : T("Not this one", "ざんねん"); After(1000, () => { if (++r < 5) Next(); else End(sum); }); return; } }
}
sealed class RaceGame : Play
{
	int r, sum; bool open; List<double> v, f; double from; Action then; protected override int Timeout() => sum; static readonly string[] W = { "turtle", "fox", "penguin" }; static readonly Text[] Names = { new Text("Turtle", "カメ"), new Text("Fox", "キツネ"), new Text("Penguin", "ペンギン") };
	protected override void Begin() { V.Arena = true; for (int i = 0; i < 3; i++) V.Actors.Add(new Item("", W[i]) { W = 14, H = 20, Y = 8 + i * 32 }); V.Info = "0"; Next(); } void Go(List<double> speed, Action after) { f = speed; from = Now; then = after; }
	protected override void Frame(double dt) { if (then == null) return; double s = (Now - from) / 1900, top = f.Max(); for (int i = 0; i < 3; i++) V.Actors[i].X = Math.Min(1, s * (f[i] / top)) * 86; if (s >= 1) { Action d = then; then = null; d(); } }
	void Next() { v = Chance.Racers(R); open = false; V.Cells.Clear(); V.Ask = T("Race " + (r + 1) + " of " + Chance.Races + ": trial run", "第" + (r + 1) + "レース：練習の走り"); Go(v, () => After(250, () => { foreach (Item a in V.Actors) a.X = 0; V.Ask = T("Who wins the real race?", "本番で勝つのはだれ？"); V.Cols = 3; V.Cells.Clear(); for (int i = 0; i < 3; i++) V.Cells.Add(new Item(Names[i], W[i])); open = true; })); }
	protected override void OnPress(int i) { if (!open || i < 0 || i > 2) return; open = false; V.Cells[i].Look = Look.Chosen; V.Ask = T("Go!", "スタート！"); Go(Chance.RaceFinish(v, R), () => { int place = f.Count(x => x > f[i]), p = place == 0 ? Chance.RaceFirst : place == 1 ? Chance.RaceSecond : 0; sum += p; V.Cells[i].Look = p > 0 ? Look.Good : Look.Bad; V.Ask = Same(place + 1 + ". +" + p); V.Info = sum.ToString(); After(900, () => { if (++r < Chance.Races) Next(); else End(sum); }); }); }
}
sealed class BoxesGame : Play
{
	int r, k, v, sum; bool busy; protected override void Begin() { V.Cols = 3; V.Buttons.Add(new Item(T("Next box", "次の箱"))); V.Buttons.Add(new Item()); V.Info = "0"; Next(); } protected override int Timeout() => sum; void Next() { k = 0; busy = false; Fill(3, () => new Item("?", "box")); Open(); }
	void Open() { if (k > 0) V.Cells[k - 1].Look = Look.Off; v = Chance.BoxOf(R); V.Cells[k++] = new Item(v.ToString(), "box-open") { Look = Look.Lit }; V.Ask = T("Box " + k + " of " + Chance.BoxOpen + ": " + v + " points", k + "箱目：" + v + "点"); V.Buttons[1].Label = T("Keep " + v, v + "点をもらう"); V.Buttons[0].Look = k == Chance.BoxOpen ? Look.Off : Look.Normal; }
	protected override void OnPress(int i) { if (busy) return; if (i == Button && k < Chance.BoxOpen) Open(); else if (i == Button + 1) { busy = true; sum += v; V.Info = sum.ToString(); V.Ask = Same("+" + v); After(800, () => { if (++r < Chance.BoxRounds) Next(); else End(sum); }); } }
}
}
