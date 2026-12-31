// Plays whole trips through the game's real screens and cards with one finger, on the small stand-in engine. usage: dotnet run -c Release -- PROJECT [folder for single pictures]
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq; using System.Reflection; using HotSpot.Core; using HotSpot.Game; using UnityEngine; using Screen = UnityEngine.Screen;
static class Finger
{
	const BindingFlags F = BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public; static object Get(object o, string f) => (o.GetType().GetField(f, F) ?? throw new Exception(f)).GetValue(o); static Director D; static Screen2D S; static System.Random R; static string shots; static readonly HashSet<string> taken = new HashSet<string>(); static readonly SortedDictionary<string, int> bad = new SortedDictionary<string, int>(); static int flicks, taps, minis; static float dt = 1 / 30f; static string tag = "";
	static void Frame() { Input.Was = last; World.Frame(dt); last = Input.Now; Check(); } static bool last;
	static void Check() { foreach (var g in GUI.Drawn) if (g.T != null && g.C.a > 0.05f) { if (g.R.x < -1 || g.R.x + g.R.width > Screen.width + 3) Bad("text over the side: " + g.T); if (g.R.y < -2 || g.R.y + g.R.height > Screen.height + 2) Bad("text over the top or bottom: " + g.T); } }
	static void Bad(string s) { s = tag + " " + D.Scene + " " + s; bad.TryGetValue(s, out int n); bad[s] = n + 1; }
	static void Go(Vector2 p, bool down) { Input.mousePosition = new Vector3(p.x, Screen.height - p.y, 0); Input.Now = down; Frame(); }
	static void Tap(Vector2 p) { using var q = new Quick(); Go(p, true); Go(p, true); Go(p, false); taps++; } static void Flick(Vector2 p) { using var q = new Quick(); Go(p, true); for (int i = 1; i <= 4; i++) Go(p + new Vector2(2 * i, -38 * i * Screen.height / 844f), true); Go(p + new Vector2(8, -190 * Screen.height / 844f), false); flicks++; }
	sealed class Quick : IDisposable { readonly float was = dt; public Quick() { dt = 1 / 60f; } public void Dispose() => dt = was; }
	static List<(Vector2 P, string N, bool On)> Hits() { List<(Vector2, string, bool)> o = new List<(Vector2, string, bool)>(); foreach (object h in (IEnumerable)Get(S, "hits")) { Rect r = (Rect)Get(h, "R"); o.Add((new Vector2(r.x + r.width / 2, r.y + r.height / 2), (string)Get(h, "Name"), Get(h, "Do") != null)); } return o; } static List<object> Cards_() => ((IEnumerable)Get(D.Fan, "cards")).Cast<object>().ToList();
	static bool Press(string n) { foreach (var h in Hits()) if (h.N == n && h.On) { Tap(h.P); return true; } return false; }
	static void Shot(string n) { if (shots == null || !taken.Add(n + Screen.width)) return; Picture.Save(shots + "/" + n + "-" + Screen.width, D); }
	static void Main(string[] a)
	{
		World.Root = Path.GetFullPath(a[0]); shots = a.Length > 1 ? a[1] : null; int trips = 0; foreach (var m in new[] { (1, 1, 390, 844, false), (2, 0, 1440, 900, true), (2, 1, 844, 390, false), (2, 2, 360, 640, true), (3, 0, 768, 1024, false), (3, 1, 390, 844, true), (4, 0, 1440, 900, false) })
		{
			foreach (GameObject g in World.All.ToArray()) g.Kill(); World.All.Clear(); World.Routines.Clear(); Kit.Runner = null; PlayerPrefs.D.Clear(); Input.Now = last = false; R = new System.Random(trips + 5); UnityEngine.Random.R = new System.Random(trips + 9); Screen.width = m.Item3; Screen.height = m.Item4; Kit.Ja = m.Item5; Kit.Calm = trips == 3; tag = m.Item1 + "+" + m.Item2 + " " + Screen.width + "x" + Screen.height;
			typeof(Boot).GetMethod("Go", F | BindingFlags.Static).Invoke(null, null); D = World.All.SelectMany(g => g.Parts).OfType<Director>().Single(); S = World.All.SelectMany(g => g.Parts).OfType<Screen2D>().Single(); for (int i = 0; i < 20; i++) Frame(); foreach (var h in Hits().Where(h => h.N == (Kit.Say("People", "人間") + " " + m.Item1)).ToList()) Tap(h.P); Frame(); Press("CPU " + m.Item2); Frame(); if (D.People != m.Item1 || D.Cpus != m.Item2) Bad("setup " + D.People + "+" + D.Cpus); for (int i = 0; i < 90; i++) Frame(); Shot("title"); Press(Kit.Say("START", "出発！")); Frame(); if (D.Scene != Scene.Trip) Bad("no start"); Play(); trips++; Console.WriteLine(tag + " finished: round " + D.Trip.State.Round + ", " + string.Join(" ", D.Trip.State.Players.Select(p => p.Photos.Count + "p/" + p.Coins + "c")) + ", " + (int)Time.unscaledTime + " s so far");
		}
		Console.WriteLine(trips + " trips, " + taps + " taps, " + flicks + " flicks, " + minis + " mini-games played by hand, " + Globe.Triangles + " triangles counted for all globes together"); foreach (string s in Debug.Bad.Distinct()) Console.WriteLine("WARNING " + s); foreach (var b in bad) Console.WriteLine("PROBLEM " + b.Value + "x " + b.Key); Environment.Exit(bad.Count + Debug.Bad.Count > 0 ? 1 : 0);
	}
	static void Play()
	{
		float quiet = 0; int seq = -1; Scene was = D.Scene; bool resumed = false; for (int n = 0; n < 400000; n++)
		{
			dt = shots != null && !taken.Contains("mini" + Screen.width) ? 1 / 30f : 1 / 12f; Frame(); if (D.Trip.State.Seq != seq || D.Scene != was) { quiet = 0; seq = D.Trip.State.Seq; was = D.Scene; } quiet += dt; if (quiet > 400) { Bad("stuck in " + D.Trip.State.Phase); return; }
			if (D.Page != null) { if (D.PageTime > D.Page.Seconds * 0.55f) Shot("page-" + D.Page.Over.Replace(" ", "")); if (D.Page.Hold && D.PageReady) { if (D.Page.Cards.Count > 0 && !D.Fan.Empty && R.Next(2) == 0) Flick((Vector2)Get(Cards_()[0], "Middle")); else Press(Kit.Say("Next", "次へ")); } continue; }
			switch (D.Scene)
			{
			case Scene.Results: { for (int i = 0; i < 30; i++) Frame(); Shot("results"); List<object> c = Cards_(); if (c.Count > 1) { object o = Get(D.Fan, "order"); int top = ((List<int>)o)[0]; Flick((Vector2)Get(c[top], "Middle")); for (int i = 0; i < 40; i++) Frame(); if (((List<int>)o)[0] == top) Bad("album does not turn"); } return; }
			case Scene.Rule: for (int i = 0; i < 4; i++) Frame(); Shot("rule"); if (R.Next(3) == 0) { Press(Kit.Say("Skip", "スキップ")); break; } Press(Kit.Say("PLAY", "プレイ")); minis++; break;
			case Scene.Mini: Shot("mini"); if (minis < 9) Shot("mini" + minis); { var h = Hits(); if (h.Count > 0 && R.Next(4) == 0) Tap(h[R.Next(h.Count)].P); else { Rect r = (Rect)Get(S, "arena"); if (r.width > 0 && R.Next(3) == 0) Tap(new Vector2(r.x + r.width * (float)R.NextDouble(), r.y + r.height * (float)R.NextDouble())); } } break;
			case Scene.Trip:
				if (D.Left > 1 && D.Left < 3) Shot("walk"); if (D.CpuNow && R.Next(40) == 0) { Press("»"); break; } if (!D.Fan.Empty)
				{
					for (int i = 0; i < 22; i++) Frame(); if (D.Fan.Empty || D.Page != null) break; Shot("hand-" + D.Trip.State.Phase); List<object> c = Cards_(); if (!resumed && D.Trip.State.Round == 2) { resumed = true; string b = D.Trip.State.Seq + " " + D.Trip.Save(); D.ToTitle(); Frame(); if (!Press(Kit.Say("Continue", "つづき"))) Bad("no Continue"); Frame(); if (D.Trip.State.Seq + " " + D.Trip.Save() != b) Bad("continues with something else"); break; }
					int k = R.Next(c.Count); if (!((Face)Get(c[k], "Face")).Usable) { if (D.Choices.Count > 0 && R.Next(3) == 0) Press(D.Choices[0].Words); break; } Vector2 p = (Vector2)Get(c[k], "Middle"); int before = D.Trip.State.Seq; if (R.Next(4) == 0) { Go(p, true); Go(p + new Vector2(30, 6), true); for (int i = 0; i < 8; i++) Go(p + new Vector2(30, 6), true); Shot("drag"); Go(p + new Vector2(30, 6), false); for (int i = 0; i < 20; i++) Frame(); if (D.Trip.State.Seq != before) Bad("a slow drag played a card"); break; }
					if (R.Next(2) == 0) { Flick(p); for (int i = 0; i < 25; i++) Frame(); } else { Tap(p); for (int i = 0; i < 12; i++) Frame(); if (D.Trip.State.Seq != before) Bad("the first tap played a card"); if (D.Fan.Chosen != k) Bad("tap chose card " + D.Fan.Chosen + " for " + k); Shot("lifted"); c = Cards_(); if (k < c.Count) Tap((Vector2)Get(c[k], "Middle")); Frame(); }
				}
				else if (D.Choices.Count > 0) { Shot("ask-" + D.Trip.State.Phase); Press(D.Choices[R.Next(D.Choices.Count)].Words); } break;
			}
		}
		Bad("never ended");
	}
}
/** Writes one frame down so that preview.html can draw it */
static class Picture
{
	static string N(float f) => f.ToString("0.#####", System.Globalization.CultureInfo.InvariantCulture); static string C(object c) { Color k = c is Color x ? x : default; return "[" + N(k.r) + "," + N(k.g) + "," + N(k.b) + "," + N(k.a) + "]"; } static string M(Matrix4x4 m) { var a = m.M; return "[" + string.Join(",", new[] { a.M11, a.M21, a.M31, a.M41, a.M12, a.M22, a.M32, a.M42, a.M13, a.M23, a.M33, a.M43, a.M14, a.M24, a.M34, a.M44 }.Select(N)) + "]"; } static string Q(string s) => System.Text.Json.JsonSerializer.Serialize(s);
	public static void Save(string file, Director D)
	{
		List<string> it = new List<string>(), ms = new List<string>(); HashSet<int> seen = new HashSet<int>(); int tri = 0, calls = 0; using (BinaryWriter w = new BinaryWriter(File.Create(file + ".bin")))
		{
			foreach (GameObject g in World.All) { if (g.Gone || !g.Active) continue; MeshRenderer r = g.GetComponent<MeshRenderer>(); if (r == null) continue; TextMesh t = g.GetComponent<TextMesh>(); if (t != null) { it.Add("{\"text\":" + Q(t.text) + ",\"size\":" + N(t.characterSize * t.fontSize / 10) + ",\"c\":" + C(t.color) + ",\"l\":" + g.layer + ",\"m\":" + M(g.transform.Matrix) + "}"); continue; }
				Mesh h = g.GetComponent<MeshFilter>().sharedMesh; if (seen.Add(h.Id)) { ms.Add("\"" + h.Id + "\":{\"at\":" + w.BaseStream.Position + ",\"n\":" + h.V.Count + ",\"t\":[" + string.Join(",", h.T.OrderBy(x => x.Key).Select(x => x.Value.Count)) + "]}"); foreach (Vector3 v in h.V) { w.Write(v.x); w.Write(v.y); w.Write(v.z); } foreach (Vector3 v in h.N) { w.Write(v.x); w.Write(v.y); w.Write(v.z); } foreach (Color32 c in h.C) { w.Write(c.r); w.Write(c.g); w.Write(c.b); w.Write(c.a); } foreach (Vector2 v in h.U) { w.Write(v.x); w.Write(v.y); } foreach (var x in h.T.OrderBy(x => x.Key)) foreach (int i in x.Value) w.Write(i); }
				for (int s = 0; s < r.sharedMaterials.Length; s++) { Material m = r.sharedMaterials[s]; object P(string k, object d) => m.P.TryGetValue(k, out object v) ? v : d; calls++; tri += h.T[s].Count / 3; it.Add("{\"mesh\":" + h.Id + ",\"part\":" + s + ",\"kind\":\"" + m.name + "\",\"q\":" + m.renderQueue + ",\"c\":" + C(P("_Color", Color.white)) + ",\"glow\":" + C(P("_Glow", Color.clear)) + ",\"near\":" + N((float)P("_Near", 0f)) + ",\"ready\":" + N((float)P("_Ready", 0f)) + ",\"tex\":" + Q(m.mainTexture is null ? "" : Path.GetFileName(m.mainTexture.name)) + ",\"l\":" + g.layer + ",\"m\":" + M(g.transform.Matrix) + "}"); } }
		}
		string Eye(Camera c) => "{\"m\":" + M(c.transform.Matrix) + ",\"fov\":" + N(c.fieldOfView) + ",\"near\":" + N(c.nearClipPlane) + ",\"far\":" + N(c.farClipPlane) + "}"; Vector3 sun = ((Vector4)Shader.Globals["_HsSun"]).V; string gui = string.Join(",", GUI.Drawn.Select(g => "[" + N(g.R.x) + "," + N(g.R.y) + "," + N(g.R.width) + "," + N(g.R.height) + "," + C(g.C) + "," + N(g.S) + "," + (g.T == null ? "null" : Q(g.T)) + "]"));
		File.WriteAllText(file + ".json", "{\"w\":" + UnityEngine.Screen.width + ",\"h\":" + UnityEngine.Screen.height + ",\"sun\":[" + N(sun.x) + "," + N(sun.y) + "," + N(sun.z) + "],\"clock\":" + N((float)Shader.Globals["_HsClock"]) + ",\"calls\":" + calls + ",\"triangles\":" + tri + ",\"eyes\":[" + Eye(D.Cam) + "," + Eye(D.Fan.Eye) + "],\"meshes\":{" + string.Join(",", ms) + "},\"items\":[" + string.Join(",", it) + "],\"gui\":[" + gui + "]}");
	}
}
