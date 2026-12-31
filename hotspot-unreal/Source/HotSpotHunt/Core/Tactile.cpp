#include "Tactile.h"
#include <algorithm>
#include <cmath>

namespace hsh
{
namespace { constexpr double START = 8, FAR_ENOUGH = 38, FAST = 550 /* px per second */, FLIGHT = 0.24; double lim(double v, double m) { return std::max(-m, std::min(m, v)); } }
void Tactile::Spring::step(double dt) { v += (-k * (x - to) - c * v) * dt; x += v * dt; }
bool Tactile::Spring::rest() const { return std::abs(x - to) < 0.05 && std::abs(v) < 1; }
void Tactile::stiff(bool on) { for (Spring* s : { &X, &Y }) { s->k = on ? 1100 : 230; s->c = on ? 58 : 17; } Turn.k = 190; Turn.c = 14; TiltX.k = TiltY.k = 170; TiltX.c = TiltY.c = 15; }
void Tactile::still() { for (Spring* s : { &X, &Y, &Turn, &TiltX, &TiltY }) s->x = s->v = s->to = 0; }
void Tactile::home() { Held = Down = false; for (Spring* s : { &X, &Y, &Turn, &TiltX, &TiltY }) s->to = 0; stiff(false); if (calm) still(); }
void Tactile::cancel() { if (Held) home(); Down = false; }
bool Tactile::resting() const { return !Held && Free <= 0 && X.rest() && Y.rest() && Turn.rest() && TiltX.rest() && TiltY.rest(); }
double Tactile::alpha() const { return Free > 0 ? std::min(1.0, Free / 0.13) : 1; }
void Tactile::down(double x, double y, double t, double cx, double cy, double w, double h) { if (Free > 0) return; Down = true; Held = false; X0 = x; Y0 = y; GX = x - cx; GY = y - cy; Size = std::max(40.0, (w * w + h * h) / 4); Trail.assign(1, { x, y, t }); VX = VY = 0; }
void Tactile::move(double x, double y, double t)
{
	if (!Down) return; const double dx = x - X0, dy = y - Y0; if (!Held) { if (std::hypot(dx, dy) < START) return; Held = true; stiff(true); }
	Trail.push_back({ x, y, t }); if (Trail.size() > 7) Trail.erase(Trail.begin()); const Dot &a = Trail.front(), &b = Trail.back(); const double d = std::max(0.008, b.t - a.t); VX = (b.x - a.x) / d; VY = (b.y - a.y) / d; X.to = dx; Y.to = dy;
	if (calm) { X.x = dx; Y.x = dy; return; } Turn.to = lim((GX * dy - GY * dx) / Size * 24 + VX * 0.004, 38); TiltX.to = lim(-VY * 0.015, 26); TiltY.to = lim(VX * 0.015, 26);
}
Tactile::End Tactile::up(double t)
{
	if (!Down) return End::Home; if (!Held) { Down = false; return End::Tap; }
	const double dx = X.to, dy = Y.to, s = std::hypot(VX, VY); const bool idle = Trail.empty() || t - Trail.back().t > 0.09, dir = way == Way::Any || (way == Way::Up ? VY < 0 && -VY > std::abs(VX) * 0.7 : std::abs(VX) > std::abs(VY));
	const bool quick = !idle && s > FAST && std::hypot(dx, dy) > FAR_ENOUGH && dx * VX + dy * VY > 0 && dir; home(); return quick ? End::Flick : End::Home;
}
void Tactile::fly() { if (calm) return; const double s = std::max(1.0, std::hypot(VX, VY)), k = std::max(1.0, 1100 / s); VX *= k; VY *= k; Free = FLIGHT; }
bool Tactile::tick(double dt, double now)
{
	dt = std::min(dt, 0.05); if (Free > 0) { X.x += VX * dt; Y.x += VY * dt; Turn.x += lim(Turn.x * 9, 520) * dt; Free -= dt; if (Free <= 0) { Free = 0; still(); return true; } return false; }
	if (Held && !Trail.empty() && now - Trail.back().t > 0.07) TiltX.to = TiltY.to = 0;
	for (; dt > 0; dt -= 1.0 / 120) for (Spring* s : { &X, &Y, &Turn, &TiltX, &TiltY }) s->step(std::min(dt, 1.0 / 120)); if (resting()) still(); return false;
}
}
