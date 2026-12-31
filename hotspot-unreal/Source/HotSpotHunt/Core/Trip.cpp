#include "Trip.h"
#include <cstdlib>
#include <sstream>

namespace hsh
{
namespace { const char* const NAMES[] = { "pick", "mini", "card", "go", "photo", "jump", "buy" }; }
std::string writeAction(const Action& a) { std::ostringstream o; o << NAMES[static_cast<int>(a.type)]; if (a.type == Act::Mini) { for (int x : a.scores) o << ' ' << x; } else o << ' ' << a.i << ' ' << a.n << ' ' << a.to; return o.str(); }
bool readAction(const std::string& line, Action& out) { std::istringstream in(line); std::string k; in >> k; for (int i = 0; i < 7; i++) if (k == NAMES[i]) { out = Action(); out.type = static_cast<Act>(i); if (out.type == Act::Mini) { int x; while (in >> x) out.scores.push_back(x); return !out.scores.empty(); } return static_cast<bool>(in >> out.i >> out.n >> out.to); } return false; }
bool Trip::allowed(const std::vector<Setup>& setup) { const int cpus = static_cast<int>(std::count_if(setup.begin(), setup.end(), [](const Setup& p) { return p.cpu; })), people = static_cast<int>(setup.size()) - cpus; if (people < 1 || setup.size() > static_cast<size_t>(MAX_SEATS) || cpus < cpuMin(people) || cpus > cpuMax(people)) return false; return std::all_of(setup.begin(), setup.end(), [](const Setup& p) { return p.chara >= 0 && p.chara < 4; }); }
std::vector<Event> Trip::start(const std::vector<Setup>& setup, uint32_t seed, const std::vector<int>& recent) { Log.clear(); if (!allowed(setup)) return {}; Who = setup; Seed = seed; Recent = recent; Result R = createGame(setup, seed, recent); Now = R.state; return R.events; }
std::vector<Event> Trip::play(int by, const Action& a) { if (!isLegal(Now, by, a)) return {}; Result R = reduce(Now, by, a); Now = R.state; Log.push_back({ by, a }); return R.events; }
std::vector<Event> Trip::send(int by, const Action& a) { if (by < 0 || by >= static_cast<int>(Who.size()) || Who[by].cpu) return {}; return play(by, a); }
bool Trip::cpuTurn() const { return !Now.players.empty() && Now.phase != Phase::Over && Now.phase != Phase::Duel && Now.players[Now.turn].cpu; }
std::vector<Event> Trip::cpuStep() { return cpuTurn() ? play(Now.turn, chooseAction(Now)) : std::vector<Event>(); }
std::string Trip::save() const
{
	std::ostringstream o; o << "hotspothunt 1\nseed " << Seed << "\nrecent"; for (int x : Recent) o << ' ' << x; o << '\n';
	for (const Setup& p : Who) { std::string n = p.name; std::replace(n.begin(), n.end(), '\n', ' '); o << "seat " << (p.cpu ? 1 : 0) << ' ' << p.chara << ' ' << n << '\n'; } for (const Entry& e : Log) o << "do " << e.by << ' ' << writeAction(e.a) << '\n'; return o.str();
}
bool Trip::load(const std::string& text)
{
	std::istringstream in(text); std::string line; if (!std::getline(in, line) || line != "hotspothunt 1") return false; Trip T; std::vector<Setup> setup; uint32_t seed = 0; std::vector<int> recent; bool running = false;
	while (std::getline(in, line))
	{
		std::istringstream w(line); std::string k; w >> k;
		if (k == "seed") w >> seed; else if (k == "recent") { int x; while (w >> x) if (x >= 0 && x < static_cast<int>(MINIS.size())) recent.push_back(x); }
		else if (k == "seat") { Setup p; int cpu = 0; if (!(w >> cpu >> p.chara)) return false; p.cpu = cpu != 0; w.get(); std::getline(w, p.name); setup.push_back(p); }
		else if (k == "do") { if (!running) { if (T.start(setup, seed, recent).empty()) return false; running = true; } int by = 0; std::string rest; Action a; if (!(w >> by) || !std::getline(w, rest) || !readAction(rest, a) || T.play(by, a).empty()) return false; }
	}
	if (!running && T.start(setup, seed, recent).empty()) return false; *this = T; return true;
}
}
