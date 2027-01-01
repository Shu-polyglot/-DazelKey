using System; using System.Collections.Generic; using System.IO; using System.IO.Compression; using System.Linq; using System.Text; using HotSpot.Core;
/* Compares the board with the one recorded from the live game, plays whole trips by the rules, and tries the cards and the save. The recorded games themselves include mini-games and no longer apply. */
static class CoreTest
{
	static int bad; static void Ok(bool v, string what) { Console.WriteLine((v ? "ok   " : "FAIL ") + what); if (!v) bad++; } static int N(bool b) => b ? 1 : 0; static string L(IEnumerable<int> a) { string s = string.Join(".", a); return s == "" ? "-" : s; }
	static string StateText(GameState s) { StringBuilder o = new StringBuilder(); o.Append(string.Join("|", s.Rng, s.Seq, s.Round, L(s.Order), s.At, s.Turn, (int)s.Phase, s.Walk is Walk w ? w.Left + "." + N(w.Fresh) + "." + N(w.Quiet) + "." + w.By : "-", L(s.Hot), s.Theme, L(s.Past), N(s.Last), L(s.Goods.Select(g => g - 4)))); foreach (Player p in s.Players) o.Append('|').Append(string.Join(",", p.Pos, p.Coins, L(p.Hand), L(p.Photos), p.From, N(p.Ticket), L(p.Ledger))); return o.ToString(); }
	static void Spaces(string file)
	{
		int spaces = 0, wrong = 0; using StreamReader rd = new StreamReader(new GZipStream(File.OpenRead(file), CompressionMode.Decompress)); string line; while ((line = rd.ReadLine()) != null) if (line.StartsWith("B ")) { string[] w = line.Substring(2).Split(' '); Stop s = Board.Stops[int.Parse(w[0])]; spaces++; if (!((int)s.Kind == int.Parse(w[1]) && Math.Abs(s.Lon - double.Parse(w[2])) < 1e-9 && Math.Abs(s.Lat - double.Parse(w[3])) < 1e-9 && L(Board.Next[s.Id]) == w[4])) wrong++; }
		Ok(wrong == 0 && spaces == Board.Stops.Count && spaces == 117, $"the board is the one of the live game: {spaces} spaces, differences {wrong}");
	}
	/** Computer moves for everybody until the end, in all allowed mixes */
	static void Whole()
	{
		int games = 0, over = 0, moves = 0, photos = 0, order = 0, duels = 0, minus = 0; foreach ((int people, int cpus) in new[] { (1, 1), (2, 0), (2, 1), (2, 2), (3, 0), (3, 1), (4, 0) }) for (uint seed = 1; seed <= 30; seed++)
		{
			GameState s = Rules.Create(Enumerable.Range(0, people + cpus).Select(i => new Setup { Chara = i, Cpu = i >= people }).ToList(), seed * 7919).State; games++; int n = 0; while (s.Phase != Phase.Over && n++ < 4000)
			{
				int who = s.Turn; Result r = Rules.Reduce(s, who, Ai.Choose(s)); if (r.Beats.Count == 0 && ReferenceEquals(r.State, s)) break; s = r.State; if (!s.Order.SequenceEqual(Enumerable.Range(0, people + cpus))) order++; foreach (Player p in s.Players) if (p.Coins < 0) minus++; foreach (Beat b in r.Beats) { if (b.T == Ev.Photo) photos++; if (b.T == Ev.Land && b.B == (int)SpaceKind.Duel) duels++; }
			}
			moves += n; if (s.Phase == Phase.Over) over++;
		}
		Ok(over == games && order == 0 && minus == 0 && photos > 0 && duels > 0, $"whole trips without mini-games: {over} of {games} end, {moves} moves, {photos} photos, {duels} landings on a former duel space pass quietly");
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
		Trip T = new Trip(); T.Start(Mix(1, 1), 42); int n = 0; bool same = true; while (T.State.Phase != Phase.Over && n++ < 3000) { if (T.CpuTurn) T.CpuStep(); else T.Send(0, Ai.Choose(T.State)); if (n % 25 == 0) { Trip U = Trip.Load(T.Save()); same &= U != null && StateText(U.State) == StateText(T.State) && U.Seats[0].Name == "しゅう A"; } }
		Ok(T.State.Phase == Phase.Over && same, "a trip of one person and one computer traveler ends; saved and loaded on the way it is the same"); Ok(Trip.Load("") == null && Trip.Load("hotspothunt 2\nseed 1\nseat 0 0 A\n") == null && Trip.Load(T.Save().Replace("hotspothunt 2", "hotspothunt 1")) == null && Trip.Load(T.Save() + "do 0 card 9 -1 -1\n") == null, "a broken save is refused");
	}
	static int Main(string[] a) { Spaces(a[0]); Whole(); Card(); Trips(); Console.WriteLine(bad > 0 ? bad + " FAILED" : "all passed"); return bad > 0 ? 1 : 0; }
}
