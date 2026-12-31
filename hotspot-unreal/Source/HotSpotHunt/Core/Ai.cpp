#include "Rules.h"

/* How a computer traveler plays: head for the nearest hot spot. A jump between two ports counts as 2 steps. It does not look at face-down cards. */
namespace hsh
{
namespace
{
constexpr double NOWHERE = 1e18;
std::vector<double> fieldOf(const std::vector<int>& hot, bool ports)
{
	const Board& B = board(); const size_t size = B.spaces.size(); std::vector<double> d(size, NOWHERE); std::vector<bool> done(size, false); for (int k : hot) d[k] = 0;
	for (;;) { int i = -1; for (size_t k = 0; k < size; k++) if (!done[k] && d[k] < NOWHERE && (i < 0 || d[k] < d[i])) i = static_cast<int>(k); if (i < 0) return d; done[i] = true; for (int k : B.next[i]) d[k] = std::min(d[k], d[i] + 1); if (ports) for (int k : linksAt(i)) d[k] = std::min(d[k], d[i] + 2); }
}
/** Small numbers decide between equal ways: the use of the space at the end */
double tasteOf(int space) { switch (board().spaces[space].kind) { case SpaceKind::Start: return 0.6; case SpaceKind::Airport: case SpaceKind::Seaport: return 0.1; case SpaceKind::Job: return 0.8; case SpaceKind::Surprise: case SpaceKind::Duel: return 0.4; case SpaceKind::Shop: return 0.3; case SpaceKind::Train: return 0.7; default: return 0; } }
/** How far it still is after a walk of exactly n steps. Standing beside a hot spot is worth more than having run past it. */
double bestAfter(const std::vector<double>& D, int pos, int from, int n) { if (!n) return D[pos] > 0 ? D[pos] + 1.2 - tasteOf(pos) : 0; double v = NOWHERE; for (int to : board().next[pos]) if (to != from) v = std::min(v, bestAfter(D, to, pos, n - 1)); return v; }
}
Action chooseAction(const GameState& s)
{
	const Player& p = s.players[s.turn]; const bool rich = canPay(p); const std::vector<double> D = fieldOf(s.hot, p.coins >= JUMP_COST + (p.ticket ? 0 : PHOTO_COST)); const double here = D[p.pos];
	switch (s.phase)
	{
	case Phase::Pick: return Action::pick(s.seq % static_cast<int>(s.offer.size()));
	case Phase::Mini: case Phase::Duel: return Action::mini(std::vector<int>(s.players.size(), NONE));
	case Phase::Photo: return Action::photo(true);
	case Phase::Shop:
	{
		const int keep = rich ? PHOTO_COST : 0; int at = NONE, w = -1; for (int i = 0; i < static_cast<int>(s.goods.size()); i++) { const Vehicle g = s.goods[i]; const int want = VEHICLE[g].price + keep > p.coins ? 0 : g == VCoach ? 9 : g == VTaxi ? (here < 4 ? 5 : 2) : g == VTrain ? (here > 3 ? 3 : 1) : g == VBalloon ? (here > 4 ? 2 : 0) : g == VHeli ? (here > 7 ? 3 : 0) : 1; if (want > w) { w = want; at = i; } }
		return Action::buy(w > 1 ? at : NONE);
	}
	case Phase::Port: { int to = NONE; for (int k : linksAt(p.pos)) if (to < 0 || D[k] < D[to]) to = k; return Action::jump(D[to] + 1 < here ? to : NONE); }
	case Phase::Fork: { int to = NONE; double v = 0; for (int k : exits(s)) { const double x = bestAfter(D, k, p.pos, s.walk.left - 1); if (to < 0 || x < v) { v = x; to = k; } } return Action::go(to); }
	default: break;
	}
	if (canPhoto(s)) return Action::photo(true);
	std::vector<int> blind; for (int i = 0; i < static_cast<int>(p.hand.size()); i++) if (!isVehicle(p.hand[i])) blind.push_back(i);
	double v = NOWHERE * 10; Action a = Action::card(0); const auto put = [&](double x, const Action& b) { if (x < v - 1e-9) { v = x; a = b; } }; const auto walk = [&](int n) { return bestAfter(D, p.pos, NONE, n); }; const auto mean = [&](int lo, int hi) { double t = 0; for (int n = lo; n <= hi; n++) t += walk(n); return t / (hi - lo + 1); };
	if (!blind.empty()) put(mean(1, 3), Action::card(blind[s.seq % static_cast<int>(blind.size())]));
	for (int i = 0; i < static_cast<int>(p.hand.size()); i++)
	{
		const Card c = p.hand[i]; if (!isVehicle(c)) continue; const VehicleDef& V = VEHICLE[vehicleOf(c)];
		if (V.lotTo) put(mean(V.lotFrom, V.lotTo) + 0.4, Action::card(i)); else if (V.stepCount) { for (int k = 0; k < V.stepCount; k++) put(walk(V.steps[k]) + 0.8, V.stepCount > 1 ? Action::card(i, V.steps[k]) : Action::card(i)); }
		else for (int to : targets(s, c)) put(D[to] + (c == 4 + VCoach ? (rich ? 0.9 : 99) : 1.6), Action::card(i, NONE, to));
	}
	return a;
}
}
