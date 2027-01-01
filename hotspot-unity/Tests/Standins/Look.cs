// Opens the world on the small stand-in engine, as a visitor does, and checks that there is the world and nothing else. usage: dotnet run -c Release -- PROJECT [folder for single pictures]
using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Reflection; using HotSpot.Core; using HotSpot.Game; using UnityEngine; using Screen = UnityEngine.Screen;
static class Look
{
	static int bad; static void Ok(bool v, string what) { Console.WriteLine((v ? "ok   " : "FAIL ") + what); if (!v) bad++; }
	/** Where a point is in the picture: -1 to 1 in both directions, and its depth */
	static Vector3 At(Camera c, Vector3 p) { Vector3 d = p - c.transform.position, f = c.transform.rotation * new Vector3(0, 0, 1), u = c.transform.rotation * Vector3.up; float z = Vector3.Dot(d, f), t = Mathf.Tan(c.fieldOfView / 2 * Mathf.Deg2Rad) * z; return new Vector3(Vector3.Dot(d, c.transform.right) / (t * Screen.width / Screen.height), Vector3.Dot(d, u) / t, z); }
	static void Main(string[] a)
	{
		World.Root = Path.GetFullPath(a[0]); string shots = a.Length > 1 ? a[1] : null; FieldInfo on = typeof(Boot).GetField("on", BindingFlags.Static | BindingFlags.NonPublic), still = typeof(Kit).GetField("calm", BindingFlags.Static | BindingFlags.NonPublic); MethodInfo go = typeof(Boot).GetMethod("Go", BindingFlags.Static | BindingFlags.NonPublic);
		foreach (var m in new[] { (390, 844, 0), (1280, 760, 0), (844, 390, 0), (768, 1024, 0), (2560, 1080, 0), (360, 640, 1) })
		{
			World.All.Clear(); on.SetValue(null, false); still.SetValue(null, m.Item3); Screen.width = m.Item1; Screen.height = m.Item2; string tag = Screen.width + "x" + Screen.height + ": "; go.Invoke(null, null); go.Invoke(null, null); World.Frame(1 / 30f); Camera eye = World.All.SelectMany(g => g.Parts).OfType<Camera>().Single();
			string names = string.Join(" ", World.All.Where(g => g.Active).Select(g => g.name.Split(' ')[0]).GroupBy(n => n).OrderBy(g => g.Key).Select(g => g.Key + "*" + g.Count())); Ok(names == "Camera*1 Clouds*1 Contact*6 Globe*1 Ground*6 Hot*1 Toys*6", tag + "from the first frame only the world is there: " + names);
			int text = 0, missed = 0; float wide = 0, high = 0, deep = 0, near = 1e9f; HashSet<int> seen = new HashSet<int>(); Vector3 first = eye.transform.position; for (int i = 0; i < 1900; i++)
			{
				World.Frame(0.05f); text += GUI.Drawn.Count; if (i % 50 == 0) { if (shots != null && i % 450 == 0) Picture.Save(shots + "/" + Screen.width + "-" + i / 450, eye); foreach (Stop s in Board.Stops) { Vector3 d = Kit.Dir(s.Id), p = At(eye, Kit.Ground(d)); wide = Mathf.Max(wide, Mathf.Abs(p.x)); high = Mathf.Max(high, Mathf.Abs(p.y)); if (Vector3.Dot(d, (eye.transform.position - Kit.Ground(d)).normalized) > 0.2f) seen.Add(s.Id); } foreach (GameObject g in World.All) if (g.GetComponent<MeshFilter>() is MeshFilter f) for (int k = 0; k < f.sharedMesh.V.Count; k += 37) { float z = At(eye, g.transform.Matrix.MultiplyPoint3x4(f.sharedMesh.V[k])).z; near = Mathf.Min(near, z); deep = Mathf.Max(deep, z); } }
			}
			missed = Board.Stops.Count - seen.Count; bool calm = m.Item3 == 1; Ok(text == 0 && wide <= 1 && high <= 1 && near > eye.nearClipPlane && deep < eye.farClipPlane, tag + $"no text, no buttons; the whole board is inside the picture ({wide:0.00} of the width, {high:0.00} of the height)"); Ok(calm ? (eye.transform.position - first).sqrMagnitude < 1e-6f : missed == 0, tag + (calm ? "stands still with reduced motion" : $"all {seen.Count} spaces come by in one round of 90 s"));
		}
		Ok(Debug.Bad.Count == 0, "no warnings " + string.Join(" | ", Debug.Bad.Distinct())); Ok(Globe.Trees >= 250 && Globe.Peaks == Data.PEAKS.Length, $"{Globe.Trees} trees, {Globe.Peaks} mountains"); Console.WriteLine("triangles " + World.All.Select(g => g.GetComponent<MeshFilter>()).Where(f => f is MeshFilter).Sum(f => f.sharedMesh.T.Sum(t => t.Value.Count / 3))); foreach (var k in Shape.World()) Console.WriteLine("shape " + k.Key + " " + k.Value); Environment.Exit(bad > 0 ? 1 : 0);
	}
}
/** Writes one frame down so that preview.cjs can draw it */
static class Picture
{
	static string N(float f) => f.ToString("0.#####", System.Globalization.CultureInfo.InvariantCulture); static string C(object c) { Color k = c is Color x ? x : default; return "[" + N(k.r) + "," + N(k.g) + "," + N(k.b) + "," + N(k.a) + "]"; } static string M(Matrix4x4 m) { var a = m.M; return "[" + string.Join(",", new[] { a.M11, a.M21, a.M31, a.M41, a.M12, a.M22, a.M32, a.M42, a.M13, a.M23, a.M33, a.M43, a.M14, a.M24, a.M34, a.M44 }.Select(N)) + "]"; }
	public static void Save(string file, Camera eye)
	{
		List<string> it = new List<string>(), ms = new List<string>(); HashSet<int> seen = new HashSet<int>(); int tri = 0, calls = 0; using (BinaryWriter w = new BinaryWriter(File.Create(file + ".bin")))
		{
			foreach (GameObject g in World.All) { if (g.Gone || !g.Active) continue; MeshRenderer r = g.GetComponent<MeshRenderer>(); if (r == null) continue;
				Mesh h = g.GetComponent<MeshFilter>().sharedMesh; if (seen.Add(h.Id)) { ms.Add("\"" + h.Id + "\":{\"at\":" + w.BaseStream.Position + ",\"n\":" + h.V.Count + ",\"t\":[" + string.Join(",", h.T.OrderBy(x => x.Key).Select(x => x.Value.Count)) + "]}"); foreach (Vector3 v in h.V) { w.Write(v.x); w.Write(v.y); w.Write(v.z); } foreach (Vector3 v in h.N) { w.Write(v.x); w.Write(v.y); w.Write(v.z); } foreach (Color32 c in h.C) { w.Write(c.r); w.Write(c.g); w.Write(c.b); w.Write(c.a); } foreach (Vector2 v in h.U) { w.Write(v.x); w.Write(v.y); } foreach (var x in h.T.OrderBy(x => x.Key)) foreach (int i in x.Value) w.Write(i); }
				for (int s = 0; s < r.sharedMaterials.Length; s++) { Material m = r.sharedMaterials[s]; object P(string k, object d) => m.P.TryGetValue(k, out object v) ? v : d; calls++; tri += h.T[s].Count / 3; it.Add("{\"mesh\":" + h.Id + ",\"part\":" + s + ",\"kind\":\"" + m.name + "\",\"q\":" + m.renderQueue + ",\"c\":" + C(P("_Color", Color.white)) + ",\"glow\":" + C(P("_Glow", Color.clear)) + ",\"m\":" + M(g.transform.Matrix) + "}"); } }
		}
		string Eye(Camera c) => "{\"m\":" + M(c.transform.Matrix) + ",\"fov\":" + N(c.fieldOfView) + ",\"near\":" + N(c.nearClipPlane) + ",\"far\":" + N(c.farClipPlane) + "}"; Vector3 sun = ((Vector4)Shader.Globals["_HsSun"]).V;
		File.WriteAllText(file + ".json", "{\"w\":" + UnityEngine.Screen.width + ",\"h\":" + UnityEngine.Screen.height + ",\"sun\":[" + N(sun.x) + "," + N(sun.y) + "," + N(sun.z) + "],\"clock\":" + N((float)Shader.Globals["_HsClock"]) + ",\"calls\":" + calls + ",\"triangles\":" + tri + ",\"eyes\":[" + Eye(eye) + "],\"meshes\":{" + string.Join(",", ms) + "},\"items\":[" + string.Join(",", it) + "]}");
	}
}
