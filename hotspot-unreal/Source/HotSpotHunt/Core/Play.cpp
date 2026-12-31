#include "Play.h"
#include <cmath>

namespace hsh
{
using Lines = std::vector<std::vector<P2>>;
void Play::after(double ms, std::function<void()> f) { Tasks.push_back({ Now + ms, Ids++, std::move(f) }); }
void Play::end(double raw) { if (Over) return; Over = true; Raw = std::max(0, static_cast<int>(std::floor(raw + 0.5))); }
void Play::tick(double ms)
{
	const double limit = G->sec * 1000.0, to = std::min(limit, Now + ms);
	while (!Over)
	{
		size_t k = Tasks.size(); for (size_t i = 0; i < Tasks.size(); i++) if (Tasks[i].at <= to && (k == Tasks.size() || Tasks[i].at < Tasks[k].at || (Tasks[i].at == Tasks[k].at && Tasks[i].id < Tasks[k].id))) k = i;
		if (k == Tasks.size()) break; Task t = std::move(Tasks[k]); Tasks.erase(Tasks.begin() + static_cast<std::ptrdiff_t>(k)); Now = std::max(Now, t.at); t.f();
	}
	if (Over) return; const double was = Now; Now = to; frame(Now - was); if (!Over && Now >= limit) end(timeout());
}
void Play::press(int i) { if (!Over) onPress(i); }
void Play::release() { if (!Over) onRelease(); }
void Play::touch(Touch t, double x, double y) { if (!Over) onTouch(t, x, y); }
void Play::slide(int v) { if (!Over) onSlide(v); }

namespace
{
std::string S(int n) { return std::to_string(n); }
Item item(Text label, std::string pic = "") { Item i; i.label = std::move(label); i.pic = std::move(pic); return i; }
Text both(const std::string& s) { return { s, s }; }
int roundOf(double x) { return static_cast<int>(std::floor(x + 0.5)); }
int mean(const std::vector<int>& a, int n, int miss) { double t = miss * (n - static_cast<double>(a.size())); for (int x : a) t += x; return roundOf(t / n); }
std::vector<int> range(int n) { std::vector<int> v; for (int i = 0; i < n; i++) v.push_back(i); return v; }
std::string argOf(const std::string& arg, const std::string& key) { const size_t p = arg.find(key + "="); if (p == std::string::npos) return ""; const size_t a = p + key.size() + 1, b = arg.find(';', a); return arg.substr(a, b == std::string::npos ? b : b - a); }
int intOf(const std::string& arg, const std::string& key, int other = 0) { const std::string s = argOf(arg, key); return s.empty() ? other : std::atoi(s.c_str()); }
/** Deals every card once before one comes back */
struct Deck { int n = 0; std::vector<int> left; int next(const Rand& r) { if (left.empty()) left = shuffled(range(n), r); const int x = left.back(); left.pop_back(); return x; } };
struct Pic { const char* id; Pair name; };
const Pic ANIMALS[12] = { { "dog", { "Dog", "イヌ" } }, { "cat", { "Cat", "ネコ" } }, { "bear", { "Bear", "クマ" } }, { "fox", { "Fox", "キツネ" } }, { "frog", { "Frog", "カエル" } }, { "monkey", { "Monkey", "サル" } }, { "penguin", { "Penguin", "ペンギン" } }, { "turtle", { "Turtle", "カメ" } }, { "octopus", { "Octopus", "タコ" } }, { "lion", { "Lion", "ライオン" } }, { "cow", { "Cow", "ウシ" } }, { "pig", { "Pig", "ブタ" } } };
const Pic THINGS[9] = { { "key", { "key", "カギ" } }, { "hat", { "hat", "帽子" } }, { "ball", { "ball", "ボール" } }, { "apple", { "apple", "りんご" } }, { "bicycle", { "bicycle", "自転車" } }, { "guitar", { "guitar", "ギター" } }, { "cactus", { "cactus", "サボテン" } }, { "camera", { "camera", "カメラ" } }, { "clock", { "clock", "時計" } } };
struct Odd { Pic a, b; };
const Odd ODDS[12] = { { { "smile", { "Smile", "えがお" } }, { "sad", { "Sad", "なきがお" } } }, { { "moon", { "Moon", "月" } }, { "sun", { "Sun", "太陽" } } }, { { "bear", { "Bear", "クマ" } }, { "panda", { "Panda", "パンダ" } } }, { { "orange", { "Orange", "みかん" } }, { "apple", { "Apple", "りんご" } } }, { { "clock", { "3:00", "3:00" } }, { "clock2", { "9:00", "9:00" } } }, { { "smile", { "Smile", "えがお" } }, { "laugh", { "Laugh", "わらい" } } }, { { "monkey", { "Monkey", "サル" } }, { "bear", { "Bear", "クマ" } } }, { { "dog", { "Dog", "イヌ" } }, { "fox", { "Fox", "キツネ" } } }, { { "pine", { "Pine", "松" } }, { "leaf", { "Leaf", "葉" } } }, { { "car", { "Car", "車" } }, { "taxi", { "Taxi", "タクシー" } } }, { { "die4", { "4", "4" } }, { "die5", { "5", "5" } } }, { { "left", { "Left", "左" } }, { "up", { "Up", "上" } } } };

struct RedLight : Play
{
	double at = 0, next = 1700, safe = 0; bool on = false, green = true, warn = false;
	void set(bool v) { on = v; V.buttons[0].label = v ? Text("Stop!", "とまる") : Text("Run!", "走る"); V.buttons[0].look = v ? Look::Chosen : Look::Normal; }
	void start() override { V.bar = true; V.buttons = { item({ "Run!", "走る" }) }; show(); } int timeout() override { return static_cast<int>(at); } void onPress(int i) override { if (i == BUTTON) set(!on); }
	void show() { V.digits = !green ? Text("STOP", "とまれ") : warn ? Text("Careful…", "そろそろ…") : Text("GO", "すすめ"); V.askColor = !green ? "#d9372b" : warn ? "#f0b429" : "#2e9e5b"; V.needle = at; V.info = S(static_cast<int>(at)) + " / 100"; }
	void frame(double dt) override
	{
		if (Now > next) { if (green && !warn) { warn = true; next = Now + 650; } else { green = !green; warn = false; next = Now + (green ? 1500 + rnd(1500) : 1100 + rnd(900)); if (!green) safe = Now + 380; } }
		if (on && green) at = std::min(100.0, at + dt * 0.0125); if (on && !green && Now > safe) { at = std::max(0.0, at - 15); set(false); } show(); if (at >= 100) end(100 + std::max(0, roundOf(G->sec - Now / 1000)));
	}
};
struct Signal : Play
{
	std::vector<int> T; double go = 0; int wait = 0; bool live = false;
	void start() override { V.cells = { Item() }; again(); } int timeout() override { return mean(T, 3, 1500); }
	void onPress(int) override { if (live) { T.push_back(roundOf(Now - go)); again(); } else if (wait) { T.push_back(1000); again(); } }
	void again()
	{
		const int mine = ++wait; live = false; V.info = S(static_cast<int>(T.size())) + " / 3"; if (T.size() == 3) { V.cells[0].label = both(S(mean(T, 3, 0)) + " ms"); V.cells[0].look = Look::Off; wait = 0; after(500, [this] { end(mean(T, 3, 0)); }); return; }
		V.cells[0].look = Look::Bad; V.cells[0].label = { "Wait for green…", "緑になるまで待つ…" }; after(1100 + rnd(2300), [this, mine] { if (mine != wait) return; V.cells[0].look = Look::Good; V.cells[0].label = { "TAP!", "タップ！" }; go = Now; live = true; });
	}
};
struct Targets : Play
{
	int n = 0; void put(Item& i) { const double size = (74 - std::min(22, n)) / 3.4; i.pic = "target"; i.w = i.h = size; i.x = R() * (100 - size); i.y = R() * (100 - size); }
	void start() override { V.arena = true; V.actors.resize(2); for (Item& i : V.actors) put(i); V.info = "0"; } int timeout() override { return n; }
	void onTouch(Touch t, double x, double y) override { if (t != Touch::Down) return; for (Item& i : V.actors) if (x >= i.x && x <= i.x + i.w && y >= i.y && y <= i.y + i.h) { n++; V.info = S(n); put(i); return; } }
};
struct Quiz : Play
{
	std::string bank; Deck D, D2; int n = 0, right = 0, k = 0; bool used = false;
	void start() override { bank = argOf(G->arg, "bank"); D.n = static_cast<int>(bank == "odd" ? 12 : bank == "truth" ? TRUTHS.size() : bank == "flag" ? FLAGS.size() : bank == "who" ? WHO.size() : FACTS.size()); D2.n = static_cast<int>(FAKES.size()); V.info = "0"; draw(); } int timeout() override { return n; }
	std::vector<int> among(int x, int size) { std::vector<int> other = range(size); other.erase(other.begin() + x); other = shuffled(other, R); other.resize(3); other.push_back(x); other = shuffled(other, R); right = static_cast<int>(std::find(other.begin(), other.end(), x) - other.begin()); return other; }
	void draw()
	{
		used = false; V.cells.clear(); V.ask = Text(); V.askColor.clear(); V.flag = -1; V.digits = Text(); V.cols = 2;
		if (bank == "color") { const int m = static_cast<int>(SWATCHES.size()), w = rnd(m); int ink = rnd(m); while (ink == w && R() >= 0.15) ink = rnd(m); V.digits = SWATCHES[w].name; V.askColor = SWATCHES[ink].color; for (const Swatch& s : SWATCHES) V.cells.push_back(item(s.name)); right = ink; }
		else if (bank == "math")
		{
			const int m = rnd(3), a = 2 + rnd(m == 2 ? 8 : 40), b = 2 + rnd(m == 2 ? 8 : 40), x = std::max(a, b), y = std::min(a, b), v = m == 0 ? a + b : m == 1 ? x - y : a * b; V.digits = both(m == 0 ? S(a) + " + " + S(b) : m == 1 ? S(x) + " − " + S(y) : S(a) + " × " + S(b));
			static const int OFF[8] = { -10, -3, -2, -1, 1, 2, 3, 10 }; std::vector<int> o{ v }; while (o.size() < 4) { const int d = v + OFF[rnd(8)]; if (d >= 0 && std::find(o.begin(), o.end(), d) == o.end()) o.push_back(d); } o = shuffled(o, R); right = static_cast<int>(std::find(o.begin(), o.end(), v) - o.begin()); for (int d : o) V.cells.push_back(item(both(S(d))));
		}
		else if (bank == "odd") { const Odd& o = ODDS[D.next(R)]; const bool turn = R() < 0.5; const Pic &a = turn ? o.b : o.a, &b = turn ? o.a : o.b; const int m = ++k < 4 ? 9 : 16; right = rnd(m); V.cols = m == 9 ? 3 : 4; for (int i = 0; i < m; i++) V.cells.push_back(item(i == right ? b.name : a.name, i == right ? b.id : a.id)); }
		else if (bank == "truth") { const Truth& t = TRUTHS[D.next(R)]; V.ask = t.text; V.cells = { item({ "True", "正しい" }, "yes"), item({ "False", "ちがう" }, "no") }; right = t.ok ? 0 : 1; }
		else if (bank == "flag") { V.flag = D.next(R); for (int i : among(V.flag, D.n)) V.cells.push_back(item(FLAGS[i].name)); }
		else if (bank == "who") { const int w = D.next(R); V.ask = WHO[w].q; for (int i : among(w, D.n)) V.cells.push_back(item(WHO[i].a)); }
		else if (bank == "fact") { V.cols = 1; V.ask = { "Which one is made up?", "うそはどれ？" }; std::vector<Text> o{ FACTS[D.next(R)], FACTS[D.next(R)], FAKES[D2.next(R)] }; const std::vector<int> at = shuffled(range(3), R); for (int i = 0; i < 3; i++) { V.cells.push_back(item(o[at[i]])); if (at[i] == 2) right = i; } }
		else { const int m = static_cast<int>(HEIGHTS.size()); int a = 0, b = 0; while (std::abs(HEIGHTS[a].m - HEIGHTS[b].m) < 8) { a = rnd(m); b = rnd(m); } V.ask = { "Which one is taller?", "高いのはどっち？" }; V.cells = { item(HEIGHTS[a].name), item(HEIGHTS[b].name) }; right = HEIGHTS[a].m > HEIGHTS[b].m ? 0 : 1; }
	}
	void onPress(int i) override { if (used || i < 0 || i >= static_cast<int>(V.cells.size())) return; used = true; const bool ok = i == right; n = std::max(0, n + (ok ? 1 : -1)); V.info = S(n); V.cells[i].look = ok ? Look::Good : Look::Bad; V.cells[right].look = Look::Good; after(ok ? 160 : 650, [this] { draw(); }); }
};
struct Dodge : Play
{
	int lane = 1, hits = 0; double born = 600, safe = 0; struct Rock { int l; double y; }; std::vector<Rock> rocks;
	void start() override { V.arena = true; show(); } int timeout() override { return static_cast<int>(std::min(Now, G->sec * 1000.0) / 100); } void onTouch(Touch t, double x, double) override { if (t != Touch::Up) lane = std::max(0, std::min(2, static_cast<int>(x / 100 * 3))); }
	void onPress(int i) override { lane = std::max(0, std::min(2, lane + (i == BUTTON ? -1 : 1))); }
	void show() { V.actors.clear(); for (const Rock& r : rocks) { Item i = item(Text(), "rock"); i.x = r.l * 33.33 + 8; i.y = r.y; i.w = 17; i.h = 11; V.actors.push_back(i); } Item me = item(Text(), "suitcase"); me.x = lane * 33.33 + 8; me.y = 78; me.w = 17; me.h = 14; me.look = Now < safe ? Look::Bad : Look::Normal; V.actors.push_back(me); V.info = S(static_cast<int>(Now / 100)); V.out = both(std::string(hits < 1 ? "♥" : "") + (hits < 2 ? "♥" : "") + (hits < 3 ? "♥" : "")); }
	void frame(double dt) override
	{
		const double v = 0.055 + Now / 380000; if (Now > born) { born = Now + std::max(430.0, 900 - Now / 34); const int n = R() < 0.3 ? 2 : 1; const std::vector<int> L = shuffled(range(3), R); for (int i = 0; i < n; i++) rocks.push_back({ L[i], -12 }); }
		for (Rock& r : rocks) { r.y += v * dt; if (r.y > 70 && r.y < 86 && r.l == lane && Now > safe) { hits++; safe = Now + 900; r.y = 200; } } rocks.erase(std::remove_if(rocks.begin(), rocks.end(), [](const Rock& r) { return r.y > 105; }), rocks.end()); show(); if (hits >= 3) end(std::floor(Now / 100));
	}
};
struct OrderGame : Play
{
	int n = 1; std::vector<int> at; void start() override { V.cols = 4; at = shuffled(range(12), R); for (int v : at) V.cells.push_back(item(both(S(v + 1)))); V.info = "0 / 12"; } int timeout() override { return G->sec * 1000 + (13 - n) * 500; }
	void onPress(int i) override { if (i < 0 || i > 11 || V.cells[i].look == Look::Off) return; if (at[i] + 1 != n) { V.cells[i].look = Look::Bad; after(250, [this, i] { if (V.cells[i].look == Look::Bad) V.cells[i].look = Look::Normal; }); return; } n++; V.cells[i].look = Look::Off; V.info = S(n - 1) + " / 12"; if (n > 12) end(Now); }
};
struct GoNoGo : Play
{
	int n = 0, k = 0; bool real = false, open = false; void start() override { V.cells = { Item() }; V.info = "0"; next(); } int timeout() override { return n; }
	void onPress(int) override { if (!open) return; open = false; n = std::max(0, n + (real ? 1 : -1)); V.cells[0].look = real ? Look::Good : Look::Bad; V.info = S(n); }
	void next() { static const char* const FAKE[8] = { "TOP", "TAB", "TIP", "PAT", "LAP", "TAR", "NAP", "MAP" }; real = k++ == 0 || R() < 0.55; open = true; V.cells[0].look = rnd(2) ? Look::Lit : Look::Normal; V.cells[0].label = both(real ? "TAP" : FAKE[rnd(8)]); after(1000, [this] { open = false; V.cells[0].look = Look::Off; V.cells[0].label = both("·"); after(220, [this] { next(); }); }); }
};
struct Cells : Play
{
	int size = 4, i = 0, n = 0, left = 0; bool ready = false; std::vector<bool> lit; std::vector<int> levels{ 4, 5, 6 }; void start() override { V.cols = size; V.info = "0"; level(); } int timeout() override { return n; }
	void level() { left = levels[i]; ready = false; const std::vector<int> P = shuffled(range(size * size), R); lit.assign(size * size, false); for (int k = 0; k < left; k++) lit[P[k]] = true; V.cells.assign(size * size, Item()); after(350, [this] { show(); }); after(350 + intOf(G->arg, "show", 1400), [this] { for (Item& c : V.cells) c.look = Look::Normal; ready = true; }); }
	void show() { for (size_t k = 0; k < V.cells.size(); k++) if (lit[k] && V.cells[k].look == Look::Normal) V.cells[k].look = Look::Lit; }
	void onPress(int k) override { if (!ready || k < 0 || k >= size * size || V.cells[k].look != Look::Normal) return; V.cells[k].look = lit[k] ? Look::Good : Look::Bad; if (lit[k]) n++; V.info = S(n); if (--left) return; ready = false; show(); after(700, [this] { if (++i < 3) level(); else end(n); }); }
};
struct Changed : Play
{
	int n = 0, i = 0, k = 0; bool open = false; void start() override { V.cols = 3; V.info = "0 / 4"; round(); } int timeout() override { return n; }
	void round()
	{
		const std::vector<int> A = shuffled(range(12), R); k = rnd(6); open = false; V.ask = { "Remember…", "おぼえて…" }; V.cells.clear(); for (int j = 0; j < 6; j++) V.cells.push_back(item(ANIMALS[A[j]].name, ANIMALS[A[j]].id)); const int extra = A[7]; const std::vector<Item> now = V.cells;
		after(2300, [this, now, extra] { V.cells.assign(6, item(both("?"))); after(450, [this, now, extra] { V.cells = now; V.cells[k] = item(ANIMALS[extra].name, ANIMALS[extra].id); V.ask = { "Which one changed?", "変わったのはどれ？" }; open = true; }); });
	}
	void onPress(int j) override { if (!open || j < 0 || j > 5) return; open = false; V.cells[j].look = j == k ? Look::Good : Look::Bad; V.cells[k].look = Look::Good; if (j == k) n++; V.info = S(n) + " / 4"; after(650, [this] { if (++i < 4) round(); else end(n); }); }
};
struct Recall : Play
{
	int len = 3, best = 0; bool spare = true, ready = false; std::string typed, want; void start() override { V.cols = 3; for (int k = 1; k < 11; k++) V.cells.push_back(item(both(S(k % 10)))); V.info = "0"; level(); } int timeout() override { return best; }
	void level() { typed.clear(); want.clear(); ready = false; for (int k = 0; k < len; k++) want += static_cast<char>('0' + rnd(10)); V.askColor.clear(); V.digits = both(want); after(700 + len * 170, [this] { V.digits = both(std::string(len, '_')); ready = true; }); }
	void onPress(int k) override
	{
		if (!ready || k < 0 || k > 9) return; typed += static_cast<char>('0' + (k + 1) % 10); V.digits = both(typed + std::string(len - typed.size(), '_')); if (static_cast<int>(typed.size()) < len) return; ready = false;
		if (typed != want) { V.digits = both(want); V.askColor = "#d9372b"; if (spare) { spare = false; V.ask = { "Once more!", "もう一度！" }; after(1000, [this] { level(); }); } else after(900, [this] { end(best); }); return; }
		V.askColor = "#2e9e5b"; best = len++; V.info = S(best); after(450, [this] { if (best >= 12) end(best); else level(); });
	}
};
struct Sequence : Play
{
	int pads = 4, pace = 420, best = 0; size_t at = 0; bool ready = false, spare = true; std::vector<int> seq; void start() override { pads = intOf(G->arg, "pads", 4); pace = intOf(G->arg, "pace", 420); V.cols = pads == 4 ? 2 : 3; V.cells.assign(pads, Item()); for (int i = 0; i < intOf(G->arg, "from", 3); i++) seq.push_back(rnd(pads)); V.info = "0"; show(); } int timeout() override { return best; }
	void flash(int i) { V.cells[i].look = Look::Lit; after(pace * 0.6, [this, i] { V.cells[i].look = Look::Normal; }); }
	void show() { ready = false; V.ask = { "Watch…", "見て（聞いて）…" }; for (size_t k = 0; k < seq.size(); k++) { const int i = seq[k]; after(250.0 + static_cast<double>(k) * pace, [this, i] { flash(i); }); } after(300.0 + static_cast<double>(seq.size()) * pace, [this] { at = 0; ready = true; V.ask = { "Your turn!", "まねしよう！" }; }); }
	void onPress(int i) override
	{
		if (!ready || i < 0 || i >= pads) return; flash(i); if (seq[at] != i) { ready = false; V.cells[i].look = Look::Bad; if (spare) { spare = false; V.ask = { "Once more, the same one!", "もう一度、同じ順番で！" }; after(1100, [this] { show(); }); } else after(500, [this] { end(best); }); return; }
		if (++at == seq.size()) { ready = false; best = static_cast<int>(seq.size()); V.info = S(best); after(420, [this] { seq.push_back(rnd(pads)); show(); }); }
	}
};
struct Where : Play
{
	std::vector<int> A, Q; int n = 0; size_t i = 0; bool open = false; void start() override { A = shuffled(range(9), R); Q = shuffled(A, R); Q.resize(6); V.cols = 3; V.ask = { "Remember where everything is…", "場所をおぼえて…" }; for (int k : A) V.cells.push_back(item(THINGS[k].name, THINGS[k].id)); V.info = "0 / 6"; after(5000, [this] { next(); }); } int timeout() override { return n; }
	void next() { if (i == Q.size()) { end(n); return; } const Pair& p = THINGS[Q[i]].name; V.ask = { std::string("Where was the ") + p.en + "?", std::string(p.ja) + "はどこ？" }; V.cells.assign(9, item(both("?"))); open = true; }
	void onPress(int k) override { if (!open || k < 0 || k > 8) return; open = false; const bool ok = A[k] == Q[i]; V.cells[k] = item(THINGS[A[k]].name, THINGS[A[k]].id); V.cells[k].look = ok ? Look::Good : Look::Bad; if (ok) n++; i++; V.info = S(n) + " / 6"; after(500, [this] { next(); }); }
};
struct Slider : Play
{
	struct Q { Text q; int a, min, max; Text unit; }; std::vector<Q> qs; std::vector<int> T; size_t i = 0; bool crowd = false, used = false; int timeout() override { return mean(T, 3, 100); }
	void start() override
	{
		crowd = argOf(G->arg, "bank") == "crowd"; V.slider = true; V.buttons = { item(both("OK")) };
		if (crowd) { Deck D; D.n = static_cast<int>(CROWD.size()); for (int k = 0; k < 3; k++) { const Pair& c = CROWD[D.next(R)]; const double p = 0.15 + R() * 0.7; int yes = 0, first = 0; for (int j = 0; j < 100; j++) if (R() < p) { yes++; if (j < 10) first++; } qs.push_back({ { std::string(c.en) + " Yes from the first 10: " + S(first) + ". And of all 100?", std::string("「") + c.ja + "」最初の10人中「はい」は" + S(first) + "人。100人では何人？" }, yes, 0, 100, { "people", "人" } }); } }
		else { Deck D; D.n = static_cast<int>(GUESSES.size()); for (int k = 0; k < 3; k++) { const Guess& g = GUESSES[D.next(R)]; qs.push_back({ g.q, g.a, g.min, g.max, g.unit }); } } next();
	}
	void show() { V.digits = { S(V.value) + " " + qs[i].unit.en, S(V.value) + " " + qs[i].unit.ja }; } void next() { used = false; const Q& q = qs[i]; V.ask = q.q; V.min = q.min; V.max = q.max; V.value = roundOf((q.min + q.max) / 2.0); V.info = S(static_cast<int>(i) + 1) + " / 3"; show(); }
	void onSlide(int v) override { if (used) return; V.value = std::max(V.min, std::min(V.max, v)); show(); }
	void onPress(int b) override { if (b != BUTTON || used) return; used = true; const Q& q = qs[i]; const int d = std::min(100, roundOf(crowd ? std::abs(V.value - q.a) : std::abs(V.value - q.a) * 100.0 / q.a)); T.push_back(d); const std::string u = S(d) + (crowd ? "" : "%"); V.digits = { "Answer: " + S(q.a) + " (off by " + u + ")", "正解: " + S(q.a) + " (ズレ " + u + ")" }; after(1300, [this] { if (++i < 3) next(); else end(mean(T, 3, 0)); }); }
};
struct Scramble : Play
{
	Deck D; std::vector<const char*> w; size_t typed = 0; int n = 0; const std::vector<std::vector<const char*>>& words() const { return Ja ? WORDS_JA : WORDS_EN; } void start() override { V.cols = 4; V.ask = { "A place on the map:", "マップにある地名：" }; V.info = "0"; D.n = static_cast<int>(words().size()); word(); } int timeout() override { return n; }
	void show() { std::string s; for (size_t k = 0; k < w.size(); k++) s += k < typed ? w[k] : " _"; V.digits = both(s); }
	void word() { w = words()[D.next(R)]; typed = 0; std::vector<const char*> l = shuffled(w, R); const auto join = [](const std::vector<const char*>& v) { std::string s; for (const char* c : v) s += c; return s; }; while (join(l) == join(w)) l = shuffled(w, R); V.cells.clear(); for (const char* c : l) V.cells.push_back(item(both(c))); show(); }
	void onPress(int i) override { if (i < 0 || i >= static_cast<int>(V.cells.size()) || V.cells[i].look == Look::Off || typed >= w.size()) return; if (V.cells[i].label.en != w[typed]) { V.cells[i].look = Look::Bad; after(250, [this, i] { if (i < static_cast<int>(V.cells.size()) && V.cells[i].look == Look::Bad) V.cells[i].look = Look::Normal; }); return; } typed++; V.cells[i].look = Look::Off; show(); if (typed == w.size()) { n++; V.info = S(n); after(500, [this] { word(); }); } }
};
struct Picks : Play
{
	std::string id; Ask a; int i = 0, sum = 0, last = -1; bool used = false; void start() override { id = *G->arg ? G->arg : G->id; round(); } int timeout() override { return sum; }
	void round() { a = pickAsk(id, R, last); used = false; V.ask = a.ask; V.out = Text(); V.cells.clear(); V.cols = a.options.size() == 3 ? 3 : 2; for (const Option& o : a.options) { Item c = item(o.label); c.note = o.note; V.cells.push_back(c); } V.info = S(sum) + " · " + S(i + 1) + " / " + S(pickRounds(id)); }
	void onPress(int k) override { if (used || k < 0 || k >= static_cast<int>(a.options.size())) return; used = true; const Outcome o = a.options[k].play(R); sum += o.pts; last = k; V.cells[k].look = Look::Chosen; V.out = o.text; V.info = S(sum) + " · " + S(i + 1) + " / " + S(pickRounds(id)); after(1150, [this] { if (++i < pickRounds(id)) round(); else end(sum); }); }
};
struct Bomb : Play
{
	std::vector<int> T; int sum = 0, open = 0, seen = 0; bool over = false; void start() override { T = shuffled(range(BOMB_TILES), R); V.cols = 3; V.cells.assign(BOMB_TILES, item(both("?"), "chest")); V.buttons = { item({ "Stop and keep it", "やめて確定する" }) }; V.info = "0"; odds(); } int timeout() override { return sum; }
	void odds() { const std::string p = percent(static_cast<double>(BOMBS) / (BOMB_TILES - open)); V.ask = { "Next tile: " + p + " bomb", "次の1枚が爆弾の確率：" + p }; }
	void onPress(int i) override { if (over) return; if (i == BUTTON) { over = true; end(sum); return; } if (i < 0 || i >= BOMB_TILES || V.cells[i].look != Look::Normal) return; const bool bad = T[i] < BOMBS; V.cells[i] = item(bad ? Text("Bomb", "爆弾") : both("+3"), bad ? "bomb" : "coin"); V.cells[i].look = bad ? Look::Bad : Look::Good; open++; if (bad) { over = true; sum /= 2; V.info = S(sum); after(900, [this] { end(sum); }); return; } sum += BOMB_GOLD; V.info = S(sum); if (++seen == BOMB_TILES - BOMBS) { over = true; after(500, [this] { end(sum); }); } else odds(); }
};
struct Dice : Play
{
	int v = 0, rolls = 0; bool busy = false; void start() override { V.cols = 2; V.cells = { item(both("3"), "die3"), item(both("5"), "die5") }; V.buttons = { item({ "Roll", "振る" }), item({ "Keep it", "これで決定" }) }; V.buttons[1].look = Look::Off; V.info = "–"; } int timeout() override { return v ? v : 2 + rnd(6) + rnd(6); }
	void onPress(int i) override
	{
		if (busy) return; if (i == BUTTON + 1) { if (v) end(v); return; } if (i != BUTTON || rolls == 2) return; busy = true; rolls++; V.buttons[1].look = Look::Off;
		after(560, [this] { const int a = 1 + rnd(6), b = 1 + rnd(6); v = a + b; busy = false; V.cells = { item(both(S(a)), "die" + S(a)), item(both(S(b)), "die" + S(b)) }; V.info = S(v); V.buttons[1].look = Look::Normal; if (rolls == 2) { V.buttons[0].look = Look::Off; V.ask = Text(); after(900, [this] { end(v); }); return; } int k = 0; for (int x = 1; x < 7; x++) for (int y = 1; y < 7; y++) if (x + y > v) k++; const std::string p = percent(k / 36.0); V.buttons[0].label = { "Roll again (once)", "振り直す（1回だけ）" }; V.ask = { "A new roll beats " + S(v) + " with " + p + ".", "振り直しで" + S(v) + "を上回る確率は" + p }; });
	}
};
std::vector<P2> dotsOf(const Lines& l, double gap = 2) { std::vector<P2> out; for (const std::vector<P2>& s : l) { if (s.size() < 2) { out.insert(out.end(), s.begin(), s.end()); continue; } for (size_t i = 1; i < s.size(); i++) { const P2 a = s[i - 1], b = s[i]; const int n = std::max(1, roundOf(std::hypot(b.x - a.x, b.y - a.y) / gap)); for (int k = 0; k < n; k++) out.push_back({ a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n }); } } return out; }
void fitDots(std::vector<P2>& p) { double x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const P2& q : p) { x0 = std::min(x0, q.x); x1 = std::max(x1, q.x); y0 = std::min(y0, q.y); y1 = std::max(y1, q.y); } const double k = 100 / std::max({ x1 - x0, y1 - y0, 1.0 }); for (P2& q : p) q = { 50 + (q.x - (x0 + x1) / 2) * k, 50 + (q.y - (y0 + y1) / 2) * k }; }
double gapTo(const std::vector<P2>& a, const std::vector<P2>& b) { double n = 0; for (const P2& p : a) { double m = 1e18; for (const P2& q : b) m = std::min(m, std::hypot(p.x - q.x, p.y - q.y)); n += m; } return n / static_cast<double>(a.size()); }
struct Draw : Play
{
	const Shape* shape = nullptr; Lines goal; bool half = false, one = false, self = false, over = false, drawing = false; int rate = -1;
	void start() override
	{
		const std::string arg = G->arg, show = argOf(arg, "show"), list = argOf(arg, "shapes"); half = show == "half"; one = intOf(arg, "one") != 0; self = intOf(arg, "self") != 0; V.inkHidden = intOf(arg, "blind") != 0; std::vector<const Shape*> P; for (const Shape& s : SHAPES) if (list.empty() || ("," + list + ",").find(std::string(",") + s.key + ",") != std::string::npos) P.push_back(&s); shape = P[rnd(static_cast<int>(P.size()))];
		goal = shape->lines; if (half) { goal.clear(); Lines left; for (const std::vector<P2>& l : shape->lines) { std::vector<P2> r, w; for (const P2& p : dotsOf({ l, { l.back() } }, 1)) { if (p.x >= 50) r.push_back(p); if (p.x <= 50) w.push_back(p); } if (!r.empty()) goal.push_back(r); if (!w.empty()) left.push_back(w); } V.model = left; } else if (show == "sample") V.model = shape->lines;
		V.canvas = true; V.ask = shape->name; V.buttons = { item({ "Done", "できた！" }) };
	}
	int value() const { return V.ink.empty() ? 0 : likeness(V.ink, goal, !half); } int timeout() override { if (rate >= 0) return rate + 12; const int x = value(); return self ? roundOf(x * 0.8) + 12 : x; }
	void finish() { if (over) return; over = true; V.inkHidden = false; const int x = value(); V.info = S(x); V.model = shape->lines; V.buttons.clear(); if (!self) { after(1100, [this, x] { end(x); }); return; } rate = roundOf(x * 0.8); V.ask = { "Computer: " + S(rate) + " of 80. How do you like it?", "CPUの採点：" + S(rate) + "/80。自分ではどう？" }; for (int s = 1; s < 6; s++) V.buttons.push_back(item(both("★" + S(s)))); }
	void onPress(int i) override { if (rate >= 0) { if (i >= BUTTON && i < BUTTON + 5) end(rate + (i - BUTTON + 1) * 4); } else if (i == BUTTON) finish(); }
	void onTouch(Touch t, double x, double y) override { if (over) return; if (t == Touch::Down) { if (one && !V.ink.empty()) return; V.ink.push_back({ { x, y } }); drawing = true; } else if (t == Touch::Move) { if (drawing) V.ink.back().push_back({ x, y }); } else if (drawing) { drawing = false; if (one) { if (dotsOf({ V.ink.back() }).size() > 6) finish(); else V.ink.clear(); } } }
};
struct Pixel : Play
{
	std::string P; std::vector<bool> on = std::vector<bool>(25, false); int wrong() const { int n = 0; for (int i = 0; i < 25; i++) if (on[i] != (P[i] == '1')) n++; return n; } void start() override { P = PIXELS[rnd(static_cast<int>(PIXELS.size()))]; V.cols = 5; V.cells.assign(25, Item()); for (int i = 0; i < 25; i++) if (P[i] == '1') { Item a = item(Text(), "#28343a"); a.x = i % 5 * 20; a.y = i / 5 * 20; a.w = a.h = 20; V.actors.push_back(a); } say(); } int timeout() override { return 30000 + wrong() * 1000; }
	void say() { const std::string w = S(wrong()); V.ask = { w + " to go", "あと" + w + "マス" }; } void onPress(int i) override { if (i < 0 || i > 24) return; on[i] = !on[i]; V.cells[i].look = on[i] ? Look::Chosen : Look::Normal; say(); if (!wrong()) end(Now); }
};
struct Clock : Play
{
	double target = 0, hide = 0, from = 0; int beat = 0; bool downward = false, hold = false, holding = false, over = false;
	void start() override
	{
		const std::string arg = G->arg, mode = argOf(arg, "mode"); target = intOf(arg, "target"); hide = intOf(arg, "hide"); beat = mode == "beat" ? intOf(arg, "beat") : 0; downward = intOf(arg, "down") != 0; hold = mode == "hold";
		V.buttons = { hold ? item({ "Hold for 4.00 s", "4.00秒 押しつづける" }) : beat ? item({ "Tap on beat 8", "8拍目でタップ" }) : item({ "Stop", "止める" }) }; if (hold) V.digits = both("4.00"); if (beat) { V.cols = 8; for (int i = 1; i < 9; i++) V.cells.push_back(item(both(S(i)))); for (int i = 0; i < 4; i++) after(600 + i * beat, [this, i] { V.cells[i].look = Look::Lit; }); }
	}
	int timeout() override { return 9999; } static std::string sec(double ms) { const int c = roundOf(ms / 10), f = c % 100; return S(c / 100) + "." + (f < 10 ? "0" : "") + S(f); }
	void stop(double off) { if (over) return; over = true; const int d = roundOf(off); const std::string s = (d > 0 ? "+" : d < 0 ? "−" : "±") + sec(std::abs(d)); V.digits = { s + " s", s + "秒" }; V.buttons[0].look = Look::Off; after(1000, [this, d] { end(std::abs(d)); }); }
	void onPress(int i) override { if (i != BUTTON || over) return; if (hold) { if (!holding) { holding = true; from = Now; V.buttons[0].look = Look::Chosen; } } else if (beat) { if (Now > 600 + 3.6 * beat) stop(Now - (600 + beat * 7)); } else if (Now > 400) stop(Now - target); }
	void onRelease() override { if (hold && holding && !over) stop(Now - from - target); } void frame(double) override { if (!hold && !beat && !over) V.digits = both(Now <= hide ? sec(downward ? target - Now : Now) : "?"); }
};
struct Bar : Play
{
	std::string mode; std::vector<int> T; int i = 0; double from = 0, goal = 50, v = 0; bool still = false; void start() override { mode = argOf(G->arg, "mode"); V.bar = true; V.buttons = { mode == "drop" ? item({ "Drop", "落とす" }) : item({ "Stop", "止める" }) }; next(); } int timeout() override { return mean(T, 3, 50); }
	void next() { from = Now; still = false; goal = mode == "drop" ? 50 : mode == "gauge" ? 100 : 20 + rnd(60); V.zoneFrom = mode == "gauge" ? 98.5 : goal - 6; V.zoneTo = mode == "gauge" ? 100 : goal + 6; V.out = Text(); V.info = S(i + 1) + " / 3"; }
	void stop() { if (still || Now - from < 150) return; still = true; const int d = std::min(100, roundOf(std::abs(v - goal))); T.push_back(d); V.out = { "Off by " + S(d), "ズレ " + S(d) }; after(900, [this] { if (++i < 3) next(); else end(mean(T, 3, 0)); }); } void onPress(int b) override { if (b == BUTTON) stop(); }
	void frame(double) override { if (still) return; const double s = (Now - from) / 1000; if (mode == "gauge") { v = std::min(130.0, 5 * s + 5.5 * s * s); if (v >= 130) stop(); } else { const double t = mode == "drop" ? 1.9 - i * 0.35 : 2.2 - i * 0.5, u = std::fmod(s / t * 2 + (mode == "zone" ? 0 : i * 0.7), 2.0); v = (u > 1 ? 2 - u : u) * 100; } V.needle = std::min(100.0, v); if (mode == "gauge" && !still) V.out = v > 100 ? Text("Over!", "こえた！") : Text(); }
};
struct Hunt : Play
{
	int r = 0, sum = 0, n = 0, x = 0; bool lock = false; void start() override { V.cols = 5; next(); } int timeout() override { return sum; }
	void next() { x = 1 + rnd(HUNT_MAX); n = 0; lock = false; V.ask = { "Number " + S(r + 1) + " of " + S(HUNT_ROUNDS) + ": 1 to " + S(HUNT_MAX), S(r + 1) + "問目：1〜" + S(HUNT_MAX) + "のどれ？" }; V.info = S(sum); V.cells.clear(); for (int i = 1; i <= HUNT_MAX; i++) V.cells.push_back(item(both(S(i)))); }
	void onPress(int i) override
	{
		if (lock || i < 0 || i >= HUNT_MAX || V.cells[i].look != Look::Normal) return; n++; const int g = i + 1; if (g == x || n == HUNT_TRIES) { lock = true; const int won = g == x ? huntPoints(n) : 0; sum += won; V.cells[i].look = won ? Look::Good : Look::Bad; V.ask = won ? both("+" + S(won)) : Text("It was " + S(x), "正解は" + S(x)); V.info = S(sum); after(1100, [this] { if (++r < HUNT_ROUNDS) next(); else end(sum); }); return; }
		const std::string t = " (" + S(n) + "/" + S(HUNT_TRIES) + ")"; V.ask = g < x ? Text("Higher" + t, "もっと上" + t) : Text("Lower" + t, "もっと下" + t); for (int k = 1; k <= HUNT_MAX; k++) if (g < x ? k <= g : k >= g) V.cells[k - 1].look = Look::Off;
	}
};
struct Shells : Play
{
	int r = 0, sum = 0, prize = 0; bool open = false; int slot[3] = { 0, 1, 2 }; double from[3] = { 2, 35, 68 }, began = 0, span = 0; static double X(int s) { return s == 0 ? 2 : s == 1 ? 35 : 68; } void start() override { V.arena = true; for (int k = 0; k < 3; k++) { Item c = item(Text(), "chest"); c.x = X(k); c.y = 35; c.w = 30; c.h = 30; V.actors.push_back(c); } V.info = "0"; next(); } int timeout() override { return sum; }
	void frame(double) override { const double u = span > 0 ? std::min(1.0, (Now - began) / span) : 1, e = u * u * (3 - 2 * u); for (int k = 0; k < 3; k++) V.actors[k].x = from[k] + (X(slot[k]) - from[k]) * e; } void lay(double ms) { for (int k = 0; k < 3; k++) from[k] = V.actors[k].x; began = Now; span = ms; }
	void next()
	{
		const int moves = 4 + r; const double ms = 520 - r * 75; open = false; prize = rnd(3); for (Item& c : V.actors) { c.look = Look::Normal; c.pic = "chest"; } V.actors[prize].look = Look::Lit; V.actors[prize].pic = "chest-gold"; V.ask = { "Look: here is the treasure", "よく見て！ここに宝物" };
		after(900, [this, moves, ms] { V.actors[prize].look = Look::Normal; V.actors[prize].pic = "chest"; V.ask = { "Keep your eyes on it", "目をはなさないで" }; for (int i = 0; i < moves; i++) after(350 + i * (ms + 40), [this, ms] { const int a = rnd(3), b = (a + 1 + rnd(2)) % 3; lay(ms); std::swap(slot[a], slot[b]); }); after(350 + moves * (ms + 40), [this] { open = true; V.ask = { "Where is it?", "宝物はどれ？" }; }); });
	}
	void onTouch(Touch t, double x, double) override { if (t != Touch::Down || !open) return; for (int k = 0; k < 3; k++) if (x >= V.actors[k].x && x <= V.actors[k].x + V.actors[k].w) { open = false; const bool ok = k == prize; if (ok) sum++; V.actors[k].look = ok ? Look::Good : Look::Bad; V.actors[prize].pic = "chest-gold"; V.info = S(sum); V.ask = ok ? both("+1") : Text("Not this one", "ざんねん"); after(1000, [this] { if (++r < 5) next(); else end(sum); }); return; } }
};
struct Race : Play
{
	int r = 0, sum = 0, bet = -1; bool open = false; std::vector<double> v, f; bool running = false; double from = 0; std::function<void()> then; void start() override { V.arena = true; static const char* const W[3] = { "turtle", "fox", "penguin" }; for (int i = 0; i < 3; i++) { Item a = item(Text(), W[i]); a.w = 14; a.h = 20; a.y = 8 + i * 32; V.actors.push_back(a); } V.info = "0"; next(); } int timeout() override { return sum; }
	void go(const std::vector<double>& speed, std::function<void()> f2) { f = speed; from = Now; running = true; then = std::move(f2); }
	void frame(double) override { if (!running) return; const double s = (Now - from) / 1900, top = *std::max_element(f.begin(), f.end()); for (int i = 0; i < 3; i++) V.actors[i].x = std::min(1.0, s * (f[i] / top)) * 86; if (s >= 1) { running = false; const std::function<void()> d = then; d(); } }
	void next() { v = racers(R); bet = -1; open = false; V.cells.clear(); V.ask = { "Race " + S(r + 1) + " of " + S(RACES) + ": trial run", "第" + S(r + 1) + "レース：練習の走り" }; go(v, [this] { after(250, [this] { for (Item& a : V.actors) a.x = 0; V.ask = { "Who wins the real race?", "本番で勝つのはだれ？" }; V.cols = 3; V.cells = { item({ "Turtle", "カメ" }, "turtle"), item({ "Fox", "キツネ" }, "fox"), item({ "Penguin", "ペンギン" }, "penguin") }; open = true; }); }); }
	void onPress(int i) override { if (!open || i < 0 || i > 2) return; open = false; bet = i; V.cells[i].look = Look::Chosen; V.ask = { "Go!", "スタート！" }; go(raceFinish(v, R), [this] { int place = 0; for (double x : f) if (x > f[bet]) place++; const int p = place == 0 ? RACE_FIRST : place == 1 ? RACE_SECOND : 0; sum += p; V.cells[bet].look = p ? Look::Good : Look::Bad; V.ask = both(S(place + 1) + ". +" + S(p)); V.info = S(sum); after(900, [this] { if (++r < RACES) next(); else end(sum); }); }); }
};
struct Boxes : Play
{
	int r = 0, k = 0, v = 0, sum = 0; bool busy = false; void start() override { V.cols = 3; V.buttons = { item({ "Next box", "次の箱" }), Item() }; V.info = "0"; next(); } int timeout() override { return sum; }
	void next() { k = 0; busy = false; V.cells.assign(3, item(both("?"), "box")); open(); } void open() { if (k) V.cells[k - 1].look = Look::Off; v = boxOf(R); V.cells[k] = item(both(S(v)), "box-open"); V.cells[k].look = Look::Lit; k++; V.ask = { "Box " + S(k) + " of " + S(BOX_OPEN) + ": " + S(v) + " points", S(k) + "箱目：" + S(v) + "点" }; V.buttons[1].label = { "Keep " + S(v), S(v) + "点をもらう" }; V.buttons[0].look = k == BOX_OPEN ? Look::Off : Look::Normal; }
	void onPress(int i) override { if (busy) return; if (i == BUTTON && k < BOX_OPEN) open(); else if (i == BUTTON + 1) { busy = true; sum += v; V.info = S(sum); V.ask = both("+" + S(v)); after(800, [this] { if (++r < BOX_ROUNDS) next(); else end(sum); }); } }
};
Play* build(Engine e)
{
	switch (e)
	{
	case Engine::RedLight: return new RedLight; case Engine::Signal: return new Signal; case Engine::Targets: return new Targets; case Engine::Quiz: return new Quiz; case Engine::Dodge: return new Dodge; case Engine::Order: return new OrderGame; case Engine::GoNoGo: return new GoNoGo; case Engine::Cells: return new Cells; case Engine::Changed: return new Changed;
	case Engine::Recall: return new Recall; case Engine::Sequence: return new Sequence; case Engine::Where: return new Where; case Engine::Slider: return new Slider; case Engine::Scramble: return new Scramble; case Engine::Picks: return new Picks; case Engine::Bomb: return new Bomb; case Engine::Dice: return new Dice; case Engine::Draw: return new Draw; case Engine::Pixel: return new Pixel;
	case Engine::Clock: return new Clock; case Engine::Bar: return new Bar; case Engine::Hunt: return new Hunt; case Engine::Shells: return new Shells; case Engine::Race: return new Race; case Engine::Boxes: return new Boxes;
	}
	return new Picks;
}
}
std::unique_ptr<Play> Play::make(int mini, Rand r, bool ja) { std::unique_ptr<Play> p(build(MINIS[mini].engine)); p->G = &MINIS[mini]; p->R = std::move(r); p->Ja = ja; p->start(); return p; }
int likeness(const Lines& ink, const Lines& model, bool freePlace)
{
	std::vector<P2> a = dotsOf(ink), b = dotsOf(model); if (a.size() < 6) return 0; if (freePlace) { fitDots(a); fitDots(b); } if (a.size() > 700) { const size_t k = (a.size() + 699) / 700; std::vector<P2> c; for (size_t i = 0; i < a.size(); i += k) c.push_back(a[i]); a = c; }
	const double d = (gapTo(a, b) + gapTo(b, a)) / 2; return std::max(0, std::min(100, roundOf(100 - (d - 1.5) / 15 * 100)));
}
}
