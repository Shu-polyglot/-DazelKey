using System;
using System.Collections.Generic;
using System.Linq;

namespace HotSpot.Core
{
/** A round: a mini-game gives coins and the order of play, then everybody plays one card and does what the space at the end says, nothing more.
    Three hot spots at a time; a photo there costs 10 coins; most photos after 10 rounds win. If the lead is shared, up to 10 extra rounds follow. */
public static class Rules
{
	public const int Rounds = 10, Extra = 10, HandSize = 5, PhotoCost = 10, JumpCost = 5, StartCoins = 10, PickRound = 8, PickOf = 3, GoodsCount = 3, MaxSeats = 4, DuelOne = 10; public static readonly int[] MiniPay = { 10, 5, 3, 1 };
	/** One person always plays against exactly one computer traveler; more people may add some, up to four seats */
	public static int CpuMin(int people) => people <= 1 ? 1 : 0; public static int CpuMax(int people) => people <= 1 ? 1 : MaxSeats - people;
	/** One against the rest: how many have to be beaten, and coins for each of the others */
	public static int DuelNeed(int seats) => Math.Min(2, seats - 1); public static int DuelRest(int seats) => seats == 2 ? 5 : 3;
	/** Birthday and snacks: coins per other traveler */
	public static int GiftOf(int seats) => seats == 2 ? 4 : seats == 3 ? 3 : 2;

	static double NextRand(GameState s) { unchecked { s.Rng += 0x6d2b79f5u; uint t = (s.Rng ^ (s.Rng >> 15)) * (1u | s.Rng); t = (t + (t ^ (t >> 7)) * (61u | t)) ^ t; return (t ^ (t >> 14)) / 4294967296.0; } }
	static int Roll(GameState s, int n) => (int)(NextRand(s) * n); static Rand RandOf(GameState s) => () => NextRand(s);
	static Beat Add(List<Beat> ev, Ev t, int p, int a = 0, int b = 0, int c = 0, int d = 0) { Beat e = new Beat { T = t, P = p, A = a, B = b, C = c, D = d }; ev.Add(e); return e; }
	static int AnyVehicle(GameState s) => 4 + Roll(s, Cards.Vehicles);
	static int Coins(Player p, int n, Source src, List<Beat> ev) { int d = Math.Max(-p.Coins, n); if (d == 0) return 0; p.Coins += d; p.Ledger[(int)src] += d; Add(ev, Ev.Coins, p.Id, d, (int)src); return d; }
	static void Gain(Player p, int c, List<Beat> ev) { p.Hand.Add(c); Add(ev, Ev.Gain, p.Id, c); }
	static void ChangeHand(Player p, int to, List<Beat> ev) { for (int i = 0; i < p.Hand.Count; i++) if (!Cards.IsVehicle(p.Hand[i])) p.Hand[i] = to; Add(ev, Ev.Hand, p.Id, to == 3 ? 1 : 0).List = new List<int>(p.Hand); }
	static double Out(int n, int lo, int hi) => Math.Max(0, lo - n) * 1.5 + Math.Max(0, n - hi);

