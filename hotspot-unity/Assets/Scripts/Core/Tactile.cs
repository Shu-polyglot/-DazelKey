using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
/** A card that hangs on damped springs: it follows the finger a little late, turns around the point where it was taken, leans into its speed and swings home.
    Lengths are pixels at a reference width (the caller scales), y grows downwards, time is in seconds. It knows nothing about the rules. */
public sealed class Tactile
{
	public enum Way { Up, Side, Any } /** Tap = not moved. Home = swings back, nothing happens. Flick = do what a tap does. */ public enum End { Tap, Home, Flick }
	public sealed class Spring { public double X, V, To, K = 230, C = 17; public void Step(double dt) { V += (-K * (X - To) - C * V) * dt; X += V * dt; } public bool Rest => Math.Abs(X - To) < 0.05 && Math.Abs(V) < 1; }
	const double Start = 8, FarEnough = 38, Fast = 550, Flight = 0.24; /** px, px, px per second, seconds */
	public Way Allowed = Way.Up; /** reduced motion */ public bool Calm; public readonly Spring X = new Spring(), Y = new Spring(), Turn = new Spring { K = 190, C = 14 }, TiltX = new Spring { K = 170, C = 15 }, TiltY = new Spring { K = 170, C = 15 };
	readonly List<(double X, double Y, double T)> trail = new List<(double, double, double)>(); readonly Spring[] all; bool down; double x0, y0, gx, gy, size = 1, vx, vy, free;
	public Tactile() { all = new[] { X, Y, Turn, TiltX, TiltY }; }
	public bool Held { get; private set; } public bool Flying => free > 0; public double Alpha => free > 0 ? Math.Min(1, free / 0.13) : 1; public bool Resting => !Held && free <= 0 && Array.TrueForAll(all, s => s.Rest);
	static double Lim(double v, double m) => Math.Max(-m, Math.Min(m, v)); static double Hypot(double a, double b) => Math.Sqrt(a * a + b * b);
	void Stiff(bool on) { X.K = Y.K = on ? 1100 : 230; X.C = Y.C = on ? 58 : 17; } void Still() { foreach (Spring s in all) s.X = s.V = s.To = 0; } void Home() { Held = down = false; foreach (Spring s in all) s.To = 0; Stiff(false); if (Calm) Still(); } public void Cancel() { if (Held) Home(); down = false; }
	/** cx, cy: middle of the card; w, h: its size */
	public void Down(double x, double y, double t, double cx, double cy, double w, double h) { if (free > 0) return; down = true; Held = false; x0 = x; y0 = y; gx = x - cx; gy = y - cy; size = Math.Max(40, (w * w + h * h) / 4); trail.Clear(); trail.Add((x, y, t)); vx = vy = 0; }
	public void Move(double x, double y, double t)
	{
		if (!down) return; double dx = x - x0, dy = y - y0; if (!Held) { if (Hypot(dx, dy) < Start) return; Held = true; Stiff(true); } trail.Add((x, y, t)); if (trail.Count > 7) trail.RemoveAt(0);
		var a = trail[0]; var b = trail[trail.Count - 1]; double d = Math.Max(0.008, b.T - a.T); vx = (b.X - a.X) / d; vy = (b.Y - a.Y) / d; X.To = dx; Y.To = dy; if (Calm) { X.X = dx; Y.X = dy; return; } Turn.To = Lim((gx * dy - gy * dx) / size * 24 + vx * 0.004, 38); TiltX.To = Lim(-vy * 0.015, 26); TiltY.To = Lim(vx * 0.015, 26);
	}
	public End Up(double t)
	{
		if (!down) return End.Home; if (!Held) { down = false; return End.Tap; } double dx = X.To, dy = Y.To, s = Hypot(vx, vy); bool idle = trail.Count == 0 || t - trail[trail.Count - 1].T > 0.09, dir = Allowed == Way.Any || (Allowed == Way.Up ? vy < 0 && -vy > Math.Abs(vx) * 0.7 : Math.Abs(vx) > Math.Abs(vy)), quick = !idle && s > Fast && Hypot(dx, dy) > FarEnough && dx * vx + dy * vy > 0 && dir; Home(); return quick ? End.Flick : End.Home;
	}
	/** The caller accepted the flick: the card flies on */
	public void Fly() { if (Calm) return; double k = Math.Max(1, 1100 / Math.Max(1, Hypot(vx, vy))); vx *= k; vy *= k; free = Flight; }
	/** true = the flight is over */
	public bool Tick(double dt, double now)
	{
		dt = Math.Min(dt, 0.05); if (free > 0) { X.X += vx * dt; Y.X += vy * dt; Turn.X += Lim(Turn.X * 9, 520) * dt; free -= dt; if (free > 0) return false; free = 0; Still(); return true; }
		if (Held && trail.Count > 0 && now - trail[trail.Count - 1].T > 0.07) TiltX.To = TiltY.To = 0; for (; dt > 0; dt -= 1.0 / 120) foreach (Spring s in all) s.Step(Math.Min(dt, 1.0 / 120)); if (Resting) Still(); return false;
	}
}
}
