using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
/** What a computer traveler does. It sees only what a person sees; walking cards are played blind. */
public static class Ai
{
	const double Nowhere = 1e18;
	static double[] FieldOf(List<int> hot, bool ports)
	{
		int size = Board.Stops.Count; double[] d = new double[size]; bool[] done = new bool[size]; for (int k = 0; k < size; k++) d[k] = Nowhere; foreach (int k in hot) d[k] = 0;
		for (;;) { int i = -1; for (int k = 0; k < size; k++) if (!done[k] && d[k] < Nowhere && (i < 0 || d[k] < d[i])) i = k; if (i < 0) return d; done[i] = true; foreach (int k in Board.Next[i]) d[k] = Math.Min(d[k], d[i] + 1); if (ports) foreach (int k in Board.Links(i)) d[k] = Math.Min(d[k], d[i] + 2); }
	}
	/** Small numbers decide between equal ways: the use of the space at the end */
	static double TasteOf(int space) { switch (Board.Stops[space].Kind) { case SpaceKind.Start: return 0.6; case SpaceKind.Airport: case SpaceKind.Seaport: return 0.1; case SpaceKind.Job: return 0.8; case SpaceKind.Surprise: case SpaceKind.Duel: return 0.4; case SpaceKind.Shop: return 0.3; case SpaceKind.Train: return 0.7; default: return 0; } }
	/** How far it still is after a walk of exactly n steps. Standing beside a hot spot is worth more than having run past it. */
	static double BestAfter(double[] D, int pos, int from, int n) { if (n == 0) return D[pos] > 0 ? D[pos] + 1.2 - TasteOf(pos) : 0; double v = Nowhere; foreach (int to in Board.Next[pos]) if (to != from) v = Math.Min(v, BestAfter(D, to, pos, n - 1)); return v; }
	public static Move Choose(GameState s)
	{
		Player p = s.Me; bool rich = Rules.CanPay(p); double[] D = FieldOf(s.Hot, p.Coins >= Rules.JumpCost + (p.Ticket ? 0 : Rules.PhotoCost)); double here = D[p.Pos];
		switch (s.Phase)
		{
		case Phase.Pick: return Move.Pick(s.Seq % s.Offer.Count);
		case Phase.Mini: case Phase.Duel: return Move.Mini(s.Players.ConvertAll(_ => -1));
		case Phase.Photo: return Move.Photo(true);
		case Phase.Shop: { int keep = rich ? Rules.PhotoCost : 0, at = -1, w = -1; for (int i = 0; i < s.Goods.Count; i++) { int g = s.Goods[i], want = Cards.Def(g).Price + keep > p.Coins ? 0 : g == Cards.Coach ? 9 : g == Cards.Taxi ? (here < 4 ? 5 : 2) : g == Cards.Train ? (here > 3 ? 3 : 1) : g == Cards.Balloon ? (here > 4 ? 2 : 0) : g == Cards.Heli ? (here > 7 ? 3 : 0) : 1; if (want > w) { w = want; at = i; } } return Move.Buy(w > 1 ? at : -1); }
		case Phase.Port: { int to = -1; foreach (int k in Board.Links(p.Pos)) if (to < 0 || D[k] < D[to]) to = k; return Move.Jump(D[to] + 1 < here ? to : -1); }
		case Phase.Fork: { int to = -1; double v = 0; foreach (int k in Rules.Exits(s)) { double x = BestAfter(D, k, p.Pos, s.Walk.Value.Left - 1); if (to < 0 || x < v) { v = x; to = k; } } return Move.Go(to); }
		}
		if (Rules.CanPhoto(s)) return Move.Photo(true);
		List<int> blind = new List<int>(); for (int i = 0; i < p.Hand.Count; i++) if (!Cards.IsVehicle(p.Hand[i])) blind.Add(i); double best = Nowhere * 10; Move a = Move.Card(0);
		void Put(double x, Move b) { if (x < best - 1e-9) { best = x; a = b; } } double Walk(int n) => BestAfter(D, p.Pos, -1, n); double Mean(int lo, int hi) { double t = 0; for (int n = lo; n <= hi; n++) t += Walk(n); return t / (hi - lo + 1); }
		if (blind.Count > 0) Put(Mean(1, 3), Move.Card(blind[s.Seq % blind.Count]));
		for (int i = 0; i < p.Hand.Count; i++) { int c = p.Hand[i]; if (!Cards.IsVehicle(c)) continue; VehicleDef V = Cards.Def(c); if (V.LotTo > 0) Put(Mean(V.LotFrom, V.LotTo) + 0.4, Move.Card(i)); else if (V.StepCount > 0) { for (int k = 0; k < V.StepCount; k++) Put(Walk(V.Steps[k]) + 0.8, V.StepCount > 1 ? Move.Card(i, V.Steps[k]) : Move.Card(i)); } else foreach (int to in Rules.Targets(s, c)) Put(D[to] + (c == Cards.Coach ? (rich ? 0.9 : 99) : 1.6), Move.Card(i, -1, to)); }
		return a;
	}
}
}
