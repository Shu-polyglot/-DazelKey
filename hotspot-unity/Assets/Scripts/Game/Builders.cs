using System;
using UnityEngine;

namespace HotSpot.Game
{
/** Building parts that several places share: tiled temple roofs, trees, stone lanterns, houses */
public static class Builders
{
	static Color K(string s, float gloss = 0.06f) => Clay.Gloss(Kit.Hex(s), gloss);
	/**
	 * A Japanese roof over the matrix (x along the ridge, z to the front, y up from the eaves). a, b: half length and half depth at the eaves; high: to the ridge.
	 * Above the part "hip" it goes on as a gable (1 = no gable). top: how far up it goes (less than 1: a skirt around a taller wall). wall: half size of the walls below.
	 */
	public static void Roof(Clay c, Matrix4x4 m, float a, float b, float high, float hip, float top, Vector2 wall, Color tile, Color wood, Color plaster, float swing = 1)
	{
		float end = Mathf.Min(hip, top), gable = a - b * end + 0.9f; float Y(float t) => high * (0.6f * t + 0.4f * t * t); float Up(float s, float t) { float e = Mathf.Max(0, 1 - t / 0.55f), q = s * s; return swing * e * e * q * q; }
		Vector3 L(float s, float t, int z) { float half = t <= end ? a - b * t : gable; return m.MultiplyPoint3x4(new Vector3(s * half, Y(t) + Up(s, t), z * b * (1 - t))); } Vector3 S(float s, float t, int x) => m.MultiplyPoint3x4(new Vector3(x * (a - b * t), Y(t) + Up(s, t), s * b * (1 - t))); Vector3 Dir(float x, float y, float z) => m.MultiplyVector(new Vector3(x, y, z)); float one = Mathf.Sqrt(m.MultiplyVector(new Vector3(1, 0, 0)).sqrMagnitude);
		for (int z = -1; z <= 1; z += 2)
		{
			int o = z; c.Cloth(28, 8, (p, q) => L(p * 2 - 1, q * end, o), (p, q) => Dir(0, 1, o * 0.4f), tile, 3, (p, q) => (p * 2 - 1) * (a - b * q * end) * one); if (top > end) c.Cloth(20, 8, (p, q) => { float t = end + 0.0001f + q * (top - end - 0.0001f); return L(p * 2 - 1, t, o); }, (p, q) => Dir(0, 1, o * 0.6f), tile, 3, (p, q) => (p * 2 - 1) * gable * one);
			c.Cloth(16, 8, (p, q) => S(p * 2 - 1, q * end, o), (p, q) => Dir(o * 0.4f, 1, 0), tile, 3, (p, q) => (p * 2 - 1) * b * (1 - q * end) * one);
			/* edge of the eaves and the rafters below it */
			float thick = 0.42f; c.Cloth(28, 1, (p, q) => L(p * 2 - 1, 0, o) - Dir(0, thick * q, 0), (p, q) => Dir(0, 0, o), wood * 0.9f); c.Cloth(20, 1, (p, q) => S(p * 2 - 1, 0, o) - Dir(0, thick * q, 0), (p, q) => Dir(o, 0, 0), wood * 0.9f);
			c.Cloth(28, 3, (p, q) => Vector3.Lerp(L(p * 2 - 1, 0, o) - Dir(0, thick, 0), m.MultiplyPoint3x4(new Vector3((p * 2 - 1) * wall.x, 0.25f, o * wall.y)), q), (p, q) => Dir(0, -1, 0), wood, 7, (p, q) => (p * 2 - 1) * a * one); c.Cloth(20, 3, (p, q) => Vector3.Lerp(S(p * 2 - 1, 0, o) - Dir(0, thick, 0), m.MultiplyPoint3x4(new Vector3(o * wall.x, 0.25f, (p * 2 - 1) * wall.y)), q), (p, q) => Dir(0, -1, 0), wood, 7, (p, q) => (p * 2 - 1) * b * one);
			for (int s = -1; s <= 1; s += 2) { Vector3 was = L(s, 0, z); for (int i = 1; i <= 8; i++) { Vector3 now = L(s, end * i / 8 * 0.999f, z); c.Bar(was + Dir(0, 0.15f, 0), now + Dir(0, 0.15f, 0), 0.42f, tile * 0.82f, 0.5f); was = now; } if (top > end) { was = L(s * 0.96f, end + 0.001f, z); for (int i = 1; i <= 7; i++) { Vector3 now = L(s * 0.96f, end + 0.001f + (top - end - 0.001f) * i / 7, z); c.Bar(was + Dir(0, 0.15f, 0), now + Dir(0, 0.15f, 0), 0.42f, tile * 0.82f, 0.5f); was = now; } } }
			if (top > end) { float x = o * (gable - 1.1f); c.Cloth(12, 5, (p, q) => { float t = end + (1 - end) * q, w = b * (1 - t); return m.MultiplyPoint3x4(new Vector3(x, Y(t) - 0.15f, (p * 2 - 1) * w)); }, (p, q) => Dir(o, 0, 0), plaster); c.Box(m * Clay.Put(new Vector3(x + o * 0.1f, Y(end) + (high - Y(end)) * 0.42f, 0), new Vector3(0.25f, (high - Y(end)) * 0.8f, 0.45f)), wood); c.Box(m * Clay.Put(new Vector3(x + o * 0.1f, Y(end) + (high - Y(end)) * 0.28f, 0), new Vector3(0.25f, 0.45f, b * (1 - end) * 1.15f)), wood); }
		}
		if (top > 0.99f && top > end) { c.Box(m * Clay.Put(new Vector3(0, high + 0.35f, 0), new Vector3(gable * 2, 1.15f, 0.75f)), tile * 0.85f); c.Box(m * Clay.Put(new Vector3(0, high + 0.98f, 0), new Vector3(gable * 2 + 0.2f, 0.2f, 1)), tile * 0.7f); for (int s = -1; s <= 1; s += 2) { c.Box(m * Clay.Put(new Vector3(s * (gable + 0.1f), high + 0.75f, 0), new Vector3(0.55f, 1.9f, 1.25f)), tile * 0.75f, 0.55f); c.Box(m * Clay.Put(new Vector3(s * (gable - 0.5f), high + 1.55f, 0), new Vector3(1.1f, 0.3f, 0.4f), Quaternion.Euler(0, 0, s * 38)), tile * 0.8f); } }
	}
	/** Walls with round posts, beams, boarded doors below and plaster above. wide, deep: whole size. bays: on the front. open: bays from the middle that stay open */
	public static void Walls(Clay c, Matrix4x4 m, float wide, float deep, float high, int bays, float post, Color wood, Color door, Color plaster, int open = 0, float doors = 0.62f)
	{
		float inX = wide - post * 2, inZ = deep - post * 2; int deepBays = Mathf.Max(2, (int)(deep / (wide / bays) + 0.5f));
		for (int side = 0; side < 4; side++)
		{
			bool front = side % 2 == 0; int n = front ? bays : deepBays; float len = front ? wide : deep, off = (front ? inZ : inX) / 2; Matrix4x4 f = m * Clay.Put(Vector3.zero, Vector3.one, Kit.Turn(side * 90)); float bay = (len - post * 2) / n;
			for (int i = 0; i < n; i++)
			{
				float x = (i + 0.5f) * bay - len / 2 + post; bool hole = front && open > 0 && Mathf.Abs(i - (n - 1) / 2f) < open / 2f; if (!hole) { c.Of = new Vector2(6, 0.3f); c.Box(f * Clay.Put(new Vector3(x, high * doors / 2, off - 0.05f), new Vector3(bay, high * doors, 0.16f)), door); c.Of = default; c.Box(f * Clay.Put(new Vector3(x, high * doors * 0.5f, off + 0.06f), new Vector3(bay, 0.16f, 0.14f)), wood); c.Box(f * Clay.Put(new Vector3(x, high * doors * 0.5f, off + 0.06f), new Vector3(0.14f, high * doors, 0.14f)), wood); }
				c.Box(f * Clay.Put(new Vector3(x, high * (1 + doors) / 2, off - 0.05f), new Vector3(bay, high * (1 - doors), 0.16f)), plaster);
			}
			for (int i = 0; i <= n; i++) { float x = i * bay - len / 2 + post; c.Lathe(f * Clay.Put(new Vector3(x, 0, off), Vector3.one), 12, new[] { K("#b9b2a6"), K("#b9b2a6"), wood }, post * 1.5f, 0, post * 1.35f, 0.3f, post, 0.32f, post * 0.94f, high); for (int q = 0; q < 3; q++) c.Box(f * Clay.Put(new Vector3(x, high - 0.15f - q * 0.42f, off + 0.25f + (2 - q) * 0.28f), new Vector3(1.5f - q * 0.35f, 0.26f, 0.5f)), wood * (0.95f - q * 0.05f)); }
			c.Box(f * Clay.Put(new Vector3(0, high + 0.42f, off - 0.1f), new Vector3(len - post, 0.95f, 0.3f)), wood * 0.9f); c.Box(f * Clay.Put(new Vector3(0, high * doors + 0.12f, off + 0.1f), new Vector3(len - post, 0.36f, 0.3f)), wood); c.Box(f * Clay.Put(new Vector3(0, high - 1.35f, off + 0.1f), new Vector3(len - post, 0.3f, 0.26f)), wood); c.Box(f * Clay.Put(new Vector3(0, 0.15f, off), new Vector3(len, 0.3f, 0.4f)), wood * 0.8f);
		}
	}
	/** A railing from a to b */
	public static void Rail(Clay c, Vector3 a, Vector3 b, float high, Color k) { float l = Mathf.Sqrt((b - a).sqrMagnitude); int n = Mathf.Max(1, (int)(l / 1.9f)); for (int i = 0; i <= n; i++) { Vector3 p = Vector3.Lerp(a, b, (float)i / n); c.Box(p + Vector3.up * (high * 0.54f), new Vector3(0.16f, high * 1.08f, 0.16f), k); c.Ball(Clay.Put(p + Vector3.up * (high * 1.14f), Vector3.one * 0.22f), k, 6, 4); } foreach (float h in new[] { 0.35f, 0.66f, 0.96f }) c.Bar(a + Vector3.up * (high * h), b + Vector3.up * (high * h), 0.09f, k); }
	/** Small loose leaves or blossoms around a ball, so that its outline is soft; they take the light of the ball */
	static void Leaves(Clay c, Vector3 mid, float wide, float flat, Color k, Wood kind, System.Random r)
	{
		float R(float a, float b) => a + (float)r.NextDouble() * (b - a); int n = (int)Mathf.Clamp(wide * wide * 7, 16, 54); for (int i = 0; i < n; i++)
		{
			float y = R(-0.85f, 1), o = R(0, 6.2832f), q = Mathf.Sqrt(Mathf.Max(0, 1 - y * y)), s = R(0.13f, 0.27f) * (kind == Wood.Pine ? 1.25f : 1); Vector3 d = new Vector3(q * Mathf.Cos(o), y, q * Mathf.Sin(o)), at = mid + new Vector3(d.x, d.y * flat, d.z) * (wide * 0.5f * R(0.93f, 1.13f)), a = new Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).normalized * s, b = Vector3.Cross(a, new Vector3(R(-1, 1), R(-1, 1), R(-1, 1))).normalized * (s * 0.72f);
			c.Quad(at - a, at - b, at + a, at + b, d, k * R(0.9f, 1.16f));
		}
	}
	public enum Wood { Cherry, Round, Pine, Cedar }
	public static void Tree(Clay c, Vector3 at, float high, Wood kind, System.Random r, bool near = true)
	{
		float R(float a, float b) => a + (float)r.NextDouble() * (b - a); Color bark = K(kind == Wood.Cherry ? "#5b4540" : "#6a5040", 0), leaf = kind == Wood.Cherry ? K("#f7c3d3", 0) : kind == Wood.Round ? K("#4f8a3a", 0) : kind == Wood.Pine ? K("#3f6b3a", 0) : K("#3a6140", 0);
		void Puff(Vector3 p, float wide, float flat, float tone) { c.Of = new Vector2(4, R(0.1f, 9)); c.Ball(Clay.Put(p, new Vector3(wide, wide * flat, wide * R(0.88f, 1.1f)), Kit.Turn(R(0, 360))), leaf * (near ? tone * 0.94f : tone), near ? 8 : 6, near ? 5 : 4); if (near) Leaves(c, p, wide, flat, leaf * tone, kind, r); c.Of = default; }
		if (kind == Wood.Cedar) { c.Lathe(Clay.Put(at, Vector3.one), 7, new[] { bark }, high * 0.035f, 0, high * 0.012f, high * 0.9f); for (int i = 0; i < 9; i++) { float t = i / 8f, w = high * Mathf.Lerp(0.42f, 0.06f, t); for (int k = 0; k < (i < 6 ? 5 : 2); k++) { float o = k * 1.2566f + i * 0.7f, far = w * 0.34f * (i < 6 ? 1 : 0.3f); Puff(at + new Vector3(Mathf.Cos(o) * far, high * Mathf.Lerp(0.16f, 0.97f, t), Mathf.Sin(o) * far), w * 0.62f, 0.42f, R(0.85f, 1.1f)); } } return; }
		float fork = high * (kind == Wood.Pine ? 0.45f : 0.3f), thick = high * 0.035f; Vector3 lean = new Vector3(R(-0.06f, 0.06f), 0, R(-0.06f, 0.06f)) * high, top = at + Vector3.up * fork + lean; c.Lathe(Clay.Put(at, Vector3.one), 8, new[] { bark }, thick * 1.7f, -0.1f, thick * 1.05f, high * 0.06f); c.Bar(at + Vector3.up * (high * 0.03f), top, thick * 1.9f, bark);
		int arms = kind == Wood.Pine ? 6 : 7; for (int i = 0; i < arms; i++)
		{
			float o = i * 6.2832f / arms + R(-0.3f, 0.3f), reach = high * R(0.24f, 0.4f) * (kind == Wood.Cherry ? 1.15f : 0.9f); Vector3 tip = top + new Vector3(Mathf.Cos(o) * reach, high * R(0.16f, kind == Wood.Pine ? 0.42f : 0.4f), Mathf.Sin(o) * reach); c.Bar(top - lean * 0.2f, tip, thick * 0.75f, bark);
			if (kind == Wood.Pine) { Puff(tip, high * 0.34f, 0.3f, R(0.85f, 1.1f)); Puff(tip + new Vector3(R(-0.1f, 0.1f), 0.05f, R(-0.1f, 0.1f)) * high, high * 0.24f, 0.32f, R(0.95f, 1.2f)); } else for (int k = 0; k < (near ? 4 : 2); k++) Puff(tip + new Vector3(R(-0.13f, 0.13f), R(-0.07f, 0.13f), R(-0.13f, 0.13f)) * high, high * R(0.2f, 0.32f), R(0.66f, 0.85f), R(0.9f, 1.1f));
		}
		for (int k = 0; k < (kind == Wood.Pine ? 2 : near ? 7 : 4); k++) Puff(top + new Vector3(R(-0.16f, 0.16f), R(0.3f, 0.6f), R(-0.16f, 0.16f)) * high, high * R(0.24f, 0.36f), kind == Wood.Pine ? 0.32f : 0.75f, R(0.95f, 1.12f));
	}
	/** A stone lantern, 2.6 m */
	public static void Lantern(Clay c, Vector3 at, float k = 1)
	{
		Color s = K("#a9a69c"), d = K("#3d3a35"); Matrix4x4 m = Clay.Put(at, Vector3.one * k); c.Lathe(m, 6, new[] { s, s, s * 0.95f }, 0.62f, 0, 0.58f, 0.24f, 0.4f, 0.42f, 0.2f, 0.46f); c.Lathe(m, 12, new[] { s, s * 1.05f, s }, 0.2f, 0.44f, 0.17f, 0.95f, 0.22f, 1, 0.17f, 1.05f); c.Lathe(m, 12, new[] { s }, 0.17f, 1.05f, 0.19f, 1.42f); c.Lathe(m, 6, new[] { s, s }, 0.2f, 1.4f, 0.5f, 1.6f, 0.5f, 1.7f, 0, 1.7f);
		c.Box(m * Clay.Put(new Vector3(0, 1.9f, 0), new Vector3(0.42f, 0.42f, 0.42f)), d); for (int i = 0; i < 4; i++) c.Box(m * Clay.Put(new Vector3(i % 2 == 0 ? 0.24f : -0.24f, 1.9f, i < 2 ? 0.24f : -0.24f), new Vector3(0.13f, 0.44f, 0.13f)), s); c.Lathe(m, 6, new[] { s * 0.8f, s, s * 1.05f, s }, 0, 2.1f, 0.74f, 2.1f, 0.76f, 2.2f, 0.3f, 2.42f, 0.12f, 2.5f); c.Lathe(m, 10, new[] { s }, 0.1f, 2.48f, 0.15f, 2.58f, 0.1f, 2.7f, 0, 2.8f);
	}
	/** An office block with windows, a plinth and things on its roof */
	public static void House(Clay c, Vector3 at, Vector3 size, float turn, Color k, float bay, System.Random r)
	{
		Matrix4x4 m = Clay.Put(at, Vector3.one, Kit.Turn(turn)); c.Of = new Vector2(turn == 0 ? 2 : 0, bay); c.Box(m * Clay.Put(new Vector3(0, size.y / 2, 0), size), k); c.Of = default; c.Box(m * Clay.Put(new Vector3(0, size.y + 0.5f, 0), new Vector3(size.x + 0.5f, 1, size.z + 0.5f)), k * 0.9f); c.Box(m * Clay.Put(new Vector3(size.x * ((float)r.NextDouble() - 0.5f) * 0.4f, size.y + 2.5f, 0), new Vector3(size.x * 0.35f, 4, size.z * 0.4f)), k * 0.8f);
	}
}
}
