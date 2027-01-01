using System;
using UnityEngine;

namespace HotSpot.Game
{
/**
 * Tokyo, Shiba Park: the court of the temple Zojoji with Tokyo Tower behind it, in cherry blossom time, a morning about half past nine.
 * The middle of the great hall is zero. The tower stands 270 m west and 122 m north of it, the great gate 190 m east: as on the real map. Heights: tower 333 m, gate 21 m.
 * Own, simplified forms made in code; no photograph, no scan, no writing.
 */
public sealed class Tokyo : Scene
{
	static Color K(string s, float gloss = 0.06f) => Clay.Gloss(Kit.Hex(s), gloss); readonly System.Random r = new System.Random(11); float R(float a, float b) => a + (float)r.NextDouble() * (b - a);
	protected override void Make()
	{
		Start = new Vector3(99, 1.65f, -9); Yaw = 279; Pitch = 15; Mid = new Vector3(88, 8, 0); Half = 122; Petals = 130; float az = 128 * Mathf.Deg2Rad, el = 47 * Mathf.Deg2Rad; Sun = new Vector3(Mathf.Sin(az) * Mathf.Cos(el), Mathf.Sin(el), Mathf.Cos(az) * Mathf.Cos(el));
		Ground(); Hall(); SideHall(); Gate(); Court(); Tower(); City();
	}
	void Plate(float x0, float x1, float z0, float z1, float y, Color k, int kind, Clay on = null) { on = on ?? C; on.Of = new Vector2(kind, 1); on.Quad(new Vector3(x0, y, z0), new Vector3(x1, y, z0), new Vector3(x1, y, z1), new Vector3(x0, y, z1), Vector3.up, k); on.Of = default; }
	void Ground()
	{
		Plate(-1500, 1500, -1500, 1500, -0.35f, K("#a9aaa6", 0), 8, Far); Plate(-420, 205, -160, 260, -0.12f, K("#7f9a58", 0), 5); Plate(-40, 205, -62, 78, -0.02f, K("#8f9f63", 0), 5); Plate(26, 132, -47, 47, 0.06f, K("#c6bcac", 0.05f), 1); Plate(132, 196, -8, 8, 0.06f, K("#c2b8a8", 0.05f), 1); Plate(208, 232, -220, 220, 0, K("#6d6f72", 0), 8);
		Plate(28, 190, -3.2f, 3.2f, 0.09f, K("#d3c9b8", 0.08f), 1); foreach (float z in new[] { -47.3f, 47.3f }) C.Box(new Vector3(79, 0.1f, z), new Vector3(106.6f, 0.34f, 0.5f), K("#bdb5a7")); foreach (float z in new[] { -8.3f, 8.3f }) C.Box(new Vector3(164, 0.1f, z), new Vector3(64, 0.34f, 0.5f), K("#bdb5a7"));
		Open.Add(new Vector4(35, 131, -45, 45)); Open.Add(new Vector4(125, 176, -7, 7));
	}
	static readonly Quaternion East = Quaternion.Euler(0, 90, 0);
	void Hall()
	{
		Color wood = K("#855a43"), door = K("#704935"), plaster = K("#f1eadc"), tile = K("#66706f", 0.16f), stone = K("#c9c2b5"); Matrix4x4 m = Clay.Put(Vector3.zero, Vector3.one, East); const float Base = 3;
		C.Of = new Vector2(1, 1); C.Box(new Vector3(0, Base / 2, 0), new Vector3(52, Base, 50), stone); C.Of = default; C.Box(new Vector3(0, Base + 0.06f, 0), new Vector3(52.8f, 0.3f, 50.8f), stone * 1.05f); C.Box(new Vector3(0, 0.15f, 0), new Vector3(53, 0.5f, 51), stone * 0.85f);
		for (int i = 0; i < 16; i++) { float h = Base * (i + 1) / 17; C.Box(new Vector3(26 + (16 - i) * 0.36f / 2 + 0.2f, h / 2, 0), new Vector3((16 - i) * 0.36f, h, 21), stone * (i % 2 == 0 ? 1.02f : 0.96f)); } foreach (float z in new[] { -10.9f, -3.6f, 3.6f, 10.9f }) { Vector3 a = new Vector3(32.1f, 0.2f, z), b = new Vector3(26.3f, Base + 0.1f, z); if (Mathf.Abs(z) > 10) { C.Bar(a + Vector3.up * 0.25f, b + Vector3.up * 0.25f, 0.7f, stone, 0.9f); } C.Bar(a + Vector3.up, b + Vector3.up, 0.1f, K("#b99a55", 0.5f)); for (int i = 0; i <= 4; i++) { Vector3 p = Vector3.Lerp(a, b, i / 4f); C.Bar(p, p + Vector3.up, 0.08f, K("#b99a55", 0.5f)); } }
		Color rail = K("#8a5a42"); foreach (float s in new[] { -1f, 1f }) { Builders.Rail(C, new Vector3(25.7f, Base + 0.2f, s * 11.6f), new Vector3(25.7f, Base + 0.2f, s * 24.6f), 1.1f, rail); Builders.Rail(C, new Vector3(25.7f, Base + 0.2f, s * 24.6f), new Vector3(-25, Base + 0.2f, s * 24.6f), 1.1f, rail); }
		Matrix4x4 low = m * Clay.Put(new Vector3(0, Base + 0.2f, 0), Vector3.one); Builders.Walls(C, low, 43, 42, 8, 9, 0.46f, wood, door, plaster, 3); C.Box(new Vector3(8, Base + 4, 0), new Vector3(20, 7.6f, 14), K("#2a1c17", 0)); Inside(Base + 0.2f);
		Builders.Roof(C, m * Clay.Put(new Vector3(0, Base + 8.3f, 0), Vector3.one), 27.5f, 27, 14.2f, 1, 0.34f, new Vector2(21.5f, 21), tile, wood, plaster, 1.1f);
		Matrix4x4 up = m * Clay.Put(new Vector3(0, Base + 11.2f, 0), Vector3.one); Builders.Walls(C, up, 36, 35, 4.4f, 9, 0.4f, wood, plaster, plaster, 0, 0.5f); Builders.Roof(C, m * Clay.Put(new Vector3(0, Base + 15.6f, 0), Vector3.one), 25.5f, 24.5f, 12.5f, 0.42f, 1, new Vector2(18, 17.5f), tile, wood, plaster, 1.5f);
	}
	/** What one sees through the open doors: gold in the dark */
	void Inside(float y) { Color gold = K("#d9a63a", 0.7f); for (int i = -1; i <= 1; i++) { Vector3 p = new Vector3(18.3f, y + 2.1f, i * 4.3f); C.Box(p - Vector3.up * 1.3f, new Vector3(0.5f, 1.2f, 3), K("#7c2f22", 0.3f)); C.Lathe(Clay.Put(p - Vector3.up * 0.6f, Vector3.one * (i == 0 ? 1.25f : 0.9f)), 14, new[] { gold }, 0.9f, 0, 0.7f, 0.3f, 0.75f, 0.5f, 0.42f, 1.3f, 0.2f, 1.5f); C.Ball(Clay.Put(p + Vector3.up * (i == 0 ? 1.6f : 1), Vector3.one * (i == 0 ? 0.75f : 0.55f)), gold, 12, 8); } foreach (float z in new[] { -6f, -2.2f, 2.2f, 6f }) C.Lathe(Clay.Put(new Vector3(19.4f, y + 5.2f, z), Vector3.one), 10, new[] { gold }, 0.1f, -0.5f, 0.45f, -0.3f, 0.5f, 0.1f, 0.15f, 0.5f, 0.03f, 1.8f); }
	void SideHall()
	{
		Color dark = K("#3b2b25"), tile = K("#5e6867", 0.16f), plaster = K("#efe6d4"); Matrix4x4 m = Clay.Put(new Vector3(6, 0, 47), Vector3.one, East); C.Box(new Vector3(6, 0.7f, 47), new Vector3(27, 1.4f, 23), K("#c4bdb0")); for (int i = 0; i < 5; i++) C.Box(new Vector3(20.3f + i * 0.4f, (1.4f - i * 0.28f) / 2, 47), new Vector3(0.45f, 1.4f - i * 0.28f, 7), K("#cfc8bb"));
		Builders.Walls(C, m * Clay.Put(new Vector3(0, 1.4f, 0), Vector3.one), 20, 23, 5.6f, 5, 0.34f, dark, K("#4b322a"), plaster, 1); C.Box(new Vector3(9, 4, 47), new Vector3(10, 5, 7), K("#1f1714", 0)); Builders.Roof(C, m * Clay.Put(new Vector3(0, 7.2f, 0), Vector3.one), 13.6f, 14.8f, 8.2f, 0.45f, 1, new Vector2(10, 11.5f), tile, dark, plaster, 0.9f); Shut.Add(new Vector4(-40, 30, -60, 60));
		/* long low office wing on the south side */
		C.Of = new Vector2(2, 2.6f); C.Box(new Vector3(0, 4.4f, -46), new Vector3(34, 8.8f, 14), K("#e5ddcd")); C.Of = default; Builders.Roof(C, Clay.Put(new Vector3(0, 8.8f, -46), Vector3.one), 19, 9, 4.2f, 0.4f, 1, new Vector2(17, 7), tile, dark, plaster, 0.5f);
	}
	void Gate()
	{
		Color red = K("#a63a2a", 0.1f), door = K("#8d3024"), plaster = K("#eee3d0"), tile = K("#5d6664", 0.16f), green = K("#4d7a5f"); Vector3 at = new Vector3(190, 0, 0); Matrix4x4 m = Clay.Put(at, Vector3.one, East); C.Box(at + Vector3.up * 0.4f, new Vector3(16, 0.8f, 25), K("#beb6a8"));
		/* ground floor: posts, three ways through */
		for (int i = 0; i < 6; i++) for (int k = 0; k < 3; k++) { float z = (i - 2.5f) * 4, x = (k - 1) * 5; C.Lathe(m * Clay.Put(new Vector3(z, 0.8f, x), Vector3.one), 14, new[] { K("#b9b2a6"), red }, 0.72f, 0, 0.66f, 0.35f, 0.48f, 0.37f, 0.46f, 7); }
		foreach (float z in new[] { -8f, 8f }) { C.Of = new Vector2(6, 0.35f); C.Box(at + new Vector3(0, 4.2f, z), new Vector3(9.4f, 6.8f, 3.7f), door); C.Of = default; C.Box(at + new Vector3(0, 7.1f, z), new Vector3(9.8f, 0.5f, 4), red); } for (int k = -1; k <= 1; k++) { C.Box(at + new Vector3(k * 5, 7.4f, 0), new Vector3(0.5f, 0.8f, 21), red); C.Box(at + new Vector3(k * 5, 6.2f, 0), new Vector3(0.35f, 0.4f, 21), red); } C.Box(at + new Vector3(0, 7.9f, 0), new Vector3(11, 0.3f, 21), red * 0.8f);
		for (int i = 0; i < 11; i++) foreach (float s in new[] { -1f, 1f }) for (int q = 0; q < 3; q++) C.Box(at + new Vector3(s * (5.5f + q * 0.45f), 7.6f + q * 0.38f, (i - 5) * 2), new Vector3(0.7f, 0.26f, 1.3f - q * 0.25f), q == 1 ? green : red);
		Builders.Roof(C, m * Clay.Put(new Vector3(0, 8.8f, 0), Vector3.one), 14, 9.2f, 6.5f, 1, 0.38f, new Vector2(10.5f, 5.5f), tile, red, plaster, 0.9f);
		/* balcony and upper floor */
		C.Box(at + Vector3.up * 11.3f, new Vector3(12.4f, 0.35f, 22.4f), red * 0.9f); foreach (float s in new[] { -1f, 1f }) { Builders.Rail(C, at + new Vector3(s * 6, 11.5f, -11), at + new Vector3(s * 6, 11.5f, 11), 1, red); Builders.Rail(C, at + new Vector3(-6, 11.5f, s * 11), at + new Vector3(6, 11.5f, s * 11), 1, red); } Builders.Walls(C, m * Clay.Put(new Vector3(0, 11.4f, 0), Vector3.one), 20, 9.6f, 4, 5, 0.34f, red, door, plaster, 0, 0.66f); Builders.Roof(C, m * Clay.Put(new Vector3(0, 15.2f, 0), Vector3.one), 14.3f, 9.6f, 6.4f, 0.42f, 1, new Vector2(10, 4.8f), tile, red, plaster, 1.2f);
		foreach (float s in new[] { -1f, 1f }) { C.Box(new Vector3(194, 1.5f, s * 43), new Vector3(0.9f, 3, 60), plaster); C.Box(new Vector3(194, 3.15f, s * 43), new Vector3(1.8f, 0.3f, 60.4f), tile); }
	}
	void Court()
	{
		/* the great incense burner before the steps */
		Color bronze = K("#4d5a4c", 0.5f); Vector3 b = new Vector3(44, 0.06f, 0); C.Lathe(Clay.Put(b, Vector3.one), 20, new[] { K("#b4ada0"), K("#c3bcae"), K("#b4ada0") }, 1.9f, 0, 1.9f, 0.3f, 1.5f, 0.3f, 1.5f, 0.6f, 0, 0.6f); for (int i = 0; i < 3; i++) { float o = i * 2.0944f + 0.5f; C.Bar(b + new Vector3(Mathf.Cos(o) * 0.95f, 0.55f, Mathf.Sin(o) * 0.95f), b + new Vector3(Mathf.Cos(o) * 0.75f, 1.2f, Mathf.Sin(o) * 0.75f), 0.3f, bronze); }
		C.Lathe(Clay.Put(b + Vector3.up * 1.05f, Vector3.one), 24, new[] { bronze, bronze, bronze * 1.15f, bronze, K("#8d8a82") }, 0.5f, 0, 1.1f, 0.3f, 1.25f, 0.8f, 1.05f, 1.15f, 1.35f, 1.3f, 1.35f, 1.42f, 1.15f, 1.42f, 1.1f, 1.25f, 0, 1.25f); foreach (float s in new[] { -1f, 1f }) { C.Bar(b + new Vector3(0, 2.2f, s * 1.25f), b + new Vector3(0, 3, s * 1.5f), 0.16f, bronze); C.Bar(b + new Vector3(0, 3, s * 1.5f), b + new Vector3(0, 3, s * 1.05f), 0.16f, bronze); } Shut.Add(new Vector4(42, 46, -2, 2));
		foreach (float s in new[] { -1f, 1f }) { for (int i = 0; i < 4; i++) { Vector3 p = new Vector3(52 + i * 21, 0.06f, s * 17); Builders.Lantern(C, p, 1.05f); Shut.Add(new Vector4(p.x - 0.5f, p.x + 0.5f, p.z - 0.5f, p.z + 0.5f)); } for (int i = 0; i < 5; i++) Builders.Lantern(C, new Vector3(138 + i * 10, 0, s * 10.5f), 0.92f); Builders.Lantern(C, new Vector3(36, 0.06f, s * 14.5f), 1.45f); Shut.Add(new Vector4(35, 37, s * 14.5f - 1, s * 14.5f + 1)); }
		/* beds with cherry trees along the court, hedges, pines */
		(float X, float Z, float H)[] cherry = { (60, 31, 10), (78, 34, 11.5f), (95, 30, 9.5f), (112, 34, 11), (58, -32, 11), (76, -35, 10), (92, -31, 11.5f), (112, -34, 10), (141, 17, 9.5f), (156, 18, 10.5f), (172, 17, 9), (141, -17, 10), (157, -18, 9.5f), (173, -17, 10.5f), (42, 36, 8.5f), (41, -37, 9) };
		foreach (var t in cherry) { Vector3 p = new Vector3(t.X, 0, t.Z); if (t.X < 130) { C.Lathe(Clay.Put(p, Vector3.one), 22, new[] { K("#b7afa1"), K("#c5bdaf"), K("#b7afa1"), K("#7f8f55", 0) }, 2.5f, 0, 2.5f, 0.5f, 2.15f, 0.5f, 2.15f, 0.4f, 0, 0.4f); Shut.Add(new Vector4(p.x - 2.2f, p.x + 2.2f, p.z - 2.2f, p.z + 2.2f)); } Builders.Tree(C, p + Vector3.up * 0.3f, t.H, Builders.Wood.Cherry, r); for (int i = 0; i < 26; i++) { float o = R(0, 6.28f), d = R(1, 5.5f); Vector3 q = new Vector3(t.X + Mathf.Cos(o) * d, 0.1f, t.Z + Mathf.Sin(o) * d); if (t.X < 130 && d < 2.6f) q.y = 0.45f; C.Quad(q + new Vector3(0.05f, 0, 0), q + new Vector3(0, 0, 0.04f), q - new Vector3(0.05f, 0, 0), q - new Vector3(0, 0, 0.04f), Vector3.up, K("#f6cbd8", 0)); } }
		foreach (float s in new[] { -1f, 1f }) for (int i = 0; i < 9; i++) { C.Of = new Vector2(4, 1 + i); C.Box(Clay.Put(new Vector3(37 + i * 11.6f, 0.62f, s * 49.4f), new Vector3(10.6f, 1.25f, 1.7f)), K(i % 2 == 0 ? "#4f7f3c" : "#578a42", 0), 0.97f); C.Of = default; }
		for (int i = 0; i < 9; i++) foreach (float s in new[] { -1f, 1f }) { float x = 40 + i * 17 + R(-3, 3); Builders.Tree(C, new Vector3(x, 0, s * R(55, 60)), R(11, 17), i % 3 == 0 ? Builders.Wood.Pine : Builders.Wood.Round, r); } Builders.Tree(C, new Vector3(168, 0, 30), 21, Builders.Wood.Cedar, r); Builders.Tree(C, new Vector3(128, 0, -52), 19, Builders.Wood.Cedar, r);
		/* benches, lamps */
		foreach (float s in new[] { -1f, 1f }) { for (int i = 0; i < 4; i++) { Vector3 p = new Vector3(68 + i * 17, 0.06f, s * 42.5f); C.Box(p + Vector3.up * 0.46f, new Vector3(2, 0.09f, 0.5f), K("#a8734a")); foreach (float e in new[] { -0.75f, 0.75f }) C.Box(p + new Vector3(e, 0.22f, 0), new Vector3(0.14f, 0.44f, 0.42f), K("#8d8a84")); Shut.Add(new Vector4(p.x - 1, p.x + 1, p.z - 0.3f, p.z + 0.3f)); } for (int i = 0; i < 3; i++) { Vector3 p = new Vector3(66 + i * 28, 0.06f, s * 24); C.Lathe(Clay.Put(p, Vector3.one), 8, new[] { K("#35403f", 0.3f) }, 0.16f, 0, 0.09f, 0.5f, 0.07f, 3.6f); C.Lathe(Clay.Put(p + Vector3.up * 3.6f, Vector3.one), 8, new[] { K("#35403f", 0.3f), K("#fff6dc", 0.3f), K("#35403f", 0.3f) }, 0.1f, 0, 0.24f, 0.12f, 0.3f, 0.6f, 0, 0.82f); Shut.Add(new Vector4(p.x - 0.2f, p.x + 0.2f, p.z - 0.2f, p.z + 0.2f)); } }
		/* bell tower by the gate */
		Vector3 t0 = new Vector3(150, 0, 34); Color wood = K("#6b4938"); C.Box(Clay.Put(t0 + Vector3.up * 0.9f, new Vector3(9, 1.8f, 9)), K("#b8b0a2"), 0.88f); for (int i = 0; i < 4; i++) { Vector3 o = new Vector3(i % 2 == 0 ? 2.8f : -2.8f, 0, i < 2 ? 2.8f : -2.8f); C.Bar(t0 + o + Vector3.up * 1.8f, t0 + o * 0.86f + Vector3.up * 7, 0.5f, wood); } foreach (float s in new[] { -1f, 1f }) { C.Box(t0 + new Vector3(s * 2.45f, 6.5f, 0), new Vector3(0.35f, 0.5f, 6), wood); C.Box(t0 + new Vector3(0, 6.5f, s * 2.45f), new Vector3(6, 0.5f, 0.35f), wood); } C.Box(t0 + Vector3.up * 6.7f, new Vector3(0.5f, 0.5f, 5), wood); C.Lathe(Clay.Put(t0 + Vector3.up * 3.1f, Vector3.one), 20, new[] { bronze }, 0.95f, 0, 0.98f, 0.25f, 0.88f, 0.5f, 0.82f, 2, 0.6f, 2.6f, 0, 2.85f); C.Bar(t0 + Vector3.up * 5.9f, t0 + Vector3.up * 6.6f, 0.16f, bronze); Builders.Roof(C, Clay.Put(t0 + Vector3.up * 7.2f, Vector3.one), 5.4f, 5.2f, 3.6f, 0.45f, 1, new Vector2(2.6f, 2.6f), K("#5d6664", 0.16f), wood, K("#eee3d0"), 0.6f);
	}
	/** Seven bands of orange and white, four lattice legs, two decks, the mast */
	void Tower()
	{
		Vector3 o = new Vector3(-270, 0, 122); Color red = K("#e8502a", 0.12f), white = K("#f6f1ea", 0.12f); Color Band(float h) => (int)(h / 47.6f) % 2 == 0 ? red : white; float W(float h) => 41 * Mathf.Exp(-h / 92) + 0.55f; Vector3 P(float x, float z, float h) => o + new Vector3(x, h, z);
		Vector3 Side(int s, float along, float off, float h) => s == 0 ? P(along, off, h) : s == 1 ? P(off, -along, h) : s == 2 ? P(-along, -off, h) : P(-off, along, h);
		float[] low = { 0, 10, 20, 31, 42, 53, 64 }; float Leg(float h) => Mathf.Lerp(13.5f, 9.5f, h / 64);
		for (int i = 0; i + 1 < low.Length; i++)
		{
			float a = low[i], b = low[i + 1]; Color k = Band((a + b) / 2); for (int sx = -1; sx <= 1; sx += 2) for (int sz = -1; sz <= 1; sz += 2)
			{
				Vector3 Q(int c, float h) { float w = W(h), l = Leg(h); return P(sx * (c == 0 || c == 3 ? w : Mathf.Max(0, w - l)), sz * (c < 2 ? w : Mathf.Max(0, w - l)), h); }
				for (int c = 0; c < 4; c++) { int d = (c + 1) % 4; Far.Bar(Q(c, a), Q(c, b), c == 0 ? 1.7f : 1.2f, k); Far.Bar(Q(c, b), Q(d, b), 0.7f, k); Far.Bar(Q(c, a), Q(d, b), 0.55f, k); Far.Bar(Q(d, a), Q(c, b), 0.55f, k); } if (i == 0) Far.Box(P(sx * (W(0) - 6.5f), sz * (W(0) - 6.5f), 1.5f), new Vector3(18, 4, 18), K("#b9b7b0"));
			}
		}
		for (int s = 0; s < 4; s++) { Vector3 was = default; for (int i = 0; i <= 14; i++) { float t = i / 14f * 2 - 1, h = 64 - 30 * t * t, span = Mathf.Max(0, W(h) - Leg(h)); Vector3 now = Side(s, t * (W(34) - Leg(34)), W(h) - 0.4f, h); if (i > 0) Far.Bar(was, now, 1.1f, Band(h)); if (i > 0 && i < 14) Far.Bar(now, Side(s, t * (W(34) - Leg(34)) * 0.72f, W(66), 66), 0.45f, Band(h)); was = now; } Far.Bar(Side(s, -W(65), W(65), 65), Side(s, W(65), W(65), 65), 1.3f, white); }
		float at = 64; while (at < 243) { float next = Mathf.Min(243, at + Mathf.Max(4.2f, W(at) * 1.05f)), a = W(at), b = W(next); Color k = Band((at + next) / 2); float thick = Mathf.Lerp(1.3f, 0.6f, (at - 64) / 180); for (int s = 0; s < 4; s++) { Far.Bar(Side(s, a, a, at), Side(s, b, b, next), thick, k); Far.Bar(Side(s, -b, b, next), Side(s, b, b, next), thick * 0.6f, k); Far.Bar(Side(s, -a, a, at), Side(s, b, b, next), thick * 0.5f, k); Far.Bar(Side(s, a, a, at), Side(s, -b, b, next), thick * 0.5f, k); if (at < 140) Far.Bar(Side(s, 0, a, at), Side(s, 0, b, next), thick * 0.5f, k); } Far.Box(P(0, 0, (at + next) / 2), new Vector3(2.6f, next - at, 2.6f), K("#d8d3ca")); at = next; }
		/* building between the legs, main deck, top deck, mast */
		Far.Of = new Vector2(2, 3.2f); Far.Box(P(0, 0, 11), new Vector3(46, 22, 46), K("#d9d4ca")); Far.Of = default;
		Far.Box(P(0, 0, 143.5f), new Vector3(25, 2, 25), K("#cfcac0")); Far.Of = new Vector2(2, 1.9f); Far.Box(P(0, 0, 148.5f), new Vector3(29, 8, 29), white); Far.Of = default; Far.Box(P(0, 0, 153), new Vector3(30, 1.2f, 30), white); Far.Box(P(0, 0, 155), new Vector3(20, 3, 20), K("#dcd8d0")); Far.Box(P(0, 0, 148.6f), new Vector3(29.6f, 0.9f, 29.6f), red);
		Far.Lathe(Clay.Put(P(0, 0, 243), Vector3.one), 16, new[] { K("#cfcac0"), K("#3c5060", 0.7f), white, K("#dcd8d0") }, 4, 0, 7.6f, 2.5f, 8.1f, 6, 7.2f, 7.8f, 3, 10.5f); for (float h = 253; h < 318; h += 6.5f) { float e = Mathf.Lerp(1.5f, 0.5f, (h - 253) / 65); Far.Bar(P(0, 0, h), P(0, 0, h + 6.5f), e * 1.5f, Band(h + 3)); for (int s = 0; s < 4; s++) Far.Bar(Side(s, e * 1.5f, e * 1.5f, h), Side(s, e * 1.4f, e * 1.4f, h + 6.5f), 0.35f, Band(h + 3)); Far.Box(P(0, 0, h), new Vector3(e * 3.6f, 0.4f, e * 3.6f), Band(h)); } Far.Bar(P(0, 0, 317), P(0, 0, 333), 0.8f, red);
		/* the wood of Shiba Park at its feet */
		for (int i = 0; i < 90; i++) { float x = R(-230, -35), z = R(-95, 225); if (Mathf.Abs(x + 270) < 58 && Mathf.Abs(z - 122) < 58 || x > -50 && Mathf.Abs(z) < 58) continue; Builders.Tree(Far, new Vector3(x, -0.2f, z), R(11, 19), i % 6 == 0 ? Builders.Wood.Cherry : i % 5 == 0 ? Builders.Wood.Pine : Builders.Wood.Round, r, false); }
	}
	void City()
	{
		string[] paint = { "#dfe3e6", "#c9d2d9", "#e8e1d6", "#b9c4cd", "#d5cdc0", "#a9b6c0", "#efece5" };
		/* Azabudai Hills, 325 m, behind the tower; the Prince Park Tower, 105 m, south of it */
		Far.Of = new Vector2(2, 3); Far.Lathe(Clay.Put(new Vector3(-720, 0, 345), new Vector3(1, 1, 0.82f)), 32, new[] { K("#a9bccb", 0.4f) }, 36, 0, 39, 120, 38, 220, 33, 290, 25, 318, 12, 325); Far.Lathe(Clay.Put(new Vector3(-175, 0, -150), new Vector3(1, 1, 0.5f), Kit.Turn(28)), 28, new[] { K("#dcd5c8", 0.2f), K("#c9c1b3") }, 31, 0, 31, 100, 27, 101, 27, 105, 0, 105); Far.Of = default;
		for (int i = 0; i < 520; i++)
		{
			float o = R(0, 6.2832f), d = Mathf.Sqrt(R(0.035f, 1)) * 1150, x = 80 + Mathf.Cos(o) * d, z = Mathf.Sin(o) * d, a = R(20, 46), b = R(20, 46), h = d < 330 ? R(16, 48) : R(0, 1) < 0.14f ? R(110, 230) : R(25, 95); if (x > -350 && x < 236 && z > -190 && z < 275) continue; if (x < -600 && x > -800 && z > 280 && z < 420) continue;
			bool sea = x > 820; if (sea) continue; Builders.House(Far, new Vector3(x, -0.3f, z), new Vector3(a, h, b), 0, K(paint[i % paint.Length], 0.1f) * R(0.88f, 1.02f), R(2.4f, 4.5f), r);
		}
		for (int i = 0; i < 12; i++) foreach (float s in new[] { -1f, 1f }) if (i != 5 && i != 6) { float z = (i - 5.5f) * 30; Builders.House(Far, new Vector3(250, 0, z), new Vector3(28, R(22, 52), 26), 0, K(paint[(i * 3 + 2) % 7], 0.1f), R(2.6f, 4), r); break; }
		foreach (float s in new[] { -1f, 1f }) for (int i = 0; i < 7; i++) Builders.House(Far, new Vector3(-10 + i * 34, 0, s < 0 ? -125 : 150), new Vector3(28, R(18, 44), 26), 0, K(paint[(i * 2 + 1) % 7], 0.1f), R(2.6f, 4), r);
	}
}
}
