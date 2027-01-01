using System;
using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** A place one can stand in, at true size: x = east, y = up, z = north, 1 = 1 m */
public abstract class Scene
{
	/** Where one arrives and where one looks: degrees from north to the east, degrees up; the way to the sun; the square with shadows */
	public Vector3 Start, Sun, Mid; public float Yaw, Pitch, Half; public GameObject Root; /** ground one may walk on, and what stands in the way: x from, x to, z from, z to */ public readonly List<Vector4> Open = new List<Vector4>(), Shut = new List<Vector4>();
	protected readonly Clay C = new Clay(), Far = new Clay(); readonly List<Transform> falling = new List<Transform>(); float fall;
	protected abstract void Make();
	public void Build()
	{
		Root = new GameObject("Place"); Make(); Material m = Kit.Paint("Place"); SunMap.Cast(m, new[] { C }, Sun, Mid, Half); Kit.Thing("Near", Root.transform, C.Bake(), m); Kit.Thing("City", Root.transform, Far.Bake(), m);
		if (Petals > 0) { System.Random r = new System.Random(5); float R(float a) => ((float)r.NextDouble() - 0.5f) * a; for (int k = 0; k < 2; k++) { Clay p = new Clay(); for (int i = 0; i < Petals; i++) { Vector3 at = new Vector3(R(56), R(Drop) + Drop / 2, R(56)), a = new Vector3(R(2), R(2), R(2)).normalized * 0.035f, b = Vector3.Cross(a, new Vector3(R(2), R(2), R(2))).normalized * 0.026f; Color q = Kit.Hex(i % 3 == 0 ? "#ffe9f0" : "#f9c6d6"); q.a = 0; p.Quad(at - a, at - b, at + a, at + b, Vector3.up, q); } falling.Add(Kit.Thing("Petals", Root.transform, p.Bake(), m).transform); } }
	}
	protected int Petals; const float Drop = 16;
	public void Move(Vector3 eye, float dt) { if (!Kit.Calm) fall += dt; for (int i = 0; i < falling.Count; i++) { float h = (i + 1) * Drop - (fall * 0.55f) % Drop - Drop; falling[i].localPosition = new Vector3(Mid.x + Mathf.Sin(fall * 0.35f) * 1.5f - 6, h, Mathf.Cos(fall * 0.27f) * 1.5f); } }
	static bool In(Vector4 r, Vector3 p, float more) => p.x > r.x - more && p.x < r.y + more && p.z > r.z - more && p.z < r.w + more;
	public bool Free(Vector3 p) { bool ok = false; foreach (Vector4 r in Open) ok |= In(r, p, 0); if (ok) foreach (Vector4 r in Shut) if (In(r, p, 0.55f)) return false; return ok; }
}
/** Every location that is already rebuilt in full. The others show their landmark on the map from close by, until it is their turn. */
public static class Places
{
	static readonly Dictionary<string, Func<Scene>> All = new Dictionary<string, Func<Scene>> { { "tokyo", () => new Tokyo() } }; static readonly Dictionary<int, Scene> built = new Dictionary<int, Scene>();
	public static bool Has(int place) => All.ContainsKey(Data.PLACES[place].Toy);
	public static Scene Get(int place) { if (!built.TryGetValue(place, out Scene s) || s.Root == null) { built[place] = s = All[Data.PLACES[place].Toy](); s.Build(); } return s; }
}
}
