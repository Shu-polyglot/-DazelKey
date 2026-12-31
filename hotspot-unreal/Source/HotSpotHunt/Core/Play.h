#pragma once
#include "Chance.h"
#include <memory>

/* The 50 mini-games without a screen: an engine keeps a View, the screen draws it and reports touches. Time only moves in tick(). */
namespace hsh
{
enum class Look : uint8_t { Normal, Good, Bad, Lit, Chosen, Off, Hidden };
/** One thing on the table. x, y, w, h: 0 to 100 of the arena, only for actors. */
struct Item { Text label, note; /** name of a picture or #color */ std::string pic; Look look = Look::Normal; double x = 0, y = 0, w = 0, h = 0; };
struct View
{
	Text ask, out; /** color of the question, for COLOR PANIC */ std::string askColor; std::string info; /** big digits */ Text digits; /** the choices, in `cols` columns */ int cols = 1; std::vector<Item> cells;
	/** touch() reports positions in the arena */ bool arena = false; std::vector<Item> actors;
	/** big buttons under the table: press(BUTTON + i) */ std::vector<Item> buttons;
	bool slider = false; int min = 0, max = 100, value = 0; /** index in FLAGS, or -1 */ int flag = -1; /** drawing: 0 to 100 */ bool canvas = false; std::vector<std::vector<P2>> ink, model; bool inkHidden = false;
	/** a gauge from 0 to 100 */ bool bar = false; double needle = 0, zoneFrom = 0, zoneTo = 0;
};
class Play
{
public:
	static constexpr int BUTTON = 100; enum class Touch { Down, Move, Up };
	/** ja: letters of WORD SCRAMBLE in Japanese */ static std::unique_ptr<Play> make(int mini, Rand r, bool ja);
	virtual ~Play() {} const View& view() const { return V; } const MiniDef& def() const { return *G; }
	/** milliseconds */ void tick(double ms); void press(int i); void release(); void touch(Touch t, double x, double y); void slide(int v);
	bool done() const { return Over; } /** valid when done */ int score() const { return Raw; } double now() const { return Now; }
protected:
	View V; const MiniDef* G = nullptr; Rand R; bool Ja = false; double Now = 0;
	virtual void start() = 0; /** the result when the time is up */ virtual int timeout() = 0; virtual void onPress(int) {} virtual void onRelease() {} virtual void onTouch(Touch, double, double) {} virtual void onSlide(int) {} virtual void frame(double) {}
	void after(double ms, std::function<void()> f); void end(double raw); int rnd(int n) { return roll(R, n); }
private:
	struct Task { double at; int id; std::function<void()> f; }; std::vector<Task> Tasks; int Ids = 0; bool Over = false; int Raw = 0;
};
/** 0 to 100: how close a drawing is to the model */ int likeness(const std::vector<std::vector<P2>>& ink, const std::vector<std::vector<P2>>& model, bool freePlace = true);
}
