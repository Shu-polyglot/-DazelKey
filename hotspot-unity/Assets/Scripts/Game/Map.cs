using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** The real Earth, laid out flat in a frame: true coasts, vegetation, mountains and depths, white dotted roads, round spaces, and every landmark in its own city */
public sealed class Map : MonoBehaviour
{
	const int Slices = 6; readonly List<Transform> clouds = new List<Transform>(); Transform ring; float clock; public static int Triangles { get; private set; } public static int Trees { get; private set; } public static int Peaks { get; private set; }
	static readonly string[] Tint = { "#e0573f", "#f3b437", "#e03c31", "#1f97a3", "#cf7f3d", "#8562c2", "#5fa04a", "#28566b", "#c43a63" }; public static Color TintOf(SpaceKind k) => Kit.Hex(Tint[(int)k]);
	static int SliceOf(double x) => Mathf.Clamp((int)((x / Flat.Width + 0.5) * Slices), 0, Slices - 1); static readonly Quaternion South = Quaternion.Euler(0, 180, 0);
	/** Where a landmark stands */
	public static Vector3 Toy(int place) => Kit.Stand(Data.PLACES[place].ToyLon, Data.PLACES[place].ToyLat);
	public void Build()
	{
		System.Random rnd = new System.Random(7); float Rnd(float a, float b) => a + (float)rnd.NextDouble() * (b - a); Clay[] set = new Clay[Slices], dark = new Clay[Slices]; for (int i = 0; i < Slices; i++) { set[i] = new Clay(); dark[i] = new Clay(); } Triangles = 0;
		/* sea and land in one skin with a corner at every degree; the coast itself is drawn by the shader, sharp at any distance */
		const int W = 360 / Slices, H = (int)(Flat.North - Flat.South); Earth e0 = Kit.Earth; Material ground = Kit.Paint("Ground"); ground.SetTexture("_Coast", Kit.Sheet(Earth.W, Earth.H, TextureFormat.R8, e0.CoastLayer())); ground.SetTexture("_Land", Kit.Sheet(Earth.CW, Earth.CH, TextureFormat.RGBA32, e0.PaintLayer()));
		Vector3 Corner(int x, int y) => Kit.Ground((x - 180) * Flat.Side * 0.999999, (Flat.North - y) * Flat.Unit);
		for (int s = 0; s < Slices; s++)
		{
			Clay skin = new Clay(); for (int y = 0; y <= H; y++) for (int x = s * W; x <= (s + 1) * W; x++) { Vector3 q = Vector3.Cross(Corner(x, y - 1) - Corner(x, y + 1), Corner(Mathf.Min(360, x + 1), y) - Corner(Mathf.Max(0, x - 1), y)).normalized; skin.Dot(Corner(x, y), q.y < 0 ? -q : q, Color.white); }
			for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int i = y * (W + 1) + x; skin.Tri(i, i + 1, i + W + 2); skin.Tri(i, i + W + 2, i + W + 1); }
			Triangles += skin.Triangles; Kit.Thing("Ground " + s, transform, skin.Bake(), ground);
		}
		/* the frame: one outline, led around the four sides */
		Clay frame = new Clay(); Color cream = Clay.Gloss(Kit.Hex("#fff6e6"), 0.25f); float[] line = { 0, -0.1f, 0.03f, 0.1f, 0.12f, 0.17f, 0.52f, 0.17f, 0.62f, 0.1f, 0.65f, -0.05f, 0.65f, -1.1f }; float fx = (float)Flat.Width / 2, f1 = (float)Flat.Top, f0 = (float)Flat.Low;
		Vector3 Rim(int c, int k) { float o = line[k * 2]; return new Vector3(c == 0 || c == 3 ? -fx - o : fx + o, line[k * 2 + 1], c < 2 ? f0 - o : f1 + o); }
		for (int c = 0; c < 4; c++) for (int k = 0; k + 1 < line.Length / 2; k++) { Vector3 a = Rim(c, k), b = Rim((c + 1) % 4, k), d = Rim((c + 1) % 4, k + 1), e = Rim(c, k + 1), n = Vector3.Cross(b - a, d - a).normalized, outward = c == 0 ? new Vector3(0, 0, -1) : c == 1 ? new Vector3(1, 0, 0) : c == 2 ? new Vector3(0, 0, 1) : new Vector3(-1, 0, 0); Vector3 want = k < 2 ? Vector3.up - outward : Vector3.up + outward; frame.Quad(a, b, d, e, Vector3.Dot(n, want) < 0 ? -n : n, k == 5 ? cream * 0.86f : cream); } Triangles += frame.Triangles; Kit.Thing("Frame", transform, frame.Bake(), Kit.Toy);
		/* roads and spaces */
		for (int r = 0; r < Data.ROADS.Length; r++) { Road o = Data.ROADS[r]; for (int i = 0; i < o.Steps * 9; i++) { int k = i % 9; if (k < 2 || k > 7) continue; var at = Board.On(o, i / (o.Steps * 9.0)); Vector3 g = Kit.Ground(at.X, at.Z); set[SliceOf(at.X)].Lathe(Clay.Put(g, Vector3.one), 7, new[] { Color.white }, 0.047f, 0, 0.036f, 0.045f, 0, 0.05f); } }
		foreach (Stop sp in Board.Stops) { Vector3 g = Kit.Space(sp.Id); float k = sp.Place >= 0 ? 0.34f : 0.25f; Color top = Clay.Gloss(TintOf(sp.Kind), 0.45f), rim = Clay.Gloss(Kit.Hex("#fffaf0"), 0.35f); int s = SliceOf(g.x); set[s].Lathe(Clay.Put(g, new Vector3(k, 0.7f, k)), 24, new[] { rim, rim, rim, top * 0.8f, top }, 1, -0.24f, 1, 0.06f, 0.93f, 0.1f, 0.8f, 0.1f, 0.76f, 0.075f, 0, 0.085f); dark[s].Spot(g + Vector3.up * 0.012f, Vector3.up, k * 1.45f, 0.42f); }
		/* landmarks; woods only where the real land is green, never on a road; real mountains */
		for (int i = 0; i < Data.PLACES.Length; i++) { Vector3 g = Toy(i); int s = SliceOf(g.x); if (!set[s].Model("lm_" + Data.PLACES[i].Toy, Clay.Put(g + Vector3.up * 0.01f, Vector3.one * 0.78f, South))) set[s].Lathe(Clay.Put(g, Vector3.one), 10, new[] { Kit.Hex("#fffaf0"), Kit.Hex("#e0573f") }, 0.15f, 0, 0.12f, 0.5f, 0, 0.7f); dark[s].Spot(g + Vector3.up * 0.015f, Vector3.up, 0.52f, 0.4f); }
		Trees = 0; for (int i = 0; i < 20000 && Trees < 480; i++)
		{
			double x = Rnd(-0.495f, 0.495f) * Flat.Width, z = Flat.Z(Rnd(-55, 71)), lat = Flat.Lat(z); if (!Green(Flat.Lon(x), lat, Rnd(0, 1)) || Near(x, z, 0.45f)) continue; bool cold = Mathf.Abs((float)lat) > 47, hot = Mathf.Abs((float)lat) < 20;
			for (int k = 0; k < 3; k++)
			{
				double ex = x + Rnd(-0.22f, 0.22f), ez = z + Rnd(-0.22f, 0.22f); float size = Rnd(0.24f, 0.42f), tone = Rnd(0, 1), turn = Rnd(0, 360); if (!Green(Flat.Lon(ex), Flat.Lat(ez), 0)) continue; Vector3 g = Kit.Ground(ex, ez); int s = SliceOf(ex); Quaternion q = Kit.Turn(turn); Trees++; dark[s].Spot(g + Vector3.up * 0.01f, Vector3.up, size * 0.5f, 0.35f);
				if (cold) set[s].Model(k == 1 ? "n_pine1" : "n_pine0", Clay.Put(g, Vector3.one * size, q)); else if (hot && k == 0) set[s].Model("n_palm0", Clay.Put(g, Vector3.one * size, q)); else { Color leaf = Color.Lerp(Kit.Hex("#3f9a4c"), Kit.Hex("#86c84e"), tone); Matrix4x4 m = Clay.Put(g, Vector3.one * size, q); set[s].Lathe(m, 5, new[] { Kit.Hex("#8a5a34") }, 0.09f, -0.05f, 0.06f, 0.45f); set[s].Ball(m * Clay.Put(new Vector3(0, 0.62f, 0), new Vector3(0.72f, 0.66f, 0.7f)), leaf, 8, 5); set[s].Ball(m * Clay.Put(new Vector3(0.14f, 0.9f, 0.05f), new Vector3(0.48f, 0.44f, 0.46f)), leaf * 1.12f, 7, 4); }
			}
		}
		Peaks = 0; foreach (var m in Data.PEAKS) { Vector3 g = Kit.Stand(m.Lon, m.Lat); if (set[SliceOf(g.x)].Model("n_peak" + m.Toy, Clay.Put(g - Vector3.up * 0.06f, Vector3.one * m.Size, South))) Peaks++; }
		Material spots = Kit.Paint("Flat"); spots.SetColor("_Color", Color.white); for (int i = 0; i < Slices; i++) { Triangles += set[i].Triangles + dark[i].Triangles; Kit.Thing("Toys " + i, transform, set[i].Bake(), Kit.Toy); Kit.Thing("Contact " + i, transform, dark[i].Bake(), spots); }
		/* clouds with their shadows; a quiet ring around the landmarks one can really enter */
		for (int i = 0; i < 9; i++) { Clay c = new Clay(), s = new Clay(); float k = Rnd(1.3f, 2.1f); c.Model("n_cloud" + i % 3, Clay.Put(new Vector3(0, 2.3f, 0), Vector3.one * k, South), Color.white, 0); s.Spot(new Vector3(0.5f, 0.75f, 0.3f), Vector3.up, k * 0.62f, 0.16f); GameObject g = Kit.Thing("Cloud " + i, transform, c.Bake(), Kit.Toy); Kit.Thing("Shade " + i, g.transform, s.Bake(), spots); g.transform.localPosition = new Vector3(((i + Rnd(0.2f, 0.8f)) / 9 - 0.5f) * (float)Flat.Width, 0, Flat0(i) + Rnd(-1, 1)); clouds.Add(g.transform); }
		Clay glow = new Clay(); for (int i = 0; i < Data.PLACES.Length; i++) if (Places.Has(i)) { Vector3 g = Toy(i) + Vector3.up * 0.03f; int b = glow.Corners; for (int k = 0; k <= 40; k++) { Vector3 d = new Vector3(Mathf.Cos(k * Mathf.PI / 20), 0, Mathf.Sin(k * Mathf.PI / 20)); glow.Dot(d * 0.5f, Vector3.up, Color.clear); glow.Dot(d * 0.58f, Vector3.up, Color.white); glow.Dot(d * 0.72f, Vector3.up, Clay.Gloss(Color.white, 0)); } for (int k = 0; k < 40; k++) for (int j = 0; j < 2; j++) { int q = b + k * 3 + j; glow.Tri(q, q + 1, q + 4); glow.Tri(q, q + 4, q + 3); } GameObject r = Kit.Thing("Ring", transform, glow.Bake(), spots); r.transform.localPosition = g; ring = r.transform; glow = new Clay(); }
	}
	static float Flat0(int i) => (i * 5 % 9 / 8f - 0.5f) * 20 + 1;
	/** Woods where the land has the color of woods; the greener, the more */
	static bool Green(double lon, double lat, float luck) { if (Kit.Earth.Coast(lon, lat) < 0.3f) return false; var c = Kit.Earth.Land(lon, lat); return Mathf.InverseLerp(0.8f, 0.45f, c.R / Mathf.Max(0.01f, c.G)) > Mathf.Max(0.05f, luck); }
	static bool Near(double x, double z, float far) { bool In(double ax, double az, float k) => (ax - x) * (ax - x) + (az - z) * (az - z) < far * far * k; foreach (Stop s in Board.Stops) if (In(s.X, s.Z, 1)) return true; foreach (Place p in Data.PLACES) if (In(Flat.X(p.ToyLon), Flat.Z(p.ToyLat), 1.7f)) return true; foreach (var m in Data.PEAKS) if (In(Flat.X(m.Lon), Flat.Z(m.Lat), 1.4f)) return true; return false; }
	void Update()
	{
		if (!Kit.Calm) clock += Time.deltaTime; Shader.SetGlobalFloat("_HsClock", clock); float half = (float)Flat.Width / 2; if (ring != null) ring.localScale = Vector3.one * (1 + 0.09f * Mathf.Sin(clock * 2.4f));
		if (!Kit.Calm) foreach (Transform c in clouds) { Vector3 p = c.localPosition; p.x += Time.deltaTime * 0.16f; if (p.x > half) p.x -= half * 2; c.localPosition = p; float near = Mathf.Clamp01((half - Mathf.Abs(p.x)) / 2.5f); c.localScale = Vector3.one * Mathf.Max(0.001f, near); }
	}
}
}
