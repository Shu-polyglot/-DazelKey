// Compares the C++ rules with games recorded from the live game's own code, and plays every mini-game. Run Tests/run.sh
#include "Play.h"
#include "Tactile.h"
#include "Trip.h"
#include <cmath>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <random>
#include <set>
#include <sstream>
using namespace hsh;
static int bad = 0; static void ok(bool v, const std::string& what) { std::printf("%s %s\n", v ? "ok  " : "FAIL", what.c_str()); if (!v) bad++; }
template <class T> static std::string L(const T& a) { std::string s; for (const auto x : a) s += (s.empty() ? "" : ".") + std::to_string(static_cast<int>(x)); return s.empty() ? "-" : s; }
static std::string stateText(const GameState& s)
{
	std::ostringstream o; const char b = '|'; o << s.rng << b << s.seq << b << s.round << b << L(s.order) << b << s.at << b << s.turn << b << static_cast<int>(s.phase) << b << s.mini << b << L(s.offer) << b << L(s.bag) << b; if (s.walking) o << s.walk.left << '.' << s.walk.fresh << '.' << s.walk.quiet << '.' << s.walk.by; else o << '-'; o << b << L(s.hot) << b << s.theme << b << L(s.past) << b << s.last << b << L(s.goods);
	for (const Player& p : s.players) o << b << p.pos << ',' << p.coins << ',' << L(p.hand) << ',' << L(p.photos) << ',' << p.from << ',' << p.ticket << ',' << p.wins << ',' << L(p.ledger); return o.str();
}
static std::string eventText(const std::vector<Event>& E) { std::ostringstream o; for (size_t i = 0; i < E.size(); i++) { const Event& e = E[i]; o << (i ? ";" : "") << static_cast<int>(e.t) << ',' << e.p << ',' << e.a << ',' << e.b << ',' << e.c << ',' << e.d << ',' << L(e.list) << ',' << L(e.scores) << ',' << L(e.ranks) << ',' << L(e.pay) << ',' << L(e.order) << ',' << L(e.autos); } return o.str(); }
static std::vector<int> ints(const std::string& s) { std::vector<int> v; std::istringstream in(s); std::string x; if (s != "-") while (std::getline(in, x, '.')) v.push_back(std::atoi(x.c_str())); return v; }

