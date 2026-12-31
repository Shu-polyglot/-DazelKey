using System; using System.Collections.Generic; using System.IO; using System.IO.Compression; using System.Linq; using System.Text; using HotSpot.Core;
/* Compares the C# rules with games recorded from the live game's own code, plays every mini-game, and tries the cards and the save. */
static class CoreTest
{
	static int bad; static void Ok(bool v, string what) { Console.WriteLine((v ? "ok   " : "FAIL ") + what); if (!v) bad++; } static int N(bool b) => b ? 1 : 0; static string L(IEnumerable<int> a) { string s = string.Join(".", a); return s == "" ? "-" : s; }
	static string StateText(GameState s) { StringBuilder o = new StringBuilder(); o.Append(string.Join("|", s.Rng, s.Seq, s.Round, L(s.Order), s.At, s.Turn, (int)s.Phase, s.Mini, L(s.Offer), L(s.Bag), s.Walk is Walk w ? w.Left + "." + N(w.Fresh) + "." + N(w.Quiet) + "." + w.By : "-", L(s.Hot), s.Theme, L(s.Past), N(s.Last), L(s.Goods.Select(g => g - 4)))); foreach (Player p in s.Players) o.Append('|').Append(string.Join(",", p.Pos, p.Coins, L(p.Hand), L(p.Photos), p.From, N(p.Ticket), p.Wins, L(p.Ledger))); return o.ToString(); }
	static string BeatText(List<Beat> E) => string.Join(";", E.Select(e => string.Join(",", (int)e.T, e.P, e.A, e.B, e.C, e.D, L(e.List), L(e.Scores), L(e.Ranks), L(e.Pay), L(e.Order), L(e.Autos.Select(N)))));
	static List<int> Ints(string s) => s == "-" ? new List<int>() : s.Split('.').Select(int.Parse).ToList();
	static void Reference(string file)
	{
		Result R = null; int games = 0, states = 0, beats = 0, wise = 0, legal = 0, spaces = 0, wrong = 0; void Same(string a, string b) { if (a != b && wrong++ < 3) Console.WriteLine("  want " + a + "\n  got  " + b); }
		using StreamReader rd = new StreamReader(new GZipStream(File.OpenRead(file), CompressionMode.Decompress)); string line; while ((line = rd.ReadLine()) != null)
		{
			string rest = line.Length > 2 ? line.Substring(2) : ""; string[] w = rest.Split(' '); switch (line[0])
			{
			case 'G': { int people = int.Parse(w[0]), all = people + int.Parse(w[1]); R = Rules.Create(Enumerable.Range(0, all).Select(i => new Setup { Chara = i, Cpu = i >= people }).ToList(), uint.Parse(w[2]), Ints(w[3])); games++; break; }
			case 'S': states++; Same(rest, StateText(R.State)); break; case 'E': beats++; Same(rest, BeatText(R.Beats)); break; case 'I': wise++; Same(rest, Ai.Choose(R.State).Write()); break;
			case 'A': { int by = int.Parse(w[0]); Move a = Move.Read(string.Join(" ", w.Skip(2))); legal++; Same(line, "A " + by + " " + N(Rules.IsLegal(R.State, by, a)) + " " + a.Write()); if (w[1] == "1") R = Rules.Reduce(R.State, by, a); break; }
			case 'B': { Stop s = Board.Stops[int.Parse(w[0])]; spaces++; Same("near", (int)s.Kind == int.Parse(w[1]) && Math.Abs(s.Lon - double.Parse(w[2])) < 1e-9 && Math.Abs(s.Lat - double.Parse(w[3])) < 1e-9 && L(Board.Next[s.Id]) == w[4] ? "near" : line); break; }
			}
		}
		Ok(wrong == 0 && games == 210 && spaces == Board.Stops.Count, $"same as the live game: {games} games, {states} states, {beats} lists of events, {wise} computer moves, {legal} legal checks, {spaces} spaces; differences {wrong}");
	}
	static Rand Source(int seed) { Random g = new Random(seed); return () => g.NextDouble(); }
	static void Minis()
	{
		int fine = 0, runs = 0; string stuck = ""; for (int m = 0; m < Data.MINIS.Length; m++) for (int run = 0; run < 24; run++)
		{
			Play p = Play.Make(m, Source(1000 * m + run), run % 2 == 1); Rand r = Source(77 + run); double t = 0; bool pen = false; for (; !p.Done && t < 60000; t += 16)
			{
				p.Tick(16); View V = p.V; if (run % 4 == 3) continue; /* nobody touches anything */ if (r() < 0.08) { int n = V.Cells.Count + V.Buttons.Count; if (n > 0) { int i = Chance.Roll(r, n), c = V.Cells.Count; p.Press(i < c ? i : Play.Button + i - c); if (r() < 0.5) p.Release(); } if (V.Slider) p.Slide(V.Min + Chance.Roll(r, V.Max - V.Min + 1)); }
				if (V.Arena || V.Canvas) { p.Touch(pen ? (r() < 0.05 ? Touch.Up : Touch.Move) : Touch.Down, r() * 100, r() * 100); pen = r() < 0.9; }
			}
			runs++; if (p.Done && p.Score >= 0 && t <= Data.MINIS[m].Sec * 1000 + 32) fine++; else stuck += " " + Data.MINIS[m].Id;
		}
		Ok(fine == runs && Data.MINIS.Length == 50, $"50 mini-games end in time: {fine} of {runs}{stuck}"); Play At(string id, int ms) { Play p = Play.Make(Board.MiniById(id), Source(5), false); for (int t = 0; t < ms; t++) p.Tick(1); return p; } int Finish(Play p) { while (!p.Done) p.Tick(10); return p.Score; }
		{ Play p = At("stop_at_10", 10000); p.Press(Play.Button); Ok(Finish(p) == 0, "STOP AT 10 stopped at 10.00 is 0 off"); } { Play p = At("countdown_zero", 7250); p.Press(Play.Button); Ok(Finish(p) == 250, "COUNTDOWN ZERO 0.25 s late is 250 off"); }
		{ Play p = At("hold_it", 500); p.Press(Play.Button); for (int i = 0; i < 4100; i++) p.Tick(1); p.Release(); Ok(Finish(p) == 100, "HOLD IT held for 4.10 s is 100 off"); } { Play p = At("beat_stop", 5500); p.Press(Play.Button); Ok(Finish(p) == 0, "BEAT STOP on beat 8 is 0 off"); }
		{ Play p = At("number_flash", 100); for (int i = 0; i < 3000 && !p.Done; i++) { string want = p.V.Digits.En; if (want[0] != '_' && p.V.AskColor == "") { while (p.V.Digits.En[0] != '_' && !p.Done) p.Tick(10); foreach (char c in want) p.Press(c == '0' ? 9 : c - '1'); } p.Tick(10); } Ok(p.Score >= 6, "NUMBER FLASH can be won by remembering: " + p.Score); }
		List<List<P2>> Lines(Shape s) => s.Lines.Select(l => l.ToList()).ToList(); int half = Play.Likeness(new List<List<P2>> { new List<P2> { new P2(0, 0), new P2(100, 0) } }, Lines(Data.SHAPES[0])); Ok(Data.SHAPES.All(s => Play.Likeness(Lines(s), Lines(s)) == 100) && half < 60, "drawing: the model itself is 100, a straight line is " + half);
	}
	static void Card()
	{
		Tactile Grab(double gy) { Tactile c = new Tactile(); c.Down(0, gy, 0, 0, 0, 100, 140); double t = 0; for (int i = 1; i <= 30; i++) { t += 0.016; c.Move(i * 2, gy, t); c.Tick(0.016, t); } for (int i = 0; i < 40; i++) { t += 0.016; c.Tick(0.016, t); } return c; }
		Tactile top = Grab(-60), low = Grab(60); Ok(top.Turn.X * low.Turn.X < 0 && Math.Abs(top.Turn.X) > 4, $"a card turns the other way when it is taken at the other end: {top.Turn.X:0.0} / {low.Turn.X:0.0}"); Tactile.End e = top.Up(5); double least = 0; for (int i = 0; i < 200; i++) { top.Tick(0.016, 6 + i * 0.016); least = Math.Min(least, top.X.X); } Ok(e == Tactile.End.Home && top.Resting && top.X.X == 0 && least < -0.5, $"a slow release swings home past the middle and rests: {least:0.0}");
		Tactile.End Swipe(double dx, double dy, int n, bool calm = false) { Tactile c = new Tactile { Calm = calm }; c.Down(0, 0, 0, 0, 0, 100, 140); for (int i = 1; i <= n; i++) c.Move(dx * i, dy * i, i * 0.016); return c.Up(n * 0.016); }
		Ok(Swipe(2, -30, 5) == Tactile.End.Flick && Swipe(2, -30, 5, true) == Tactile.End.Flick, "a quick flick up plays, also with reduced motion"); Ok(Swipe(0, 30, 5) == Tactile.End.Home && Swipe(30, 0, 5) == Tactile.End.Home && Swipe(0, -9, 3) == Tactile.End.Home, "a flick down, to the side or a short twitch does not play"); Ok(Swipe(0, -1, 4) == Tactile.End.Tap, "a still finger is a tap");
	}
	static void Trips()
	{
		List<Setup> Mix(int people, int cpus) => Enumerable.Range(0, people + cpus).Select(i => new Setup { Chara = i % 4, Cpu = i >= people, Name = i > 0 ? "" : "しゅう A" }).ToList(); string yes = ""; for (int p = 0; p < 6; p++) for (int c = 0; c < 5; c++) if (Trip.Allowed(Mix(p, c))) yes += p + "+" + c + " "; Ok(yes == "1+1 2+0 2+1 2+2 3+0 3+1 4+0 ", "allowed players: " + yes);
		Trip T = new Trip(); T.Start(Mix(1, 1), 42, new List<int> { 3, 7 }); int n = 0; bool same = true; while (T.State.Phase != Phase.Over && n++ < 3000) { if (T.CpuTurn) T.CpuStep(); else T.Send(0, T.State.Phase == Phase.Duel ? Move.Mini(new List<int> { -1, -1 }) : Ai.Choose(T.State)); if (n % 25 == 0) { Trip U = Trip.Load(T.Save()); same &= U != null && StateText(U.State) == StateText(T.State) && U.Seats[0].Name == "しゅう A"; } }
		Ok(T.State.Phase == Phase.Over && same, "a trip of one person and one computer traveler ends; saved and loaded on the way it is the same"); Ok(Trip.Load("") == null && Trip.Load("hotspothunt 1\nseed 1\nseat 0 0 A\n") == null && Trip.Load(T.Save() + "do 0 card 9 -1 -1\n") == null, "a broken save is refused");
	}
	static int Main(string[] a) { Reference(a[0]); Minis(); Card(); Trips(); Console.WriteLine(bad > 0 ? bad + " FAILED" : "all passed"); return bad > 0 ? 1 : 0; }
}
