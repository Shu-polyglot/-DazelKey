using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** The board: a toy globe with raised land, white dotted roads, thick round spaces and one landmark beside every place */
public sealed class Globe : MonoBehaviour
{
	const int Slices = 6; readonly List<Transform> pins = new List<Transform>(), goals = new List<Transform>(); List<int> hot = new List<int>(); Transform clouds; Material goalPaint; float clock; public static int Triangles { get; private set; }
	static readonly string[] Tint = { "#e0573f", "#f3b437", "#e03c31", "#1f97a3", "#cf7f3d", "#8562c2", "#5fa04a", "#28566b", "#c43a63" }; public static Color TintOf(SpaceKind k) => Kit.Hex(Tint[(int)k]);
	static int SliceOf(Vector3 d) => Mathf.Clamp((int)((Mathf.Atan2(d.z, d.x) / (2 * Mathf.PI) + 0.5f) * Slices), 0, Slices - 1);
	/** Uneven ground without a texture */
	static float Rough(Vector3 p) => (Mathf.PerlinNoise(p.x * 3.1f + 20, p.y * 3.1f + 40) + Mathf.PerlinNoise(p.y * 3.3f + 70, p.z * 3.3f + 10) + Mathf.PerlinNoise(p.z * 2.9f + 5, p.x * 2.9f + 90)) / 3 - 0.5f;
	public void Build()
	{
		System.Random rnd = new System.Random(7); float Rnd(float a, float b) => a + (float)rnd.NextDouble() * (b - a); Clay[] set = new Clay[Slices], dark = new Clay[Slices]; for (int i = 0; i < Slices; i++) { set[i] = new Clay(); dark[i] = new Clay(); }
		/* sea and land in one skin; the coast is a real step */
		const int W = 40, H = 120; Material ground = Kit.Paint("Ground"); Color grass = Kit.Hex("#93cc56"), wood = Kit.Hex("#4fa04f"), dry = Kit.Hex("#e9bd6b"), snow = Kit.Hex("#f7fafa");
		for (int s = 0; s < Slices; s++)
		{
			Clay skin = new Clay(); for (int y = 0; y <= H; y++) for (int x = 0; x <= W; x++)
			{
				float lon = (s + (float)x / W) * 360 / Slices - 180, lat = 90 - y * 180f / H, L = Kit.Land(lon, lat); Vector3 d = Kit.Dir(lon, lat); float n = Rough(d) * 2, a = Mathf.Abs(lat); Color c; c = Color.Lerp(grass, wood, Mathf.Clamp01(0.5f + n * 1.8f)); c = Color.Lerp(c, dry, Mathf.Clamp01(1 - Mathf.Abs(a - 23) / 9 + n)); c = Color.Lerp(c, snow, Mathf.InverseLerp(60, 70, a + n * 9));
				skin.Dot(d * (Kit.R + L * Kit.Coast + Mathf.Max(0, n) * 0.22f * Mathf.InverseLerp(0.85f, 1, L) * Free(d)), d, Clay.Gloss(c, L)); // the coast is drawn from L by the shader, sharp at any distance
			}
			for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { int i = y * (W + 1) + x; if (y > 0) skin.Tri(i, i + 1, i + W + 2); if (y < H - 1) skin.Tri(i, i + W + 2, i + W + 1); }
			for (int y = 1; y < H; y++) for (int x = 1; x < W; x++) { int i = y * (W + 1) + x; Vector3 q = Vector3.Cross(skin.At(i + 1) - skin.At(i - 1), skin.At(i + W + 1) - skin.At(i - W - 1)).normalized; skin.Bend(i, Vector3.Dot(q, skin.At(i)) < 0 ? -q : q); } // the seams keep the round normal, so no line shows
			Triangles += skin.Triangles; Kit.Thing("Ground " + s, transform, skin.Bake(), ground);
		}
		/* roads and spaces */
		foreach (List<int> path in Board.Paths) for (int i = 1; i < path.Count; i++) { Vector3 a = Kit.Dir(path[i - 1]), b = Kit.Dir(path[i]); for (int k = 2; k < 8; k++) { Vector3 d = Vector3.Slerp(a, b, k / 9f); set[SliceOf(d)].Lathe(Clay.Put(Kit.Ground(d), Vector3.one, Quaternion.FromToRotation(Vector3.up, d)), 7, new[] { Color.white }, 0.06f, 0, 0.045f, 0.05f, 0, 0.055f); } }
		foreach (Stop sp in Board.Stops) { Vector3 d = Kit.Dir(sp.Id), g = Kit.Ground(d) + d * Kit.Lift(sp.Id); float k = sp.Place >= 0 ? 0.52f : 0.39f; Color top = Clay.Gloss(TintOf(sp.Kind), 0.45f), rim = Clay.Gloss(Kit.Hex("#fffaf0"), 0.35f); int s = SliceOf(d); set[s].Lathe(Clay.Put(g, new Vector3(k, 1, k), Quaternion.FromToRotation(Vector3.up, d)), 24, new[] { rim, rim, rim, top * 0.8f, top }, 1, -0.24f, 1, 0.06f, 0.93f, 0.1f, 0.8f, 0.1f, 0.76f, 0.075f, 0, 0.085f); dark[s].Spot(g + d * 0.012f, d, k * 1.45f, 0.42f); }
		/* landmarks, and woods in uneven groups that never stand on a road */
		foreach (Place p in Data.PLACES) { Vector3 d = Kit.Dir(p.Lon + 1.5, p.Lat + 5.5); int s = SliceOf(d); Quaternion q = Kit.Upright(d, Vector3.down); if (!set[s].Model("lm_" + p.Toy, Clay.Put(Kit.Ground(d) - d * 0.03f, Vector3.one * 1.25f, q))) set[s].Lathe(Clay.Put(Kit.Ground(d), Vector3.one, q), 10, new[] { Kit.Hex("#fffaf0"), Kit.Hex("#e0573f") }, 0.2f, 0, 0.17f, 0.7f, 0, 1); dark[s].Spot(Kit.Ground(d) + d * 0.015f, d, 0.85f, 0.4f); }
		int trees = 0; for (int i = 0; i < 2600 && trees < 270; i++)
		{
			float lon = Rnd(-180, 180), lat = Rnd(-50, 66); Vector3 d = Kit.Dir(lon, lat); if (Kit.Land(lon, lat) < 0.98f || Near(d, 0.075f)) continue; bool cold = Mathf.Abs(lat) > 46, hot = Mathf.Abs(lat) < 20;
			for (int k = 0; k < 3; k++)
			{
				Vector3 e = (d + new Vector3(Rnd(-1, 1), Rnd(-1, 1), Rnd(-1, 1)) * 0.02f).normalized, g = Kit.Ground(e); int s = SliceOf(e); float z = Rnd(0.34f, 0.62f); Quaternion q = Kit.Upright(e, new Vector3(Rnd(-1, 1), Rnd(-1, 1), Rnd(-1, 1))); trees++; dark[s].Spot(g + e * 0.01f, e, z * 0.5f, 0.35f);
				if (cold) set[s].Model(k == 1 ? "n_pine1" : "n_pine0", Clay.Put(g, Vector3.one * z, q)); else if (hot && k == 0) set[s].Model("n_palm0", Clay.Put(g, Vector3.one * z, q)); else { Color leaf = Color.Lerp(Kit.Hex("#3f9a4c"), Kit.Hex("#86c84e"), Rnd(0, 1)); Matrix4x4 m = Clay.Put(g, Vector3.one * z, q); set[s].Lathe(m, 5, new[] { Kit.Hex("#8a5a34") }, 0.09f, -0.05f, 0.06f, 0.45f); set[s].Ball(m * Clay.Put(new Vector3(0, 0.62f, 0), new Vector3(0.72f, 0.66f, 0.7f)), leaf, 8, 5); set[s].Ball(m * Clay.Put(new Vector3(0.14f, 0.9f, 0.05f), new Vector3(0.48f, 0.44f, 0.46f)), leaf * 1.12f, 7, 4); }
			}
		}
		foreach (var m in new[] { (8.0, 46.5, 0), (87.0, 29.0, 1), (-71.0, -20.0, 2), (-111.0, 41.0, 0) }) { Vector3 d = Kit.Dir(m.Item1, m.Item2); if (!Near(d, 0.085f)) set[SliceOf(d)].Model("n_peak" + m.Item3, Clay.Put(Kit.Ground(d) - d * 0.05f, Vector3.one * 1.5f, Kit.Upright(d, Vector3.down))); }
		Material spots = Kit.Paint("Flat"); spots.SetColor("_Color", Color.white); for (int i = 0; i < Slices; i++) { Triangles += set[i].Triangles + dark[i].Triangles; Kit.Thing("Toys " + i, transform, set[i].Bake(), Kit.Toy); Kit.Thing("Contact " + i, transform, dark[i].Bake(), spots); }
		Clay sky = new Clay(); for (int i = 0; i < 8; i++) { Vector3 d = Kit.Dir(i * 45 + Rnd(-12, 12), (i % 2 == 0 ? 52 : -46) + Rnd(-7, 7)); sky.Model("n_cloud" + i % 3, Clay.Put(d * (Kit.R + 2.1f), Vector3.one * Rnd(1.5f, 2.3f), Kit.Upright(d, Vector3.down)), Color.white, 0); } clouds = Kit.Thing("Clouds", transform, sky.Bake(), Kit.Toy).transform;
		Clay pin = new Clay(); if (!pin.Model("x_pin", Matrix4x4.Scale(Vector3.one * 1.15f), null, 0.6f)) pin.Ball(Clay.Put(Vector3.up, Vector3.one * 0.5f), Kit.Hex("#e8413a")); Mesh pm = pin.Bake(); for (int i = 0; i < 3; i++) { pins.Add(Kit.Thing("Pin", transform, pm, Kit.Toy).transform); pins[i].gameObject.SetActive(false); }
	}
	/** 0 at a space, 1 away from it: hills keep off the road */
	static float Free(Vector3 d) { float m = 1; foreach (Stop s in Board.Stops) m = Mathf.Min(m, (Kit.Dir(s.Id) - d).sqrMagnitude); return Mathf.InverseLerp(0.004f, 0.012f, m); }
	static bool Near(Vector3 d, float far) { foreach (Stop s in Board.Stops) if ((Kit.Dir(s.Id) - d).sqrMagnitude < far * far) return true; foreach (Place p in Data.PLACES) if ((Kit.Dir(p.Lon + 1.5, p.Lat + 5.5) - d).sqrMagnitude < far * far * 1.6f) return true; return false; }
	public void SetHot(List<int> places) { hot = new List<int>(places); for (int i = 0; i < pins.Count; i++) pins[i].gameObject.SetActive(i < hot.Count); }
	/** Lights up the spaces a card can lead to */
	public void SetGoals(IList<int> spaces)
	{
		int n = spaces == null ? 0 : spaces.Count; if (goals.Count < n) { if (goalPaint == null) { goalPaint = Kit.Paint("Toy"); goalPaint.SetColor("_Glow", Kit.Hex("#ffd34a") * 0.55f); } Clay r = new Clay(); r.Lathe(Matrix4x4.identity, 28, new[] { Kit.Hex("#ffd34a") }, 0.68f, 0, 0.64f, 0.11f, 0.52f, 0.11f); Mesh m = r.Bake(); while (goals.Count < n) goals.Add(Kit.Thing("Goal", transform, m, goalPaint).transform); }
		for (int i = 0; i < goals.Count; i++) { goals[i].gameObject.SetActive(i < n); if (i < n) { Vector3 d = Kit.Dir(spaces[i]); goals[i].SetPositionAndRotation(Kit.Ground(d) + d * (0.02f + Kit.Lift(spaces[i])), Kit.Upright(d, Vector3.up)); } }
	}
	void Update()
	{
		if (!Kit.Calm) clock += Time.deltaTime; Shader.SetGlobalFloat("_HsClock", clock); float k = 1.02f + 0.08f * Mathf.Sin(clock * 4); for (int i = 0; i < goals.Count; i++) if (goals[i].gameObject.activeSelf) goals[i].localScale = new Vector3(k, 1, k); if (clouds != null) clouds.localRotation = Quaternion.Euler(0, clock * 0.7f, 0);
		for (int i = 0; i < hot.Count && i < pins.Count; i++) { Vector3 d = Kit.Dir(hot[i]); pins[i].SetPositionAndRotation(Kit.Ground(d) + d * (0.32f + 0.1f * Mathf.Sin(clock * 2.4f + i)), Kit.Upright(d, Quaternion.AngleAxis(clock * 40, d) * Vector3.down)); }
	}
}
}