	/** Three countries that share a theme: not too near, not too far, apart from each other, and fair for everybody */
	static void NewHots(GameState s, Why why, List<Beat> ev)
	{
		if (why == Why.Final && s.Hot.Count > 0) { Add(ev, Ev.HotSpots, s.Turn, s.Theme, (int)why).List = new List<int>(s.Hot); return; }
		List<int> themes = new List<int>(), P = new List<int>(), set = new List<int>(); for (int i = 0; i < 3; i++) if (i != s.Theme) themes.Add(i); s.Theme = themes[Roll(s, themes.Count)];
		for (int k = 0; k < Data.PLACES.Length; k++) if (Data.PLACES[k].Kind == SpaceKind.Country && !s.Past.Contains(k) && !s.Players.Exists(p => p.Pos == k)) P.Add(k);
		double best = double.MaxValue; int seats = s.Players.Count; int[] T = new int[3], first = new int[seats];
		for (int a = 0; a < P.Count; a++) for (int b = a + 1; b < P.Count; b++) for (int c = b + 1; c < P.Count; c++)
		{
			T[0] = P[a]; T[1] = P[b]; T[2] = P[c]; for (int i = 0; i < seats; i++) first[i] = Board.Inf; double v = 0; foreach (int k in T) { int near = Board.Inf; for (int i = 0; i < seats; i++) { int d = Board.Steps(s.Players[i].Pos, k); near = Math.Min(near, d); first[i] = Math.Min(first[i], d); } v += Out(near, 2, 7); }
			int hi = first[0], lo = first[0]; foreach (int x in first) { hi = Math.Max(hi, x); lo = Math.Min(lo, x); } v = v + (hi - lo) * 0.5 + Out(hi, 0, 7) * 0.5; v += Out(Board.Steps(T[0], T[1]), 4, 60); v += Out(Board.Steps(T[1], T[2]), 4, 60); v += Out(Board.Steps(T[0], T[2]), 4, 60); v += NextRand(s) * 6;
			if (v < best) { best = v; set = new List<int>(T); }
		}
		s.Hot = set; s.Past = new List<int>(set); Add(ev, Ev.HotSpots, s.Turn, s.Theme, (int)why).List = new List<int>(set);
	}
	static int FirstHuman(GameState s) => Math.Max(0, s.Players.FindIndex(p => !p.Cpu));
	static void FillBag(GameState s) { if (s.Bag.Count >= PickOf) return; List<int> old = new List<int>(s.Bag); foreach (int x in Chance.MiniOrder(RandOf(s), new List<int>())) if (!old.Contains(x)) s.Bag.Add(x); }
	static int NextMini(GameState s) { FillBag(s); int m = s.Bag[0]; s.Bag.RemoveAt(0); return m; }
	static int LastPlaced(GameState s) { List<int> R = Standing(s.Players); int low = R.Max(); for (int i = s.Order.Count - 1; i >= 0; i--) if (R[s.Order[i]] == low) return s.Order[i]; return 0; }
	static void NewRound(GameState s, List<Beat> ev)
	{
		s.Round++; s.Mini = -1; s.Offer.Clear(); s.At = 0; s.Turn = FirstHuman(s); Add(ev, Ev.Round, s.Turn, s.Round, s.Last ? 1 : 0);
		if (s.Round >= PickRound) { s.Phase = Phase.Pick; s.Turn = LastPlaced(s); FillBag(s); s.Offer = s.Bag.GetRange(0, PickOf); return; } s.Phase = Phase.Mini; s.Mini = NextMini(s);
	}
	static void StartTurn(GameState s, List<Beat> ev) { s.Turn = s.Order[s.At]; s.Me.From = -1; s.Walk = null; s.Goods.Clear(); s.Phase = Phase.Move; Add(ev, Ev.Turn, s.Turn, s.Round); }
	static void Finish(GameState s, bool early, List<Beat> ev) { s.Phase = Phase.Over; List<int> R = Standing(s.Players), ranking = s.Players.Select(p => p.Id).OrderBy(i => R[i]).ToList(); s.Turn = ranking[0]; Beat e = Add(ev, Ev.Win, ranking[0], s.Last ? 1 : 0, early ? 1 : 0); e.List = ranking; e.Ranks = R; }
	static bool Tied(GameState s) { int n = s.Players.Max(p => p.Photos.Count); return s.Players.Count(p => p.Photos.Count == n) > 1; }
	static void EndTurn(GameState s, List<Beat> ev)
	{
		Player p = s.Me; p.From = -1; s.Walk = null; s.Goods.Clear(); List<int> drawn = new List<int>(); while (p.Hand.Count < HandSize) { int c = 1 + Roll(s, 3); p.Hand.Add(c); drawn.Add(c); } if (drawn.Count > 0) Add(ev, Ev.Draw, p.Id).List = drawn;
		if (++s.At < s.Order.Count) { StartTurn(s, ev); return; } if (s.Round == Rounds) { if (!Tied(s)) { Finish(s, false, ev); return; } s.Last = true; NewHots(s, Why.Final, ev); } else if (s.Last && s.Round >= Rounds + Extra) { Finish(s, false, ev); return; } NewRound(s, ev);
	}
	static void Step(GameState s, int to, List<Beat> ev) { Player p = s.Me; Walk w = s.Walk.Value; w.Left--; w.Fresh = false; s.Walk = w; Add(ev, Ev.Step, p.Id, p.Pos, to, w.Left); p.From = p.Pos; p.Pos = to; }
	static void Advance(GameState s, List<Beat> ev) { while (s.Walk.Value.Left > 0) { List<int> E = Exits(s); if (E.Count > 1) { s.Phase = Phase.Fork; Add(ev, Ev.Fork, s.Turn, s.Me.Pos, s.Walk.Value.Left); return; } Step(s, E[0], ev); } Land(s, ev); }
	static void Travel(Player p, Ride mode, int to, List<Beat> ev) { Add(ev, Ev.Ride, p.Id, (int)mode, p.Pos, to); p.Pos = to; p.From = -1; }
	static void Surprise(GameState s, int which, List<Beat> ev)
	{
		Player p = s.Me; string id = Data.SURPRISES[which].Id; List<Player> others = s.Players.FindAll(q => q.Id != p.Id); int gift = GiftOf(s.Players.Count), to = id == "swap" && others.Count > 0 ? others[Roll(s, others.Count)].Id : -1; Add(ev, Ev.Surprise, p.Id, which, to); const Source S = Source.Surprise;
		switch (id)
		{
		case "wallet": Coins(p, 5, S, ev); break; case "show": Coins(p, 8, S, ev); break; case "rain": Coins(p, -3, S, ev); break; case "repair": Coins(p, -5, S, ev); break; case "parade": foreach (Player q in s.Players) Coins(q, 3, S, ev); break;
		case "treat": { int n = 0; foreach (Player q in others) n -= Coins(q, -gift, S, ev); Coins(p, n, S, ev); break; }
		case "round": foreach (Player q in others) { int n = -Coins(p, -gift, S, ev); Coins(q, n, S, ev); } break;
		case "parcel": Gain(p, AnyVehicle(s), ev); break; case "ticket": p.Ticket = true; Add(ev, Ev.Ticket, p.Id); break;
		case "swap": if (to >= 0) { Player q = s.Players[to]; Add(ev, Ev.Swap, p.Id, to, p.Pos, q.Pos); int at = p.Pos; p.Pos = q.Pos; q.Pos = at; } break;
		case "wind": { List<int> A = Board.Airports(); A.Remove(p.Pos); Travel(p, Ride.Plane, A[Roll(s, A.Count)], ev); break; }
		case "shortcut": s.Walk = new Walk { Left = 3, Quiet = true }; Advance(s, ev); return;
		case "shoes": ChangeHand(p, 3, ev); break; case "blister": ChangeHand(p, 1, ev); break;
		case "rumour":
		{
			int old = s.Hot[Roll(s, s.Hot.Count)]; List<int> T = new List<int>(); for (int k = 0; k < Data.PLACES.Length; k++) if (Data.PLACES[k].Kind == SpaceKind.Country && !s.Hot.Contains(k) && !s.Players.Exists(q => q.Pos == k)) T.Add(k);
			s.Hot[s.Hot.IndexOf(old)] = T[Roll(s, T.Count)]; Add(ev, Ev.HotSpots, p.Id, s.Theme, (int)Why.Moved).List = new List<int>(s.Hot); break;
		}
		}
		EndTurn(s, ev);
	}
	/** Only the space where a card has taken the traveler does something. Where a surprise or a jump leads, nothing more happens. */
	static void Land(GameState s, List<Beat> ev)
	{
		Player p = s.Me; SpaceKind kind = Board.Stops[p.Pos].Kind; bool quiet = s.Walk.HasValue && s.Walk.Value.Quiet; s.Walk = null; p.From = -1; Add(ev, Ev.Land, p.Id, p.Pos, (int)kind, quiet ? 1 : 0); if (quiet) { EndTurn(s, ev); return; }
		switch (kind)
		{
		case SpaceKind.Start: Gain(p, AnyVehicle(s), ev); break;
		case SpaceKind.Country: if (s.Hot.Contains(p.Pos)) { if (CanPay(p)) { s.Phase = Phase.Photo; return; } Add(ev, Ev.Poor, p.Id, p.Pos); } break;
		case SpaceKind.Airport: case SpaceKind.Seaport: if (p.Coins >= JumpCost) { s.Phase = Phase.Port; return; } break;
		case SpaceKind.Job: { int j = Roll(s, Data.JOBS.Length); Add(ev, Ev.Job, p.Id, j, Data.JOBS[j].Pay); Coins(p, Data.JOBS[j].Pay, Source.Job, ev); break; }
		case SpaceKind.Train: Gain(p, Cards.Train, ev); break;
		case SpaceKind.Duel: s.Phase = Phase.Duel; s.Mini = NextMini(s); Add(ev, Ev.DuelStart, p.Id, s.Mini); return;
		case SpaceKind.Shop: { List<int> V = new List<int> { 4, 5, 6, 7, 8, 9 }; s.Goods.Clear(); while (s.Goods.Count < GoodsCount) { int k = Roll(s, V.Count); s.Goods.Add(V[k]); V.RemoveAt(k); } s.Phase = Phase.Shop; return; }
		case SpaceKind.Surprise: Surprise(s, Roll(s, Data.SURPRISES.Length), ev); return;
		}
		EndTurn(s, ev);
	}
	/** true = that was the last photo of the game */
	static bool Photo(GameState s, List<Beat> ev)
	{
		Player p = s.Me; int k = p.Pos, id = k * 3 + s.Theme; bool free = p.Ticket; if (free) p.Ticket = false; else Coins(p, -PhotoCost, Source.Photo, ev); p.Photos.Add(id); Add(ev, Ev.Photo, p.Id, k, id, free ? 1 : 0); s.Hot.Remove(k);
		if (s.Last) { p.Photos.Add(id); Add(ev, Ev.Photo, p.Id, k, id, 1, 1); Finish(s, true, ev); return true; } if (s.Hot.Count > 0) Add(ev, Ev.HotSpots, p.Id, s.Theme, (int)Why.Taken).List = new List<int>(s.Hot); else NewHots(s, Why.New, ev); return false;
	}
	static List<int> ScoresOf(GameState s, List<int> raw) { List<int> o = new List<int>(); for (int i = 0; i < raw.Count; i++) o.Add(raw[i] >= 0 ? raw[i] : Chance.CpuScore(Data.MINIS[s.Mini], s.Players[i].Cpu ? s.Players[i].Chara : -1, RandOf(s))); return o; }
	/** Coins for the places, and the order of play. A tie gives the same coins; who goes first is then drawn by lot. */
	static void PlayMini(GameState s, List<int> raw, List<Beat> ev)
	{
		bool high = Data.MINIS[s.Mini].High; List<int> sc = ScoresOf(s, raw), ranks = new List<int>(), pay = new List<int>(); List<double> lot = new List<double>(); foreach (int x in sc) { int r = 1 + sc.Count(y => high ? y > x : y < x); ranks.Add(r); pay.Add(MiniPay[r - 1]); } foreach (int _ in sc) lot.Add(NextRand(s));
		s.Order = s.Players.Select(p => p.Id).OrderBy(i => ranks[i]).ThenBy(i => lot[i]).ToList(); Beat e = Add(ev, Ev.MiniGame, s.Order[0], s.Mini, s.Round); e.Scores = sc; e.Autos = raw.ConvertAll(x => x < 0); e.Ranks = ranks; e.Pay = pay; e.Order = new List<int>(s.Order);
		foreach (Player p in s.Players) { p.Coins += pay[p.Id]; p.Ledger[(int)Source.Mini] += pay[p.Id]; if (ranks[p.Id] == 1) p.Wins++; } s.Mini = -1; s.At = 0; StartTurn(s, ev);
	}
	/** One against the rest. A tie does not beat anybody. */
	static void PlayDuel(GameState s, List<int> raw, List<Beat> ev)
	{
		bool high = Data.MINIS[s.Mini].High; List<int> sc = ScoresOf(s, raw), pay = new List<int>(); int me = s.Turn, need = DuelNeed(sc.Count), beaten = 0; for (int i = 0; i < sc.Count; i++) if (i != me && (high ? sc[me] > sc[i] : sc[me] < sc[i])) beaten++;
		bool won = beaten >= need; for (int i = 0; i < sc.Count; i++) pay.Add(i == me ? (won ? DuelOne : 0) : won ? 0 : DuelRest(sc.Count)); Beat e = Add(ev, Ev.Duel, me, s.Mini, beaten, need, won ? 1 : 0); e.Scores = sc; e.Autos = raw.ConvertAll(x => x < 0); e.Pay = pay; foreach (Player p in s.Players) { p.Coins += pay[p.Id]; p.Ledger[(int)Source.Duel] += pay[p.Id]; } s.Mini = -1; EndTurn(s, ev);
	}

