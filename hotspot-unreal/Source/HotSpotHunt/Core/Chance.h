#pragma once
#include "Data.h"
#include <algorithm>

/* Games of choice and luck: people and computer travelers use exactly the same chances. */
namespace hsh
{
inline int roll(const Rand& r, int n) { return static_cast<int>(r() * n); }
template <class T> std::vector<T> shuffled(std::vector<T> a, const Rand& r) { for (int i = static_cast<int>(a.size()) - 1; i > 0; i--) std::swap(a[i], a[roll(r, i + 1)]); return a; }
struct Outcome { int pts; Text text; };
struct Option { Text label, note; std::function<Outcome(const Rand&)> play; };
struct Ask { Text ask; std::vector<Option> options; /** the best odds, or -1 */ int best = -1; };
int pickRounds(const std::string& game); Ask pickAsk(const std::string& game, const Rand& r, int last);
constexpr int BOMB_TILES = 9, BOMBS = 3, BOMB_GOLD = 3, HUNT_MAX = 20, HUNT_TRIES = 5, HUNT_ROUNDS = 2, BOX_ROUNDS = 3, BOX_OPEN = 3, RACES = 3, RACE_FIRST = 5, RACE_SECOND = 2;
inline int huntPoints(int n) { return 12 - 2 * n; }
int boxOf(const Rand& r); std::vector<double> racers(const Rand& r); std::vector<double> raceFinish(const std::vector<double>& v, const Rand& r);
/** chara -1 = a person who skipped */ int cpuScore(const MiniDef& g, int chara, const Rand& r);
/** All 50 in random order, never the same kind twice in a row while there is a choice, lately played ones at the end */ std::vector<int> miniOrder(const Rand& r, const std::vector<int>& recent);
std::string percent(double p);
}
