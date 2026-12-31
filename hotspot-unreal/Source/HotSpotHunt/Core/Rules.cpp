#include "Rules.h"
#include <cmath>

namespace hsh
{
namespace
{
using Events = std::vector<Event>;
double nextRand(GameState& s) { s.rng += 0x6d2b79f5u; uint32_t t = (s.rng ^ (s.rng >> 15)) * (1u | s.rng); t = (t + (t ^ (t >> 7)) * (61u | t)) ^ t; return static_cast<double>(t ^ (t >> 14)) / 4294967296.0; }
int rollOf(GameState& s, int n) { return static_cast<int>(nextRand(s) * n); }
Rand randOf(GameState& s) { GameState* g = &s; return [g] { return nextRand(*g); }; }
Event& add(Events& ev, Ev t, int p, int a = 0, int b = 0, int c = 0, int d = 0) { Event e; e.t = t; e.p = p; e.a = a; e.b = b; e.c = c; e.d = d; ev.push_back(e); return ev.back(); }
bool has(const std::vector<int>& v, int x) { return std::find(v.begin(), v.end(), x) != v.end(); }
Card anyVehicle(GameState& s) { return 4 + rollOf(s, VehicleCount); }
const Space& spaceOf(const Player& p) { return board().spaces[p.pos]; }

int coins(Player& p, int n, Source src, Events& ev) { const int d = std::max(-p.coins, n); if (!d) return 0; p.coins += d; p.ledger[src] += d; add(ev, Ev::Coins, p.id, d, src); return d; }
void gain(Player& p, Card c, Events& ev) { p.hand.push_back(c); add(ev, Ev::Gain, p.id, c); }
void changeHand(Player& p, int to, Events& ev) { for (Card& c : p.hand) if (!isVehicle(c)) c = to; add(ev, Ev::Hand, p.id, to == 3 ? 1 : 0).list = p.hand; }

/** Three countries that share a theme: not too nearest, not too far, apart from each other, and fair for everybody */
void newHots(GameState& s, Why why, Events& ev)
{
	if (why == Why::Final && !s.hot.empty()) { add(ev, Ev::HotSpots, s.turn, s.theme, static_cast<int>(why)).list = s.hot; return; }
	const auto out = [](int n, int lo, int hi) { return std::max(0, lo - n) * 1.5 + std::max(0, n - hi); };
	std::vector<int> themes, P, set; for (int i = 0; i < 3; i++) if (i != s.theme) themes.push_back(i); s.theme = themes[rollOf(s, static_cast<int>(themes.size()))];
	for (int k = 0; k < static_cast<int>(PLACES.size()); k++) if (PLACES[k].kind == SpaceKind::Country && !has(s.past, k) && std::none_of(s.players.begin(), s.players.end(), [k](const Player& p) { return p.pos == k; })) P.push_back(k);
	double best = 1e300; const int seats = static_cast<int>(s.players.size());
	for (size_t a = 0; a < P.size(); a++) for (size_t b = a + 1; b < P.size(); b++) for (size_t c = b + 1; c < P.size(); c++)
	{
		const int T[3] = { P[a], P[b], P[c] }; std::vector<int> first(seats, INF); double v = 0;
		for (int k : T) { int nearest = INF; for (int i = 0; i < seats; i++) { const int d = walkSteps(s.players[i].pos, k); nearest = std::min(nearest, d); first[i] = std::min(first[i], d); } v += out(nearest, 2, 7); }
		const int hi = *std::max_element(first.begin(), first.end()), lo = *std::min_element(first.begin(), first.end()); v = v + (hi - lo) * 0.5 + out(hi, 0, 7) * 0.5; v = v + out(walkSteps(T[0], T[1]), 4, 60); v = v + out(walkSteps(T[1], T[2]), 4, 60); v = v + out(walkSteps(T[0], T[2]), 4, 60); v = v + nextRand(s) * 6;
		if (v < best) { best = v; set = { T[0], T[1], T[2] }; }
	}
	s.hot = set; s.past = set; add(ev, Ev::HotSpots, s.turn, s.theme, static_cast<int>(why)).list = set;
}
int firstHuman(const GameState& s) { for (const Player& p : s.players) if (!p.cpu) return p.id; return 0; }
void fillBag(GameState& s) { if (static_cast<int>(s.bag.size()) < PICK_OF) { const std::vector<int> old = s.bag; for (int x : miniOrder(randOf(s), {})) if (!has(old, x)) s.bag.push_back(x); } }
int nextMini(GameState& s) { fillBag(s); const int m = s.bag.front(); s.bag.erase(s.bag.begin()); return m; }
int lastPlaced(const GameState& s) { const std::vector<int> R = standing(s.players); const int low = *std::max_element(R.begin(), R.end()); for (size_t i = s.order.size(); i-- > 0;) if (R[s.order[i]] == low) return s.order[i]; return 0; }
void newRound(GameState& s, Events& ev)
{
	s.round++; s.mini = NONE; s.offer.clear(); s.at = 0; s.turn = firstHuman(s); add(ev, Ev::Round, s.turn, s.round, s.last);
	if (s.round >= PICK_ROUND) { s.phase = Phase::Pick; s.turn = lastPlaced(s); fillBag(s); s.offer.assign(s.bag.begin(), s.bag.begin() + PICK_OF); return; }
	s.phase = Phase::Mini; s.mini = nextMini(s);
}
void startTurn(GameState& s, Events& ev) { s.turn = s.order[s.at]; Player& p = s.players[s.turn]; p.from = NONE; s.walking = false; s.goods.clear(); s.phase = Phase::Move; add(ev, Ev::Turn, p.id, s.round); }
void finish(GameState& s, bool early, Events& ev)
{
	s.phase = Phase::Over; const std::vector<int> R = standing(s.players); std::vector<int> ranking; for (const Player& p : s.players) ranking.push_back(p.id); std::stable_sort(ranking.begin(), ranking.end(), [&](int a, int b) { return R[a] < R[b]; });
	s.turn = ranking[0]; Event& e = add(ev, Ev::Win, ranking[0], s.last, early); e.list = ranking; e.ranks = R;
}
bool tied(const GameState& s) { size_t n = 0; for (const Player& p : s.players) n = std::max(n, p.photos.size()); return std::count_if(s.players.begin(), s.players.end(), [n](const Player& p) { return p.photos.size() == n; }) > 1; }
void endTurn(GameState& s, Events& ev)
{
	Player& p = s.players[s.turn]; p.from = NONE; s.walking = false; s.goods.clear(); std::vector<int> drawn; while (static_cast<int>(p.hand.size()) < HAND) { const int c = 1 + rollOf(s, 3); p.hand.push_back(c); drawn.push_back(c); } if (!drawn.empty()) add(ev, Ev::Draw, p.id).list = drawn;
	if (++s.at < static_cast<int>(s.order.size())) { startTurn(s, ev); return; }
	if (s.round == ROUNDS) { if (!tied(s)) { finish(s, false, ev); return; } s.last = true; newHots(s, Why::Final, ev); }
	else if (s.last && s.round >= ROUNDS + EXTRA) { finish(s, false, ev); return; }
	newRound(s, ev);
}
void step(GameState& s, int to, Events& ev) { Player& p = s.players[s.turn]; s.walk.left--; s.walk.fresh = false; add(ev, Ev::Step, p.id, p.pos, to, s.walk.left); p.from = p.pos; p.pos = to; }
void land(GameState& s, Events& ev);
void advance(GameState& s, Events& ev) { while (s.walk.left > 0) { const std::vector<int> E = exits(s); if (E.size() > 1) { s.phase = Phase::Fork; add(ev, Ev::Fork, s.turn, s.players[s.turn].pos, s.walk.left); return; } step(s, E[0], ev); } land(s, ev); }
void ride(Player& p, Ride mode, int to, Events& ev) { add(ev, Ev::Ride, p.id, static_cast<int>(mode), p.pos, to); p.pos = to; p.from = NONE; }
void surprise(GameState& s, int which, Events& ev)
{
	Player& p = s.players[s.turn]; const std::string id = SURPRISES[which].id; std::vector<int> others; for (const Player& q : s.players) if (q.id != p.id) others.push_back(q.id); const int seats = static_cast<int>(s.players.size());
	const int to = id == "swap" && !others.empty() ? others[rollOf(s, static_cast<int>(others.size()))] : NONE; add(ev, Ev::Surprise, p.id, which, to);
	if (id == "wallet") coins(p, 5, SSurprise, ev);
	else if (id == "show") coins(p, 8, SSurprise, ev);
	else if (id == "parade") { for (Player& q : s.players) coins(q, 3, SSurprise, ev); }
	else if (id == "treat") { int n = 0; for (int q : others) n -= coins(s.players[q], -giftOf(seats), SSurprise, ev); coins(p, n, SSurprise, ev); }
	else if (id == "round") { for (int q : others) { const int n = -coins(p, -giftOf(seats), SSurprise, ev); coins(s.players[q], n, SSurprise, ev); } }
	else if (id == "rain") coins(p, -3, SSurprise, ev);
	else if (id == "repair") coins(p, -5, SSurprise, ev);
	else if (id == "parcel") gain(p, anyVehicle(s), ev);
	else if (id == "ticket") { p.ticket = true; add(ev, Ev::Ticket, p.id); }
	else if (id == "swap") { if (to >= 0) { add(ev, Ev::Swap, p.id, to, p.pos, s.players[to].pos); std::swap(p.pos, s.players[to].pos); } }
	else if (id == "wind") { std::vector<int> A = airports(); A.erase(std::remove(A.begin(), A.end(), p.pos), A.end()); ride(p, Ride::Plane, A[rollOf(s, static_cast<int>(A.size()))], ev); }
	else if (id == "shortcut") { s.walking = true; s.walk = Walk(); s.walk.left = 3; s.walk.quiet = true; advance(s, ev); return; }
	else if (id == "shoes") changeHand(p, 3, ev);
	else if (id == "blister") changeHand(p, 1, ev);
	else if (id == "rumour")
	{
		const int old = s.hot[rollOf(s, static_cast<int>(s.hot.size()))]; std::vector<int> T; for (int k = 0; k < static_cast<int>(PLACES.size()); k++) if (PLACES[k].kind == SpaceKind::Country && !has(s.hot, k) && std::none_of(s.players.begin(), s.players.end(), [k](const Player& q) { return q.pos == k; })) T.push_back(k);
		std::replace(s.hot.begin(), s.hot.end(), old, T[rollOf(s, static_cast<int>(T.size()))]); add(ev, Ev::HotSpots, p.id, s.theme, static_cast<int>(Why::Moved)).list = s.hot;
	}
	endTurn(s, ev);
}
/** Only the space where a card has taken the traveler does something. Where a surprise or a jump leads, nothing more happens. */
void land(GameState& s, Events& ev)
{
	Player& p = s.players[s.turn]; const Space& b = spaceOf(p); const bool quiet = s.walking && s.walk.quiet; s.walking = false; p.from = NONE; add(ev, Ev::Land, p.id, p.pos, static_cast<int>(b.kind), quiet); if (quiet) { endTurn(s, ev); return; }
	switch (b.kind)
	{
	case SpaceKind::Start: gain(p, anyVehicle(s), ev); break;
	case SpaceKind::Country: if (has(s.hot, p.pos)) { if (canPay(p)) { s.phase = Phase::Photo; return; } add(ev, Ev::Poor, p.id, p.pos); } break;
	case SpaceKind::Airport: case SpaceKind::Seaport: if (p.coins >= JUMP_COST) { s.phase = Phase::Port; return; } break;
	case SpaceKind::Job: { const int j = rollOf(s, static_cast<int>(JOBS.size())); add(ev, Ev::Job, p.id, j, JOBS[j].pay); coins(p, JOBS[j].pay, SJob, ev); break; }
	case SpaceKind::Train: gain(p, 4 + VTrain, ev); break;
	case SpaceKind::Duel: s.phase = Phase::Duel; s.mini = nextMini(s); add(ev, Ev::DuelStart, p.id, s.mini); return;
	case SpaceKind::Shop: { std::vector<Vehicle> V{ VTrain, VBalloon, VTaxi, VHeli, VPlane, VCoach }; s.goods.clear(); while (static_cast<int>(s.goods.size()) < GOODS) { const int k = rollOf(s, static_cast<int>(V.size())); s.goods.push_back(V[k]); V.erase(V.begin() + k); } s.phase = Phase::Shop; return; }
	case SpaceKind::Surprise: surprise(s, rollOf(s, static_cast<int>(SURPRISES.size())), ev); return;
	}
	endTurn(s, ev);
}
/** true = that was the last photo of the game */
bool photo(GameState& s, Events& ev)
{
	Player& p = s.players[s.turn]; const int k = p.pos, id = k * 3 + s.theme; const bool free = p.ticket; if (free) p.ticket = false; else coins(p, -PHOTO_COST, SPhoto, ev); p.photos.push_back(id); add(ev, Ev::Photo, p.id, k, id, free, 0); s.hot.erase(std::remove(s.hot.begin(), s.hot.end(), k), s.hot.end());
	if (s.last) { p.photos.push_back(id); add(ev, Ev::Photo, p.id, k, id, 1, 1); finish(s, true, ev); return true; }
	if (!s.hot.empty()) add(ev, Ev::HotSpots, p.id, s.theme, static_cast<int>(Why::Taken)).list = s.hot; else newHots(s, Why::New, ev); return false;
}
std::vector<int> scoresOf(GameState& s, const std::vector<int>& raw) { std::vector<int> out; const MiniDef& g = MINIS[s.mini]; for (size_t i = 0; i < raw.size(); i++) out.push_back(raw[i] >= 0 ? raw[i] : cpuScore(g, s.players[i].cpu ? s.players[i].chara : -1, randOf(s))); return out; }
std::vector<bool> autosOf(const std::vector<int>& raw) { std::vector<bool> out; for (int x : raw) out.push_back(x < 0); return out; }
/** Coins for the places, and the order of play. A tie gives the same coins; who goes first is then drawn by lot. */
void playMini(GameState& s, const std::vector<int>& raw, Events& ev)
{
	const bool high = MINIS[s.mini].high(); const std::vector<int> sc = scoresOf(s, raw); std::vector<int> ranks, pay; std::vector<double> lot;
	for (int x : sc) { int r = 1; for (int y : sc) if (high ? y > x : y < x) r++; ranks.push_back(r); pay.push_back(MINI_PAY[r - 1]); } for (size_t i = 0; i < sc.size(); i++) lot.push_back(nextRand(s));
	s.order.clear(); for (const Player& p : s.players) s.order.push_back(p.id); std::stable_sort(s.order.begin(), s.order.end(), [&](int a, int b) { return ranks[a] != ranks[b] ? ranks[a] < ranks[b] : lot[a] < lot[b]; });
	Event& e = add(ev, Ev::MiniGame, s.order[0], s.mini, s.round); e.scores = sc; e.autos = autosOf(raw); e.ranks = ranks; e.pay = pay; e.order = s.order;
	for (Player& p : s.players) { p.coins += pay[p.id]; p.ledger[SMini] += pay[p.id]; if (ranks[p.id] == 1) p.wins++; } s.mini = NONE; s.at = 0; startTurn(s, ev);
}
/** One against the rest. A tie does not beat anybody. */
void playDuel(GameState& s, const std::vector<int>& raw, Events& ev)
{
	const bool high = MINIS[s.mini].high(); const std::vector<int> sc = scoresOf(s, raw); const int me = s.turn, seats = static_cast<int>(sc.size()), need = duelNeed(seats); int beaten = 0; for (int i = 0; i < seats; i++) if (i != me && (high ? sc[me] > sc[i] : sc[me] < sc[i])) beaten++;
	const bool won = beaten >= need; std::vector<int> pay; for (int i = 0; i < seats; i++) pay.push_back(i == me ? (won ? DUEL_ONE : 0) : won ? 0 : duelRest(seats));
	Event& e = add(ev, Ev::Duel, me, s.mini, beaten, need, won); e.scores = sc; e.autos = autosOf(raw); e.pay = pay; for (Player& p : s.players) { p.coins += pay[p.id]; p.ledger[SDuel] += pay[p.id]; } s.mini = NONE; endTurn(s, ev);
}
}

Result createGame(const std::vector<Setup>& setup, uint32_t seed, const std::vector<int>& recent)
{
	Result R; GameState& s = R.state; s.rng = seed; for (size_t i = 0; i < setup.size(); i++) s.order.push_back(static_cast<int>(i));
	for (size_t i = 0; i < setup.size(); i++) { Player p; static_cast<Setup&>(p) = setup[i]; p.id = static_cast<int>(i); p.coins = START_COINS; p.ledger[SStart] = START_COINS; p.hand = shuffled(std::vector<int>{ 1, 1, 2, 2, 3 }, randOf(s)); s.players.push_back(p); }
	s.bag = miniOrder(randOf(s), recent); newHots(s, Why::Start, R.events); newRound(s, R.events); return R;
}
std::vector<int> standing(const std::vector<Player>& P) { std::vector<int> R; for (const Player& p : P) { int r = 1; for (const Player& q : P) if (q.photos.size() > p.photos.size() || (q.photos.size() == p.photos.size() && q.coins > p.coins)) r++; R.push_back(r); } return R; }
std::vector<int> exits(const GameState& s) { const Player& p = s.players[s.turn]; std::vector<int> out; for (int k : board().next[p.pos]) if (k != p.from) out.push_back(k); return out; }
bool canPay(const Player& p) { return p.ticket || p.coins >= PHOTO_COST; }
bool canPhoto(const GameState& s) { const Player& p = s.players[s.turn]; return (s.phase == Phase::Photo || s.phase == Phase::Move) && has(s.hot, p.pos) && canPay(p); }
std::vector<int> targets(const GameState& s, Card c) { std::vector<int> T; if (c == 4 + VPlane) T = airports(); else if (c == 4 + VCoach) T = s.hot; T.erase(std::remove(T.begin(), T.end(), s.players[s.turn].pos), T.end()); return T; }
std::vector<int> reachable(const GameState& s, int n)
{
	const Player& p = s.players[s.turn]; std::vector<int> out; std::function<void(int, int, int)> go = [&](int at, int from, int left) { if (!left) { if (!has(out, at)) out.push_back(at); return; } for (int to : board().next[at]) if (to != from) go(to, at, left - 1); }; go(p.pos, p.from, n); return out;
}
bool isLegal(const GameState& s, int by, const Action& a)
{
	if (by < 0 || by >= static_cast<int>(s.players.size()) || s.phase == Phase::Over || (by != s.turn && !(s.phase == Phase::Duel && !s.players[by].cpu))) return false; const Player& p = s.players[s.turn];
	switch (a.type)
	{
	case Act::Pick: return s.phase == Phase::Pick && a.i >= 0 && a.i < static_cast<int>(s.offer.size());
	case Act::Mini: if ((s.phase != Phase::Mini && s.phase != Phase::Duel) || a.scores.size() != s.players.size()) return false; for (size_t i = 0; i < a.scores.size(); i++) if (a.scores[i] != NONE && (a.scores[i] < 0 || s.players[i].cpu)) return false; return true;
	case Act::Card:
	{
		if (s.phase != Phase::Move || a.i < 0 || a.i >= static_cast<int>(p.hand.size())) return false; const Card c = p.hand[a.i]; if (!isVehicle(c)) return a.n == NONE && a.to == NONE;
		if (c == 4 + VPlane || c == 4 + VCoach) return has(targets(s, c), a.to); const VehicleDef& V = VEHICLE[vehicleOf(c)]; if (a.to != NONE) return false; if (V.stepCount > 1) return std::find(V.steps, V.steps + V.stepCount, a.n) != V.steps + V.stepCount; return a.n == NONE;
	}
	case Act::Go: return s.phase == Phase::Fork && has(exits(s), a.to);
	case Act::Photo: return s.phase == Phase::Photo || (s.phase == Phase::Move && a.i == 1 && canPhoto(s));
	case Act::Jump: return s.phase == Phase::Port && (a.to == NONE || (p.coins >= JUMP_COST && has(linksAt(p.pos), a.to)));
	case Act::Buy: return s.phase == Phase::Shop && (a.i == NONE || (a.i >= 0 && a.i < static_cast<int>(s.goods.size()) && VEHICLE[s.goods[a.i]].price <= p.coins));
	}
	return false;
}
Result reduce(const GameState& old, int by, const Action& a)
{
	Result R; R.state = old; if (!isLegal(old, by, a)) return R; GameState& s = R.state; Events& ev = R.events; Player& p = s.players[s.turn]; s.seq++;
	switch (a.type)
	{
	case Act::Pick: { const int id = s.offer[a.i]; s.bag.erase(std::remove(s.bag.begin(), s.bag.end(), id), s.bag.end()); s.mini = id; s.offer.clear(); add(ev, Ev::Pick, p.id, id); s.phase = Phase::Mini; s.turn = firstHuman(s); break; }
	case Act::Mini: if (s.phase == Phase::Duel) playDuel(s, a.scores, ev); else playMini(s, a.scores, ev); break;
	case Act::Card:
	{
		const Card c = p.hand[a.i]; p.hand.erase(p.hand.begin() + a.i); if (c == 4 + VPlane || c == 4 + VCoach) { add(ev, Ev::Card, p.id, a.i, c, 0, a.to); ride(p, c == 4 + VPlane ? Ride::Plane : Ride::Bus, a.to, ev); land(s, ev); break; }
		int n = c; if (isVehicle(c)) { const VehicleDef& V = VEHICLE[vehicleOf(c)]; n = V.lotTo ? V.lotFrom + rollOf(s, V.lotTo - V.lotFrom + 1) : a.n != NONE ? a.n : V.steps[0]; }
		add(ev, Ev::Card, p.id, a.i, c, n, NONE); p.from = NONE; s.walking = true; s.walk = Walk(); s.walk.left = n; s.walk.fresh = true; s.walk.by = isVehicle(c) ? c : 0; advance(s, ev); break;
	}
	case Act::Go: s.phase = Phase::Move; step(s, a.to, ev); advance(s, ev); break;
	case Act::Photo: { const bool early = s.phase == Phase::Move; if (a.i == 1 && photo(s, ev)) break; if (!early) endTurn(s, ev); break; }
	case Act::Jump: if (a.to != NONE) { const Ride m = spaceOf(p).kind == SpaceKind::Airport ? Ride::Plane : Ride::Ferry; coins(p, -JUMP_COST, SPort, ev); ride(p, m, a.to, ev); } endTurn(s, ev); break;
	case Act::Buy: if (a.i != NONE) { const Vehicle v = s.goods[a.i]; coins(p, -VEHICLE[v].price, SShop, ev); gain(p, 4 + v, ev); } endTurn(s, ev); break;
	}
	return R;
}
}