static void reference(const char* file)
{
	std::ifstream in(file); std::string line; Result R; int games = 0, states = 0, events = 0, legal = 0, wise = 0, wrong = 0, spaces = 0; const auto miss = [&](const std::string& a, const std::string& b) { if (wrong++ < 3) std::cout << "  want " << a << "\n  got  " << b << "\n"; };
	while (std::getline(in, line))
	{
		std::istringstream w(line); char k = 0; w >> k; const std::string rest = line.size() > 2 ? line.substr(2) : "";
		if (k == 'G') { int people = 0, cpus = 0; uint32_t seed = 0; std::string rec; w >> people >> cpus >> seed >> rec; std::vector<Setup> S; for (int i = 0; i < people + cpus; i++) { Setup p; p.chara = i; p.cpu = i >= people; S.push_back(p); } R = createGame(S, seed, ints(rec)); games++; }
		else if (k == 'S') { states++; const std::string t = stateText(R.state); if (t != rest) miss(rest, t); }
		else if (k == 'E') { events++; const std::string t = eventText(R.events); if (t != rest) miss(rest, t); }
		else if (k == 'I') { wise++; const std::string t = writeAction(chooseAction(R.state)); if (t != rest) miss(rest, t); }
		else if (k == 'A') { int by = 0, good = 0; std::string t; w >> by >> good; std::getline(w, t); Action a; if (!readAction(t, a)) miss(t, "unreadable"); legal++; if (isLegal(R.state, by, a) != (good != 0)) miss(line, "legal differs"); if (good) R = reduce(R.state, by, a); }
		else if (k == 'B') { int id = 0, kind = 0; double lon = 0, lat = 0; std::string n; w >> id >> kind >> lon >> lat >> n; const Space& s = board().spaces[id]; spaces++; if (static_cast<int>(s.kind) != kind || std::abs(s.lon - lon) > 1e-9 || std::abs(s.lat - lat) > 1e-9 || L(board().next[id]) != n) miss(line, "space differs"); }
	}
	ok(wrong == 0 && games == 210 && spaces == static_cast<int>(board().spaces.size()), "same as the live game: " + std::to_string(games) + " games, " + std::to_string(states) + " states, " + std::to_string(events) + " event lists, " + std::to_string(wise) + " computer moves, " + std::to_string(legal) + " legal checks, " + std::to_string(spaces) + " spaces; differences " + std::to_string(wrong));
}
static Rand source(uint32_t seed) { auto g = std::make_shared<std::mt19937>(seed); return [g] { return (*g)() / 4294967296.0; }; }
static void minis()
{
	int finished = 0, runs = 0; std::string stuck; std::set<int> engines;
	for (int m = 0; m < static_cast<int>(MINIS.size()); m++) for (int run = 0; run < 24; run++)
	{
		auto p = Play::make(m, source(1000 * m + run), run % 2 == 1); const Rand r = source(77 + run); engines.insert(static_cast<int>(MINIS[m].engine)); double t = 0; bool pen = false;
		for (; !p->done() && t < 60000; t += 16) { p->tick(16); const View& V = p->view(); if (run % 4 == 3) continue; /* nobody touches anything */ if (r() < 0.08) { const int n = static_cast<int>(V.cells.size() + V.buttons.size()); if (n) { const int i = roll(r, n), c = static_cast<int>(V.cells.size()); p->press(i < c ? i : Play::BUTTON + i - c); if (r() < 0.5) p->release(); } if (V.slider) p->slide(V.min + roll(r, V.max - V.min + 1)); } if (V.arena || V.canvas) { p->touch(pen ? (r() < 0.05 ? Play::Touch::Up : Play::Touch::Move) : Play::Touch::Down, r() * 100, r() * 100); pen = r() < 0.9; } }
		runs++; if (p->done() && p->score() >= 0 && t <= MINIS[m].sec * 1000 + 32) finished++; else stuck += std::string(" ") + MINIS[m].id;
	}
	ok(finished == runs && MINIS.size() == 50 && engines.size() == 25, "50 mini-games on 25 engines end in time: " + std::to_string(finished) + " of " + std::to_string(runs) + stuck);
	const auto at = [](const char* id, double ms) { auto p = Play::make(miniById(id), source(5), false); for (double t = 0; t < ms; t += 1) p->tick(1); return p; }; auto finishIt = [](std::unique_ptr<Play>& p) { while (!p->done()) p->tick(10); return p->score(); };
	{ auto p = at("stop_at_10", 10000); p->press(Play::BUTTON); ok(finishIt(p) == 0, "STOP AT 10 stopped at 10.00 is 0 off"); } { auto p = at("countdown_zero", 7250); p->press(Play::BUTTON); ok(finishIt(p) == 250, "COUNTDOWN ZERO 0.25 s late is 250 off"); }
	{ auto p = at("hold_it", 500); p->press(Play::BUTTON); for (int i = 0; i < 4100; i++) p->tick(1); p->release(); ok(finishIt(p) == 100, "HOLD IT held for 4.10 s is 100 off"); } { auto p = at("beat_stop", 5500); p->press(Play::BUTTON); ok(finishIt(p) == 0, "BEAT STOP on beat 8 is 0 off"); }
	{ auto p = at("dice_duel", 100); p->press(Play::BUTTON); for (int i = 0; i < 700; i++) p->tick(1); const int v = std::atoi(p->view().info.c_str()); p->press(Play::BUTTON + 1); ok(p->done() && p->score() == v && v >= 2 && v <= 12, "DICE DUEL keeps the thrown sum"); }
	{ auto p = at("number_flash", 100); for (int i = 0; i < 2000 && !p->done(); i++) { const std::string want = p->view().digits.en; if (want.size() && want[0] != '_' && p->view().askColor.empty()) { while (p->view().digits.en[0] != '_' && !p->done()) p->tick(10); for (char c : want) p->press(c == '0' ? 9 : c - '1'); } p->tick(10); } ok(p->score() >= 6, "NUMBER FLASH can be won by remembering: " + std::to_string(p->score())); }
	int same = 100, half = 100; for (const Shape& s : SHAPES) same = std::min(same, likeness(s.lines, s.lines)); half = likeness({ { { 0, 0 }, { 100, 0 } } }, SHAPES[0].lines); ok(same == 100 && half < 60, "drawing: the model itself is 100, a straight line is " + std::to_string(half));
}
static void cards()
{
	const auto grab = [](double gy) { Tactile c; c.down(0, gy, 0, 0, 0, 100, 140); double t = 0; for (int i = 1; i <= 30; i++) { t += 0.016; c.move(i * 2, gy, t); c.tick(0.016, t); } for (int i = 0; i < 40; i++) { t += 0.016; c.tick(0.016, t); } return c; };
	Tactile top = grab(-60), low = grab(60); ok(top.Turn.x * low.Turn.x < 0 && std::abs(top.Turn.x) > 4, "a card turns the other way when it is taken at the other end: " + std::to_string(top.Turn.x) + " / " + std::to_string(low.Turn.x));
	const Tactile::End e = top.up(5); double least = 0; for (int i = 0; i < 200; i++) { top.tick(0.016, 6 + i * 0.016); least = std::min(least, top.X.x); } ok(e == Tactile::End::Home && top.resting() && top.X.x == 0 && least < -0.5, "a slow release swings home past the middle and rests: " + std::to_string(least));
	const auto swipe = [](double dx, double dy, int n, bool calm) { Tactile c; c.calm = calm; c.down(0, 0, 0, 0, 0, 100, 140); for (int i = 1; i <= n; i++) c.move(dx * i, dy * i, i * 0.016); return c.up(n * 0.016); };
	ok(swipe(2, -30, 5, false) == Tactile::End::Flick && swipe(2, -30, 5, true) == Tactile::End::Flick, "a quick flick up plays, also with reduced motion"); ok(swipe(0, 30, 5, false) == Tactile::End::Home && swipe(30, 0, 5, false) == Tactile::End::Home, "a flick down or to the side does not play"); ok(swipe(0, -9, 3, false) == Tactile::End::Home, "a short twitch does not play"); ok(swipe(0, -1, 4, false) == Tactile::End::Tap, "a still finger is a tap");
	Tactile f; f.down(0, 0, 0, 0, 0, 100, 140); for (int i = 1; i < 6; i++) f.move(0, -30 * i, i * 0.016); f.up(0.08); f.fly(); int n = 0; while (!f.tick(0.016, 1) && n < 100) n++; ok(n < 20 && f.X.x == 0, "a thrown card is gone after a quarter of a second");
}
static void trips()
{
	const auto mix = [](int people, int cpus) { std::vector<Setup> S; for (int i = 0; i < people + cpus; i++) { Setup p; p.chara = i % 4; p.cpu = i >= people; p.name = i ? "" : "しゅう A"; S.push_back(p); } return S; }; std::string yes; for (int p = 0; p < 6; p++) for (int c = 0; c < 5; c++) if (Trip::allowed(mix(p, c))) yes += std::to_string(p) + "+" + std::to_string(c) + " "; ok(yes == "1+1 2+0 2+1 2+2 3+0 3+1 4+0 ", "allowed players: " + yes);
	Trip T; T.start(mix(1, 1), 42); int n = 0; bool same = true; while (T.state().phase != Phase::Over && n++ < 3000) { if (T.cpuTurn()) T.cpuStep(); else { const GameState& s = T.state(); T.send(0, s.phase == Phase::Duel ? Action::mini({ NONE, NONE }) : chooseAction(s)); } if (n % 25 == 0) { Trip U; same = same && U.load(T.save()) && stateText(U.state()) == stateText(T.state()) && U.setup()[0].name == "しゅう A"; } }
	ok(T.state().phase == Phase::Over && same, "a trip of one person and one computer traveler ends; saved and loaded on the way it is the same"); Trip U; ok(!U.load("") && !U.load("hotspothunt 1\nseed 1\nseat 0 0 A\n") && !U.load(T.save() + "do 0 card 9 -1 -1\n"), "a broken save is refused");
}
int main(int argc, char** argv) { reference(argc > 1 ? argv[1] : "reference.txt"); minis(); cards(); trips(); std::printf(bad ? "%d FAILED\n" : "all passed\n", bad); return bad ? 1 : 0; }
