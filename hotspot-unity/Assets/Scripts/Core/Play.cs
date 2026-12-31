using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
public enum Look { Normal, Good, Bad, Lit, Chosen, Off }
public enum Touch { Down, Move, Up }
/** One thing on the table. X, Y, W, H: 0 to 100 of the arena, only for actors. Pic: name of a picture or #color. */
public sealed class Item { public Text Label, Note; public string Pic = ""; public Look Look; public double X, Y, W, H; public Item() { } public Item(Text label, string pic = "") { Label = label; Pic = pic; } public Item(string both, string pic = "") : this(new Text(both), pic) { } }
/** What there is to see and to touch */
public sealed class View
{
	public Text Ask, Out, /** big */ Digits; public string AskColor = "", Info = ""; /** the choices, in Cols columns */ public int Cols = 1; public List<Item> Cells = new List<Item>(), Actors = new List<Item>(), /** under the table: Press(Play.Button + i) */ Buttons = new List<Item>();
	/** Touch() takes positions there */ public bool Arena; public bool Slider; public int Min, Max = 100, Value; /** index in FLAGS, or -1 */ public int Flag = -1; public bool Canvas, InkHidden; public List<List<P2>> Ink = new List<List<P2>>(), Model = new List<List<P2>>(); /** a gauge from 0 to 100 */ public bool Bar; public double Needle, ZoneFrom, ZoneTo;
}
/** The 50 mini-games without a screen: an engine keeps a View, the screen draws it and reports touches. Time only moves in Tick(). */
public abstract class Play
{
	public const int Button = 100; public readonly View V = new View(); public MiniDef Def { get; private set; } public double Now { get; private set; } public bool Done { get; private set; } public int Score { get; private set; }
	protected Rand R; protected bool Ja; readonly List<(double At, int Id, Action F)> tasks = new List<(double, int, Action)>(); int ids;
	protected abstract void Begin(); /** the result when the time is up */ protected abstract int Timeout(); protected virtual void OnPress(int i) { } protected virtual void OnRelease() { } protected virtual void OnTouch(Touch t, double x, double y) { } protected virtual void OnSlide(int v) { } protected virtual void Frame(double dt) { }
	protected void After(double ms, Action f) => tasks.Add((Now + ms, ids++, f)); protected void End(double raw) { if (Done) return; Done = true; Score = Math.Max(0, Chance.Round(raw)); }
	public void Tick(double ms)
	{
		double limit = Def.Sec * 1000.0, to = Math.Min(limit, Now + ms);
		while (!Done) { int k = -1; for (int i = 0; i < tasks.Count; i++) if (tasks[i].At <= to && (k < 0 || tasks[i].At < tasks[k].At || (tasks[i].At == tasks[k].At && tasks[i].Id < tasks[k].Id))) k = i; if (k < 0) break; var t = tasks[k]; tasks.RemoveAt(k); Now = Math.Max(Now, t.At); t.F(); }
		if (Done) return; double was = Now; Now = to; Frame(Now - was); if (!Done && Now >= limit) End(Timeout());
	}
	public void Press(int i) { if (!Done) OnPress(i); } public void Release() { if (!Done) OnRelease(); } public void Touch(Touch t, double x, double y) { if (!Done) OnTouch(t, x, y); } public void Slide(int v) { if (!Done) OnSlide(v); }
	/** ja: letters of WORD SCRAMBLE in Japanese */
	public static Play Make(int mini, Rand r, bool ja) { MiniDef d = Data.MINIS[mini]; Play p = Build(d.Engine); p.Def = d; p.R = r; p.Ja = ja; p.Begin(); return p; }
	static Play Build(Engine e)
	{
		switch (e)
		{
		case Engine.RedLight: return new RedLightGame(); case Engine.Signal: return new SignalGame(); case Engine.Targets: return new TargetsGame(); case Engine.Quiz: return new QuizGame(); case Engine.Dodge: return new DodgeGame(); case Engine.Order: return new OrderGame(); case Engine.GoNoGo: return new GoNoGoGame(); case Engine.Cells: return new CellsGame(); case Engine.Changed: return new ChangedGame();
		case Engine.Recall: return new RecallGame(); case Engine.Sequence: return new SequenceGame(); case Engine.Where: return new WhereGame(); case Engine.Slider: return new SliderGame(); case Engine.Scramble: return new ScrambleGame(); case Engine.Picks: return new PicksGame(); case Engine.Bomb: return new BombGame(); case Engine.Dice: return new DiceGame(); case Engine.Draw: return new DrawGame();
		case Engine.Pixel: return new PixelGame(); case Engine.Clock: return new ClockGame(); case Engine.Bar: return new BarGame(); case Engine.Hunt: return new HuntGame(); case Engine.Shells: return new ShellsGame(); case Engine.Race: return new RaceGame(); default: return new BoxesGame();
		}
	}
	protected int Rnd(int n) => Chance.Roll(R, n); protected static int Round(double x) => Chance.Round(x); protected static Text T(string en, string ja) => new Text(en, ja); protected static Text Same(object s) => new Text(s.ToString());
	/** Mean of n tries; a missing one counts as miss */ protected static int Mean(List<int> a, int n, int miss) { double t = miss * (double)(n - a.Count); foreach (int x in a) t += x; return Round(t / n); }
	protected static List<int> Range(int n) { List<int> v = new List<int>(); for (int i = 0; i < n; i++) v.Add(i); return v; } protected void Fill(int n, Func<Item> make) { V.Cells.Clear(); for (int i = 0; i < n; i++) V.Cells.Add(make()); }
	protected string Arg(string key) { foreach (string p in Def.Arg.Split(';')) if (p.StartsWith(key + "=", StringComparison.Ordinal)) return p.Substring(key.Length + 1); return ""; } protected int Int(string key, int other = 0) => int.TryParse(Arg(key), out int v) ? v : other;
	/** 0 to 100: how close a drawing is to the model */
	public static int Likeness(List<List<P2>> ink, List<List<P2>> model, bool freePlace = true)
	{
		List<P2> a = Dots(ink), b = Dots(model); if (a.Count < 6) return 0; if (freePlace) { Fit(a); Fit(b); } if (a.Count > 700) { int k = (a.Count + 699) / 700; List<P2> c = new List<P2>(); for (int i = 0; i < a.Count; i += k) c.Add(a[i]); a = c; } return Math.Max(0, Math.Min(100, Round(100 - ((GapTo(a, b) + GapTo(b, a)) / 2 - 1.5) / 15 * 100)));
	}
	protected static List<P2> Dots(List<List<P2>> l, double gap = 2) { List<P2> o = new List<P2>(); foreach (List<P2> s in l) { if (s.Count < 2) { o.AddRange(s); continue; } for (int i = 1; i < s.Count; i++) { P2 a = s[i - 1], b = s[i]; int n = Math.Max(1, Round(Math.Sqrt((b.X - a.X) * (b.X - a.X) + (b.Y - a.Y) * (b.Y - a.Y)) / gap)); for (int k = 0; k < n; k++) o.Add(new P2(a.X + (b.X - a.X) * k / n, a.Y + (b.Y - a.Y) * k / n)); } } return o; }
	static void Fit(List<P2> p) { double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; foreach (P2 q in p) { x0 = Math.Min(x0, q.X); x1 = Math.Max(x1, q.X); y0 = Math.Min(y0, q.Y); y1 = Math.Max(y1, q.Y); } double k = 100 / Math.Max(1, Math.Max(x1 - x0, y1 - y0)); for (int i = 0; i < p.Count; i++) p[i] = new P2(50 + (p[i].X - (x0 + x1) / 2) * k, 50 + (p[i].Y - (y0 + y1) / 2) * k); }
	static double GapTo(List<P2> a, List<P2> b) { double n = 0; foreach (P2 p in a) { double m = 1e18; foreach (P2 q in b) m = Math.Min(m, (p.X - q.X) * (p.X - q.X) + (p.Y - q.Y) * (p.Y - q.Y)); n += Math.Sqrt(m); } return n / a.Count; }
}
}
