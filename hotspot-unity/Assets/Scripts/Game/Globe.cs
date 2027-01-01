using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** The real Earth as a toy: true coasts, vegetation, mountains and depths, white dotted roads, round spaces, and every landmark in its own city */
public sealed class Globe : MonoBehaviour
{
	const int Slices = 6; Transform clouds; float clock; public static int Triangles { get; private set; }
	static readonly string[] Tint = { "#e0573f", "#f3b437", "#e03c31", "#1f97a3", "#cf7f3d", "#8562c2", "#5fa04a", "#28566b", "#c43a63" }; public static Color TintOf(SpaceKind k) => Kit.Hex(Tint[(int)k]);
	static int SliceOf(Vector3 d) => Mathf.Clamp((int)((Mathf.Atan2(d.z, d.x) / (2 * Mathf.PI) + 0.5f) * Slices), 0, Slices - 1);
	public void Build()
	{
		System.Random rnd = new System.Random(7); float Rnd(float a, float b) => a + (float)rnd.NextDouble() * (b - a); Clay[] set = new Clay[Slices], dark = new Clay[Slices]; for (int i = 0; i < Slices; i++) { set[i] = new Clay(); dark[i] = new Clay(); }
		/* sea and land in one skin with a corner at every degree; the coast itself is drawn by the shader, sharp at any distance */
		const int W = 360 / Slices, H = 180; Earth e0 = Kit.Earth; Material ground = Kit.Paint("Ground"); ground.SetTexture("_Coast", Sheet(Earth.W, Earth.H, TextureFormat.R8, e0.CoastLayer())); ground.SetTexture("_Land", Sheet(Earth.CW, Earth.CH, TextureFormat.RGBA32, e0.PaintLayer()));
		Vector3 Corner(int x, int y) => Kit.Dir(x - 180, 90 - y) * (Kit.R + e0.Corner(x, y));
		for (int s = 0; s < Slices; s++)
		{
			Clay skin = new Clay(); for (int y = 0; y <= H; y++) for (int x = s * W; x <= (s + 1) * W; x++) { Vector3 p = Corner(x, y), q = y == 0 || y == H ? p : Vector3.Cross(Corner(x + 1, y) - Corner(x - 1, y), Corner(x, y + 1) - Corner(x, y - 1)); skin.Dot(p, (Vector3.Dot(q, p) < 0 ? -q : q).normalized, Color.white); }
			for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int i = y * (W + 1) + x; if (y > 0) skin.Tri(i, i + 1, i + W + 2); if (y < H - 1) skin.Tri(i, i + W + 2, i + W + 1); }
			Triangles += skin.Triangles; Kit.Thing("Ground " + s, transform, skin.Bake(), ground);
		}
		/* roads and spaces */
		foreach (List<int> path in Board.Paths) for (int i = 1; i < path.Count; i++) { Vector3 a = Kit.Dir(path[i - 1]), b = Kit.Dir(path[i]); for (int k = 2; k < 8; k++) { Vector3 d = Vector3.Slerp(a, b, k / 9f); set[SliceOf(d)].Lathe(Clay.Put(Kit.Ground(d), Vector3.one, Quaternion.FromToRotation(Vector3.up, d)), 7, new[] { Color.white }, 0.045f, 0, 0.034f, 0.04f, 0, 0.044f); } }
		foreach (Stop sp in Board.Stops) { Vector3 d = Kit.Dir(sp.Id), g = Kit.Ground(d) + d * Kit.Lift(sp.Id); float k = sp.Place >= 0 ? 0.34f : 0.25f; Color top = Clay.Gloss(TintOf(sp.Kind), 0.45f), rim = Clay.Gloss(Kit.Hex("#fffaf0"), 0.35f); int s = SliceOf(d); set[s].Lathe(Clay.Put(g, new Vector3(k, 0.7f, k), Quaternion.FromToRotation(Vector3.up, d)), 24, new[] { rim, rim, rim, top * 0.8f, top }, 1, -0.24f, 1, 0.06f, 0.93f, 0.1f, 0.8f, 0.1f, 0.76f, 0.075f, 0, 0.085f); dark[s].Spot(g + d * 0.012f, d, k * 1.45f, 0.42f); }
		/* landmarks; woods only where the real land is green, never on a road; real mountains */
		foreach (Place p in Data.PLACES) { Vector3 d = Kit.Dir(p.ToyLon, p.ToyLat); int s = SliceOf(d); Quaternion q = Kit.Upright(d, Vector3.down); if (!set[s].Model("lm_" + p.Toy, Clay.Put(Kit.Ground(d) + d * 0.01f, Vector3.one * 0.72f, q))) set[s].Lathe(Clay.Put(Kit.Ground(d), Vector3.one, q), 10, new[] { Kit.Hex("#fffaf0"), Kit.Hex("#e0573f") }, 0.15f, 0, 0.12f, 0.5f, 0, 0.7f); dark[s].Spot(Kit.Ground(d) + d * 0.015f, d, 0.5f, 0.4f); }
		Trees = 0; for (int i = 0; i < 20000 && Trees < 420; i++)
		{
			double lon = Rnd(-180, 180), lat = Mathf.Asin(Rnd(-0.95f, 0.95f)) * Mathf.Rad2Deg; if (!Green(lon, lat, Rnd(0, 1))) continue; Vector3 d = Kit.Dir(lon, lat); if (Near(d, 0.045f)) continue; bool cold = Mathf.Abs((float)lat) > 47, hot = Mathf.Abs((float)lat) < 20;
			for (int k = 0; k < 3; k++)
			{
				Vector3 e = (d + new Vector3(Rnd(-1, 1), Rnd(-1, 1), Rnd(-1, 1)) * 0.022f).normalized, look = new Vector3(Rnd(-1, 1), Rnd(-1, 1), Rnd(-1, 1)), g = Kit.Ground(e); float z = Rnd(0.24f, 0.42f), tone = Rnd(0, 1); if (!Green(Mathf.Atan2(e.z, e.x) * Mathf.Rad2Deg, Mathf.Asin(e.y) * Mathf.Rad2Deg, 0)) continue; int s = SliceOf(e); Quaternion q = Kit.Upright(e, look); Trees++; dark[s].Spot(g + e * 0.01f, e, z * 0.5f, 0.35f);
				if (cold) set[s].Model(k == 1 ? "n_pine1" : "n_pine0", Clay.Put(g, Vector3.one * z, q)); else if (hot && k == 0) set[s].Model("n_palm0", Clay.Put(g, Vector3.one * z, q)); else { Color leaf = Color.Lerp(Kit.Hex("#3f9a4c"), Kit.Hex("#86c84e"), tone); Matrix4x4 m = Clay.Put(g, Vector3.one * z, q); set[s].Lathe(m, 5, new[] { Kit.Hex("#8a5a34") }, 0.09f, -0.05f, 0.06f, 0.45f); set[s].Ball(m * Clay.Put(new Vector3(0, 0.62f, 0), new Vector3(0.72f, 0.66f, 0.7f)), leaf, 8, 5); set[s].Ball(m * Clay.Put(new Vector3(0.14f, 0.9f, 0.05f), new Vector3(0.48f, 0.44f, 0.46f)), leaf * 1.12f, 7, 4); }
			}
		}
		Peaks = 0; foreach (var m in Data.PEAKS) { Vector3 d = Kit.Dir(m.Lon, m.Lat); if (set[SliceOf(d)].Model("n_peak" + m.Toy, Clay.Put(Kit.Ground(d) - d * 0.06f, Vector3.one * m.Size, Kit.Upright(d, Vector3.down)))) Peaks++; }
		Material spots = Kit.Paint("Flat"); spots.SetColor("_Color", Color.white); for (int i = 0; i < Slices; i++) { Triangles += set[i].Triangles + dark[i].Triangles; Kit.Thing("Toys " + i, transform, set[i].Bake(), Kit.Toy); Kit.Thing("Contact " + i, transform, dark[i].Bake(), spots); }
		Clay sky = new Clay(); for (int i = 0; i < 8; i++) { Vector3 d = Kit.Dir(i * 45 + Rnd(-12, 12), (i % 2 == 0 ? 52 : -46) + Rnd(-7, 7)); sky.Model("n_cloud" + i % 3, Clay.Put(d * (Kit.R + 2.1f), Vector3.one * Rnd(1.5f, 2.3f), Kit.Upright(d, Vector3.down)), Color.white, 0); } clouds = Kit.Thing("Clouds", transform, sky.Bake(), Kit.Toy).transform;
	}
	public static int Trees { get; private set; } public static int Peaks { get; private set; }
	static Texture2D Sheet(int w, int h, TextureFormat f, byte[] b) { Texture2D t = new Texture2D(w, h, f, false, true); t.LoadRawTextureData(b); t.wrapModeU = TextureWrapMode.Repeat; t.wrapModeV = TextureWrapMode.Clamp; t.filterMode = FilterMode.Bilinear; t.Apply(false, true); return t; }
	/** Woods where the land has the color of woods; the greener, the more */
	static bool Green(double lon, double lat, float luck) { if (Kit.Earth.Coast(lon, lat) < 0.3f) return false; var c = Kit.Earth.Land(lon, lat); return Mathf.InverseLerp(0.8f, 0.45f, c.R / Mathf.Max(0.01f, c.G)) > Mathf.Max(0.05f, luck); }
	static bool Near(Vector3 d, float far) { foreach (Stop s in Board.Stops) if ((Kit.Dir(s.Id) - d).sqrMagnitude < far * far) return true; foreach (Place p in Data.PLACES) if ((Kit.Dir(p.ToyLon, p.ToyLat) - d).sqrMagnitude < far * far * 1.7f) return true; foreach (var m in Data.PEAKS) if ((Kit.Dir(m.Lon, m.Lat) - d).sqrMagnitude < far * far * 1.4f) return true; return false; }
	void Update() { if (!Kit.Calm) clock += Time.deltaTime; Shader.SetGlobalFloat("_HsClock", clock); if (clouds != null) clouds.localRotation = Quaternion.Euler(0, clock * 0.7f, 0); }
}
}