	/** The caller has to pass 2 to 4 travelers */
	public static Result Create(List<Setup> setup, uint seed, List<int> recent)
	{
		GameState s = new GameState { Rng = seed }; Result R = new Result { State = s }; for (int i = 0; i < setup.Count; i++) { s.Order.Add(i); Player p = new Player { Name = setup[i].Name, Chara = setup[i].Chara, Cpu = setup[i].Cpu, Id = i, Coins = StartCoins, Hand = Chance.Shuffled(new[] { 1, 1, 2, 2, 3 }, RandOf(s)) }; p.Ledger[0] = StartCoins; s.Players.Add(p); }
		s.Bag = Chance.MiniOrder(RandOf(s), recent); NewHots(s, Why.Start, R.Beats); NewRound(s, R.Beats); return R;
	}
	/** Places 1 to 4: most photos, then most coins. Equal in both = the same place. */
	public static List<int> Standing(List<Player> P) => P.ConvertAll(p => 1 + P.Count(q => q.Photos.Count > p.Photos.Count || (q.Photos.Count == p.Photos.Count && q.Coins > p.Coins)));
	public static List<int> Exits(GameState s) => Board.Next[s.Me.Pos].FindAll(k => k != s.Me.From);
	public static bool CanPay(Player p) => p.Ticket || p.Coins >= PhotoCost; public static bool CanPhoto(GameState s) => (s.Phase == Phase.Photo || s.Phase == Phase.Move) && s.Hot.Contains(s.Me.Pos) && CanPay(s.Me);
	/** Spaces a plane or coach card can go to from here */
	public static List<int> Targets(GameState s, int c) { List<int> T = c == Cards.Plane ? Board.Airports() : c == Cards.Coach ? new List<int>(s.Hot) : new List<int>(); T.Remove(s.Me.Pos); return T; }
	/** Every space that can be the end of exactly n steps */
	public static List<int> Reachable(GameState s, int n) { List<int> o = new List<int>(); void Go(int at, int from, int left) { if (left == 0) { if (!o.Contains(at)) o.Add(at); return; } foreach (int to in Board.Next[at]) if (to != from) Go(to, at, left - 1); } Go(s.Me.Pos, s.Me.From, n); return o; }
	public static bool IsLegal(GameState s, int by, Move a)
	{
		if (by < 0 || by >= s.Players.Count || s.Phase == Phase.Over || (by != s.Turn && !(s.Phase == Phase.Duel && !s.Players[by].Cpu))) return false; Player p = s.Me;
		switch (a.Type)
		{
		case Act.Pick: return s.Phase == Phase.Pick && a.I >= 0 && a.I < s.Offer.Count;
		case Act.Mini: if ((s.Phase != Phase.Mini && s.Phase != Phase.Duel) || a.Scores.Count != s.Players.Count) return false; for (int i = 0; i < a.Scores.Count; i++) if (a.Scores[i] != -1 && (a.Scores[i] < 0 || s.Players[i].Cpu)) return false; return true;
		case Act.Card: { if (s.Phase != Phase.Move || a.I < 0 || a.I >= p.Hand.Count) return false; int c = p.Hand[a.I]; if (!Cards.IsVehicle(c)) return a.N == -1 && a.To == -1; if (c >= Cards.Plane) return Targets(s, c).Contains(a.To); VehicleDef V = Cards.Def(c); if (a.To != -1) return false; return V.StepCount > 1 ? Array.IndexOf(V.Steps, a.N, 0, V.StepCount) >= 0 : a.N == -1; }
		case Act.Go: return s.Phase == Phase.Fork && Exits(s).Contains(a.To);
		case Act.Photo: return s.Phase == Phase.Photo || (s.Phase == Phase.Move && a.I == 1 && CanPhoto(s));
		case Act.Jump: return s.Phase == Phase.Port && (a.To == -1 || (p.Coins >= JumpCost && Board.Links(p.Pos).Contains(a.To)));
		default: return s.Phase == Phase.Shop && (a.I == -1 || (a.I >= 0 && a.I < s.Goods.Count && Cards.Def(s.Goods[a.I]).Price <= p.Coins));
		}
	}
	/** An illegal move changes nothing and has no beats */
	public static Result Reduce(GameState old, int by, Move a)
	{
		Result R = new Result { State = old }; if (!IsLegal(old, by, a)) return R; GameState s = R.State = old.Copy(); List<Beat> ev = R.Beats; Player p = s.Me; s.Seq++;
		switch (a.Type)
		{
		case Act.Pick: { int id = s.Offer[a.I]; s.Bag.RemoveAll(x => x == id); s.Mini = id; s.Offer.Clear(); Add(ev, Ev.Pick, p.Id, id); s.Phase = Phase.Mini; s.Turn = FirstHuman(s); break; }
		case Act.Mini: if (s.Phase == Phase.Duel) PlayDuel(s, a.Scores, ev); else PlayMini(s, a.Scores, ev); break;
		case Act.Card:
		{
			int c = p.Hand[a.I]; p.Hand.RemoveAt(a.I); if (c >= Cards.Plane) { Add(ev, Ev.Card, p.Id, a.I, c, 0, a.To); Travel(p, c == Cards.Plane ? Ride.Plane : Ride.Bus, a.To, ev); Land(s, ev); break; }
			int n = c; if (Cards.IsVehicle(c)) { VehicleDef V = Cards.Def(c); n = V.LotTo > 0 ? V.LotFrom + Roll(s, V.LotTo - V.LotFrom + 1) : a.N != -1 ? a.N : V.Steps[0]; } Add(ev, Ev.Card, p.Id, a.I, c, n, -1); p.From = -1; s.Walk = new Walk { Left = n, Fresh = true, By = Cards.IsVehicle(c) ? c : 0 }; Advance(s, ev); break;
		}
		case Act.Go: s.Phase = Phase.Move; Step(s, a.To, ev); Advance(s, ev); break;
		case Act.Photo: { bool early = s.Phase == Phase.Move; if (a.I == 1 && Photo(s, ev)) break; if (!early) EndTurn(s, ev); break; }
		case Act.Jump: if (a.To != -1) { Ride m = Board.Stops[p.Pos].Kind == SpaceKind.Airport ? Ride.Plane : Ride.Ferry; Coins(p, -JumpCost, Source.Port, ev); Travel(p, m, a.To, ev); } EndTurn(s, ev); break;
		default: if (a.I != -1) { int v = s.Goods[a.I]; Coins(p, -Cards.Def(v).Price, Source.Shop, ev); Gain(p, v, ev); } EndTurn(s, ev); break;
		}
		return R;
	}
}
}
