#pragma once
#include <vector>

namespace hsh
{
/** A card that hangs on damped springs: it follows the finger a little late, turns around the point where it was taken, leans into its speed and swings home.
    Lengths are pixels at a reference width (the caller scales), y grows downwards, time is in seconds. It knows nothing about the rules. */
class Tactile
{
public:
	enum class Way { Up, Side, Any }; enum class End { /** not moved: this is a tap */ Tap, /** swings home, nothing happens */ Home, /** a flick: do what a tap does */ Flick };
	struct Spring { double x = 0, v = 0, to = 0, k = 230, c = 17; void step(double dt); bool rest() const; };
	Way way = Way::Up; /** reduced motion */ bool calm = false; Spring X, Y, Turn, TiltX, TiltY;
	/** cx, cy: middle of the card; w, h: its size */
	void down(double x, double y, double t, double cx, double cy, double w, double h); void move(double x, double y, double t); End up(double t); void cancel();
	/** The caller accepted the flick: the card flies on */ void fly(); /** true = the flight is over */ bool tick(double dt, double now);
	bool held() const { return Held; } bool flying() const { return Free > 0; } bool resting() const; /** 1 to 0 at the end of a flight */ double alpha() const;
private:
	struct Dot { double x, y, t; }; std::vector<Dot> Trail; bool Down = false, Held = false; double X0 = 0, Y0 = 0, GX = 0, GY = 0, Size = 1, VX = 0, VY = 0, Free = 0; void home(); void stiff(bool on); void still();
};
}
