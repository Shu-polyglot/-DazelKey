#include "Chance.h"
#include <cmath>

namespace hsh
{
namespace
{
std::string S(int n) { return std::to_string(n); }
Text points(int n) { const std::string s = (n > 0 ? "+" : "") + S(n); return { s + " pt", s + "点" }; }
Option bet(Text label, double p, int n)
{
	Option o; o.label = std::move(label); o.note = { percent(p) + ": +" + S(n) + (p < 1 ? ", else 0" : ""), percent(p) + "で+" + S(n) + "点" + (p < 1 ? "、外れ0点" : "") };
	o.play = [p, n](const Rand& r) { const int got = r() < p ? n : 0; return Outcome{ got, points(got) }; }; return o;
}
std::vector<int> locals(const Rand& r, const std::vector<double>& w) { std::vector<int> out; for (int i = 0; i < 3; i++) { double x = r(); size_t k = 0; while (k < w.size() - 1 && x >= w[k]) x -= w[k++]; out.push_back(static_cast<int>(k)); } return out; }
int same(const std::vector<int>& v, int i) { return static_cast<int>(std::count(v.begin(), v.end(), i)); }
const Pair TASTES[5][3] = { { { "Beach", "海" }, { "Mountains", "山" }, { "City", "街" } }, { { "Tea", "お茶" }, { "Coffee", "コーヒー" }, { "Juice", "ジュース" } }, { { "Cat", "ネコ" }, { "Dog", "イヌ" }, { "Rabbit", "ウサギ" } }, { { "Spring", "春" }, { "Summer", "夏" }, { "Winter", "冬" } }, { { "Pizza", "ピザ" }, { "Sushi", "すし" }, { "Curry", "カレー" } } };
const Pair COLORS[4] = { { "Red", "赤" }, { "Blue", "青" }, { "Green", "緑" }, { "Yellow", "黄" } };
const std::vector<double> QUARTERS{ 0.25, 0.25, 0.25, 0.25 };
int playPicks(const std::string& id, const Rand& r) { int sum = 0, last = -1; for (int i = 0; i < pickRounds(id); i++) { const Ask a = pickAsk(id, r, last); const int k = a.best >= 0 && r() < 0.4 ? a.best : roll(r, static_cast<int>(a.options.size())); sum += a.options[k].play(r).pts; last = k; } return sum; }
int twoDice(const Rand& r) { const int a = roll(r, 6), b = roll(r, 6); return 2 + a + b; }
int cpuBomb(const Rand& r) { int tiles = BOMB_TILES, sum = 0; const int stop = 2 + roll(r, 3); for (int i = 0; i < stop; i++) { if (r() < static_cast<double>(BOMBS) / tiles) return sum / 2; sum += BOMB_GOLD; tiles--; } return sum; }
int cpuHunt(const Rand& r) { int sum = 0; for (int k = 0; k < HUNT_ROUNDS; k++) { const int x = 1 + roll(r, HUNT_MAX); int lo = 1, hi = HUNT_MAX; for (int n = 1; n <= HUNT_TRIES; n++) { const int g = lo + static_cast<int>((hi - lo + 1) * (0.25 + r() * 0.5)); if (g == x) { sum += huntPoints(n); break; } if (g < x) lo = g + 1; else hi = g - 1; } } return sum; }
int cpuBoxes(const Rand& r) { int sum = 0; for (int i = 0; i < BOX_ROUNDS; i++) { int v = boxOf(r); for (int k = 1; k < BOX_OPEN; k++) { if (v < 5 || (v == 5 && r() < 0.3)) v = boxOf(r); else break; } sum += v; } return sum; }
int cpuRace(const Rand& r)
{
	int sum = 0; for (int i = 0; i < RACES; i++) { const std::vector<double> v = racers(r), f = raceFinish(v, r); std::vector<double> seen; for (double x : v) seen.push_back(x + (r() - 0.5) * 0.4); const size_t k = std::max_element(seen.begin(), seen.end()) - seen.begin(); const auto place = std::count_if(f.begin(), f.end(), [&](double x) { return x > f[k]; }); sum += place == 0 ? RACE_FIRST : place == 1 ? RACE_SECOND : 0; } return sum;
}
}
std::string percent(double p) { const int t = static_cast<int>(std::floor(p * 1000 + 0.5)); return S(t / 10) + (t % 10 ? "." + S(t % 10) : "") + "%"; }
int pickRounds(const std::string& g) { return g == "bluff_master" ? 5 : g == "trust_or_steal" ? 4 : 3; }
Ask pickAsk(const std::string& g, const Rand& r, int last)
{
	Ask a;
	if (g == "roulette") { a.ask = { "Where do you place your chip?", "どこに賭ける？" }; a.options = { bet({ "Red", "赤" }, 0.5, 4), bet({ "Dozen", "12個の数字" }, 1.0 / 3, 6), bet({ "Corner", "4個の数字" }, 0.1, 20) }; }
	else if (g == "safe_risk") { a.ask = { "Safe or risky?", "安全？それとも勝負？" }; a.options = { bet({ "Safe", "安全" }, 1, 3), bet({ "Risk", "勝負" }, 0.5, 7), bet({ "Big risk", "大勝負" }, 0.2, 17) }; }
	else if (g == "bluff_master")
	{
		const double L[4] = { 0.2, 0.35, 0.65, 0.8 }, lie = L[roll(r, 4)]; const int n = 2 + roll(r, 9);
		a.ask = { "\"My card is a " + S(n) + ".\" This traveler lies " + percent(lie) + " of the time.", "「私のカードは" + S(n) + "です」— この人がうそをつく確率は" + percent(lie) }; a.best = lie < 0.5 ? 0 : 1;
		for (int k = 0; k < 2; k++) { Option o; o.label = k == 0 ? Text("Believe", "信じる") : Text("It's a lie", "うそだ"); o.play = [lie, k](const Rand& q) { const bool lied = q() < lie, ok = lied == (k == 1); return Outcome{ ok ? 2 : 0, { std::string("It was ") + (lied ? "a lie" : "true") + ". " + (ok ? "+2" : "0"), std::string(lied ? "うそ" : "本当") + "でした。" + (ok ? "+2" : "0") + "点" } }; }; a.options.push_back(o); }
	}
	else if (g == "same_wavelength")
	{
		const int t = roll(r, 5); std::vector<int> T = shuffled(std::vector<int>{ 0, 1, 2 }, r); const std::vector<double> w{ 0.5, 0.3, 0.2 }; a.ask = { "Pick what the 3 others pick. +3 for each match.", "ほかの3人と同じものをえらぼう。1人一致ごとに+3点。" }; a.best = 0;
		for (int i = 0; i < 3; i++) { Option o; o.label = TASTES[t][T[i]]; o.note = { "each picks it with " + percent(w[i]), "1人がえらぶ確率 " + percent(w[i]) }; o.play = [w, i](const Rand& q) { const int n = same(locals(q, w), i); return Outcome{ n * 3, { S(n) + " matched. +" + S(n * 3), S(n) + "人一致。+" + S(n * 3) + "点" } }; }; a.options.push_back(o); }
	}
	else if (g == "dont_match")
	{
		a.ask = { "Pick what nobody else picks. The 3 others pick at random (25% each).", "だれともかぶらない色をえらぼう。ほかの3人はランダム（各25%）。" };
		for (int i = 0; i < 4; i++) { Option o; o.label = COLORS[i]; o.play = [i](const Rand& q) { const int n = same(locals(q, QUARTERS), i); return Outcome{ n ? 0 : 5, n ? Text(S(n) + " had the same. 0", S(n) + "人とかぶった。0点") : Text("Only you! +5", "ひとりだけ！+5点") }; }; a.options.push_back(o); }
	}
	else if (g == "silent_auction")
	{
		static const int B[4] = { 1, 2, 4, 6 }; const int v = 7 + roll(r, 4); a.best = 3;
		a.ask = { "A prize worth " + S(v) + ". The highest bid gets " + S(v) + " minus the bid. A tie gets nothing. The 3 others bid 1, 2, 4 or 6 (25% each).", S(v) + "点の賞品。最高額の人が「" + S(v) + "−入札額」を獲得、同額なら0点。ほかの3人は1・2・4・6のどれか（各25%）。" };
		for (int i = 0; i < 4; i++) { Option o; o.label = { "Bid " + S(B[i]), S(B[i]) + "で入札" }; o.play = [v, i](const Rand& q) { const std::vector<int> L = locals(q, QUARTERS); const int top = *std::max_element(L.begin(), L.end()), n = top < i ? v - B[i] : 0; return Outcome{ n, top < i ? Text("You won it. +" + S(n), "落札！+" + S(n) + "点") : Text("Highest other bid: " + S(B[top]) + ". 0", "ほかの最高額は" + S(B[top]) + "。0点") }; }; a.options.push_back(o); }
	}
	else // trust_or_steal
	{
		const double p = last == 1 ? 0.2 : 0.8; a.ask = { "Your partner trusts you with " + percent(p) + " this time. After a steal it drops to 20%, after trust it is 80%.", "相手が協力する確率は今回" + percent(p) + "。裏切った次は20%、協力した次は80%になります。" };
		for (int k = 0; k < 2; k++) { Option o; o.label = k ? Text("Steal", "裏切る") : Text("Trust", "協力する"); o.note = k ? Text("6 if they trust, 1 if both steal", "相手が協力なら6点、両方裏切りなら1点") : Text("4 if both trust, 0 if they steal", "両方協力なら4点、裏切られたら0点"); o.play = [p, k](const Rand& q) { const bool t = q() < p; const int n = k ? (t ? 6 : 1) : t ? 4 : 0; return Outcome{ n, { std::string("They ") + (t ? "trusted" : "stole") + ". +" + S(n), std::string("相手は") + (t ? "協力" : "裏切り") + "。+" + S(n) + "点" } }; }; a.options.push_back(o); }
	}
	return a;
}
int boxOf(const Rand& r) { const double x = r(); double left = x; if (left < 0.5) return 2; left -= 0.5; return left < 0.3 ? 5 : 10; }
std::vector<double> racers(const Rand& r) { return shuffled(std::vector<double>{ 1, 0.88, 0.76 }, r); }
std::vector<double> raceFinish(const std::vector<double>& v, const Rand& r) { std::vector<double> f; for (double x : v) f.push_back(x + (r() - 0.5) * 2 * 0.16); return f; }
int cpuScore(const MiniDef& g, int chara, const Rand& r)
{
	if (g.chance) switch (g.engine) { case Engine::Hunt: return cpuHunt(r); case Engine::Bomb: return cpuBomb(r); case Engine::Dice: { const int a = twoDice(r); return a < 7 ? twoDice(r) : a; } case Engine::Boxes: return cpuBoxes(r); case Engine::Race: return cpuRace(r); default: return playPicks(*g.arg ? g.arg : g.id, r); }
	const double skill = chara < 0 ? 0.5 : SKILL[static_cast<int>(g.cat)][chara], a = r(), b = r(), x = std::max(0.0, std::min(1.0, skill + (a + b - 1) * 0.45)); return static_cast<int>(std::floor(g.cpuLow + (g.cpuHigh - g.cpuLow) * x + 0.5));
}
std::vector<int> miniOrder(const Rand& r, const std::vector<int>& recent)
{
	const auto old = [&](int i) { return std::find(recent.begin(), recent.end(), i) != recent.end(); }; std::vector<int> pool, late, out; for (int i = 0; i < static_cast<int>(MINIS.size()); i++) (old(i) ? late : pool).push_back(i);
	pool = shuffled(pool, r); for (int i : recent) if (std::find(late.begin(), late.end(), i) != late.end() && std::find(pool.begin(), pool.end(), i) == pool.end()) pool.push_back(i);
	while (!pool.empty()) { const int last = out.empty() ? -1 : out.back(); const bool only = old(pool[0]); size_t k = 0; for (size_t i = 0; i < pool.size(); i++) if ((last < 0 || MINIS[pool[i]].cat != MINIS[last].cat) && (!old(pool[i]) || only)) { k = i; break; } out.push_back(pool[k]); pool.erase(pool.begin() + static_cast<std::ptrdiff_t>(k)); } return out;
}
}
