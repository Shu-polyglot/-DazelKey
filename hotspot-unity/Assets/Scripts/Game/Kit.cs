using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using HotSpot.Core;
using UnityEngine;
using UnityEngine.Networking;

namespace HotSpot.Game
{
/** Words, colors, places on the globe, models, photographs: what all other files need */
public static class Kit
{
	/** Size of the globe. A traveler is about 0.8 high. */
	public const float R = 10; static int lang = -1, calm = -1;
	public static bool Ja { get { if (lang < 0) lang = PlayerPrefs.GetInt("ja", Web.Japanese() ? 1 : 0); return lang == 1; } set { lang = value ? 1 : 0; PlayerPrefs.SetInt("ja", lang); PlayerPrefs.Save(); } }
	/** Reduced motion: from the browser, or the button on the title */
	public static bool Calm { get { if (calm < 0) calm = PlayerPrefs.GetInt("calm", Web.Calm() ? 1 : 0); return calm == 1; } set { calm = value ? 1 : 0; PlayerPrefs.SetInt("calm", calm); PlayerPrefs.Save(); } }
	public static string Say(Text t) => (Ja ? t.Ja : t.En) ?? ""; public static string Say(string en, string ja) => Ja ? ja : en; public static string PlaceName(int p) => Say(Data.PLACES[p].Name);
	public static Color Hex(string s) { int v = Convert.ToInt32(s.Substring(1), 16); return s.Length == 4 ? new Color((v >> 8 & 15) / 15f, (v >> 4 & 15) / 15f, (v & 15) / 15f) : new Color((v >> 16 & 255) / 255f, (v >> 8 & 255) / 255f, (v & 255) / 255f); }
	static readonly Color[] Seats = { Hex("#e8604f"), Hex("#22a39b"), Hex("#8b6fc4"), Hex("#f0a531") }; public static Color Seat(int chara) => Seats[Mathf.Clamp(chara, 0, 3)];
	public static Vector3 Dir(double lon, double lat) { var v = Board.Vec(lon, lat); return new Vector3((float)v.X, (float)v.Y, (float)-v.Z); } public static Vector3 Dir(int space) => Dir(Board.Stops[space].Lon, Board.Stops[space].Lat);

	/* ---- land and sea ---- */
	static byte[] mask; const int W = 720, H = 360;
	/** 0 = sea, 1 = land. Every town has solid ground. */
	public static float Land(double lon, double lat)
	{
		if (mask == null) { TextAsset a = Resources.Load<TextAsset>("land"); mask = a != null && a.bytes.Length == W * H ? a.bytes : new byte[W * H]; } Vector3 D = Dir(lon, lat); float best = 0; foreach (Place p in Data.PLACES) best = Mathf.Max(best, 1 - Mathf.SmoothStep(0, 1, Mathf.InverseLerp(0.045f, 0.075f, Mathf.Acos(Mathf.Clamp(Vector3.Dot(D, Dir(p.Lon, p.Lat)), -1, 1))))); if (best > 0.999f) return 1;
		int x = (int)Math.Floor((lon + 180) * 2), y = (int)Math.Floor((90 - lat) * 2); float sum = 0, all = 0; for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) { float k = 1f / (1 + i * i + j * j); all += k; sum += k * mask[Mathf.Clamp(y + j, 0, H - 1) * W + ((x + i) % W + W) % W] / 255f; } return Mathf.Max(best, Mathf.SmoothStep(0, 1, Mathf.InverseLerp(0.35f, 0.75f, sum / all)));
	}
	public const float Coast = 0.2f; public static Vector3 Ground(Vector3 d) => d * (R + Coast * Land(Mathf.Atan2(d.z, d.x) * Mathf.Rad2Deg, Mathf.Asin(Mathf.Clamp(d.y, -1, 1)) * Mathf.Rad2Deg));
	static float[] lift; /** How much a space is raised so that no ground shows through it at a coast */
	public static float Lift(int space)
	{
		if (lift == null) { lift = new float[Board.Stops.Count]; foreach (Stop s in Board.Stops) { Vector3 d = Dir(s.Id); float own = Mathf.Sqrt(Ground(d).sqrMagnitude), r = s.Place >= 0 ? 0.055f : 0.042f; Quaternion q = Quaternion.FromToRotation(Vector3.up, d); for (int i = 0; i < 12; i++) lift[s.Id] = Mathf.Max(lift[s.Id], Mathf.Sqrt(Ground((d + q * new Vector3(Mathf.Cos(i * Mathf.PI / 6) * r, 0, Mathf.Sin(i * Mathf.PI / 6) * r)).normalized).sqrMagnitude) - own); } } return lift[space];
	}
	/** Stands on the globe at d and looks toward ahead */
	public static Quaternion Upright(Vector3 d, Vector3 ahead) { Vector3 f = Vector3.ProjectOnPlane(ahead, d); return Quaternion.LookRotation(f.sqrMagnitude < 1e-8f ? Vector3.ProjectOnPlane(new Vector3(0.3f, 0.2f, 1), d) : f, d); }

	/* ---- materials and models ---- */
	static readonly Dictionary<string, Shader> shaders = new Dictionary<string, Shader>(); static Font font; public static Font Type => font != null ? font : font = Resources.Load<Font>("Font");
	public static Material Paint(string kind) { if (!shaders.TryGetValue(kind, out Shader s)) shaders[kind] = s = Resources.Load<Shader>("Shaders/" + kind); return new Material(s); }
	static Material toy; /** the one material of the whole world */ public static Material Toy => toy != null ? toy : toy = Paint("Toy");
	public static GameObject Thing(string name, Transform on, Mesh mesh, params Material[] m) { GameObject g = new GameObject(name); if (on != null) { g.transform.SetParent(on, false); g.layer = on.gameObject.layer; } g.AddComponent<MeshFilter>().sharedMesh = mesh; g.AddComponent<MeshRenderer>().sharedMaterials = m; return g; }

	/* ---- photographs: each comes when it is first needed, the start stays light ---- */
	sealed class Shot { public Texture2D T; public bool Failed; public readonly List<Action<Texture2D>> Wait = new List<Action<Texture2D>>(); } static readonly Dictionary<string, Shot> shots = new Dictionary<string, Shot>();
	public static MonoBehaviour Runner;
	/** then is called when the picture is there; never when it cannot be loaded (the card keeps its blue sky and its name) */
	public static void Photo(string key, Action<Texture2D> then) { if (key == "panama") return; /* has no photograph */ if (!shots.TryGetValue(key, out Shot s)) { shots[key] = s = new Shot(); s.Wait.Add(then); Runner.StartCoroutine(Fetch(key, s)); return; } if (s.T != null) then(s.T); else if (!s.Failed) s.Wait.Add(then); }
	static IEnumerator Fetch(string key, Shot s)
	{
		using (UnityWebRequest q = UnityWebRequestTexture.GetTexture(Local("photos/" + key + ".jpg"), false))
		{ yield return q.SendWebRequest(); if (q.result != UnityWebRequest.Result.Success) { s.Failed = true; s.Wait.Clear(); Debug.LogWarning("photo " + key + ": " + q.error); yield break; } s.T = DownloadHandlerTexture.GetContent(q); s.T.wrapMode = TextureWrapMode.Clamp; if (SystemInfo.SupportsTextureFormat(TextureFormat.DXT1)) s.T.Compress(true); foreach (Action<Texture2D> f in s.Wait) f(s.T); s.Wait.Clear(); }
	}
	public static string Local(string file) { string p = Application.streamingAssetsPath + "/" + file; return p.Contains("://") ? p : "file://" + p; }
	public static string PlaceKey(int place) => Data.PLACES[place].Key; public static string CardKey(int c, bool open) => !open ? "c-back" : Cards.IsVehicle(c) ? "c-" + Cards.Def(c).Key : "c-" + c;
	public static int[] Recent() { List<int> o = new List<int>(); foreach (string s in PlayerPrefs.GetString("recent", "").Split(' ')) if (int.TryParse(s, out int i) && i >= 0 && i < Data.MINIS.Length) o.Add(i); return o.ToArray(); }
	public static void Remember(int mini) { List<int> o = new List<int>(Recent()); o.Remove(mini); o.Add(mini); if (o.Count > 30) o.RemoveRange(0, o.Count - 30); PlayerPrefs.SetString("recent", string.Join(" ", o)); }
}
/** Painted corners and triangles that become one mesh. Everything that stands still on the globe is melted into a few of these: few draw calls. */
public sealed class Clay
{
	sealed class Toy { public Vector3[] V, N; public Color32[] C; public int[] T; } static Dictionary<string, Toy> toys; readonly List<Vector3> v = new List<Vector3>(), n = new List<Vector3>(); readonly List<Color32> c = new List<Color32>(); readonly List<Vector2> uv = new List<Vector2>(); readonly List<int> t = new List<int>(); public int Corners => v.Count; public int Triangles => t.Count / 3;
	public int Dot(Vector3 at, Vector3 normal, Color color, Vector2 u = default) { v.Add(at); n.Add(normal); c.Add(color); uv.Add(u); return v.Count - 1; }
	/** The side the corners look to becomes the visible one */
	public void Tri(int a, int b, int d) { if (Vector3.Dot(Vector3.Cross(v[b] - v[a], v[d] - v[a]), n[a] + n[b] + n[d]) < 0) { int x = b; b = d; d = x; } t.Add(a); t.Add(b); t.Add(d); }
	public Vector3 At(int i) => v[i]; public void Bend(int i, Vector3 normal) => n[i] = normal;
	public static Color Gloss(Color k, float a) { k.a = a; return k; }
	/** A ball, squeezed by the matrix */
	public Clay Ball(Matrix4x4 m, Color k, int round = 12, int high = 8)
	{
		Matrix4x4 q = m.inverse.transpose; int b = v.Count; for (int y = 0; y <= high; y++) for (int x = 0; x <= round; x++) { float a = Mathf.PI * y / high, o = 2 * Mathf.PI * x / round; Vector3 p = new Vector3(Mathf.Sin(a) * Mathf.Cos(o), Mathf.Cos(a), Mathf.Sin(a) * Mathf.Sin(o)); Dot(m.MultiplyPoint3x4(p * 0.5f), q.MultiplyVector(p).normalized, k); }
		for (int y = 0; y < high; y++) for (int x = 0; x < round; x++) { int i = b + y * (round + 1) + x; if (y > 0) Tri(i, i + 1, i + round + 2); if (y < high - 1) Tri(i, i + round + 2, i + round + 1); } return this;
	}
	/** Turned on a lathe around y: pairs of radius and height from the bottom up, every edge stays an edge */
	public Clay Lathe(Matrix4x4 m, int round, Color[] k, params float[] rh)
	{
		Matrix4x4 q = m.inverse.transpose; for (int s = 0; s + 3 < rh.Length; s += 2) { float r0 = rh[s], h0 = rh[s + 1], r1 = rh[s + 2], h1 = rh[s + 3]; Vector2 e = new Vector2(h1 - h0, r0 - r1).normalized; int b = v.Count; Color col = k[Mathf.Min(k.Length - 1, s / 2)]; for (int x = 0; x <= round; x++) { float o = 2 * Mathf.PI * x / round, cx = Mathf.Cos(o), sx = Mathf.Sin(o); Vector3 nn = q.MultiplyVector(new Vector3(cx * e.x, e.y, sx * e.x)).normalized; Dot(m.MultiplyPoint3x4(new Vector3(cx * r0, h0, sx * r0)), nn, col); Dot(m.MultiplyPoint3x4(new Vector3(cx * r1, h1, sx * r1)), nn, col); } for (int x = 0; x < round; x++) { int i = b + x * 2; if (r0 > 0) Tri(i, i + 1, i + 2); if (r1 > 0) Tri(i + 1, i + 3, i + 2); } } return this;
	}
	/** A soft dark round spot on the ground */
	public Clay Spot(Vector3 at, Vector3 up, float r, float dark) { Quaternion q = Quaternion.FromToRotation(Vector3.up, up); int m = Dot(at, up, new Color(0.02f, 0.08f, 0.14f, dark)), b = v.Count; for (int i = 0; i < 14; i++) { float o = 2 * Mathf.PI * i / 14; Dot(at + q * new Vector3(Mathf.Cos(o) * r, 0, Mathf.Sin(o) * r), up, new Color(0.02f, 0.08f, 0.14f, 0)); } for (int i = 0; i < 14; i++) Tri(m, b + i, b + (i + 1) % 14); return this; }
	/** A model from Resources/models.bytes. Its largest side is 1, it stands on zero and looks along z. */
	public bool Model(string name, Matrix4x4 m, Color? tint = null, float gloss = 0.12f)
	{
		if (toys == null) Unpack(); if (!toys.TryGetValue(name, out Toy a)) return false; Matrix4x4 q = m.inverse.transpose; int b = v.Count; Color k = tint ?? Color.white; for (int i = 0; i < a.V.Length; i++) { Color x = a.C[i]; Dot(m.MultiplyPoint3x4(a.V[i]), q.MultiplyVector(a.N[i]).normalized, new Color(x.r * k.r, x.g * k.g, x.b * k.b, gloss)); } foreach (int i in a.T) t.Add(b + i); return true;
	}
	static void Unpack()
	{
		toys = new Dictionary<string, Toy>(); TextAsset f = Resources.Load<TextAsset>("models"); if (f == null) return; using (BinaryReader r = new BinaryReader(new MemoryStream(f.bytes)))
		{
			for (int all = r.ReadUInt16(); all > 0; all--) { string name = System.Text.Encoding.UTF8.GetString(r.ReadBytes(r.ReadByte())); int nv = r.ReadUInt16(), ni = r.ReadInt32(); Toy a = new Toy { V = new Vector3[nv], N = new Vector3[nv], C = new Color32[nv], T = new int[ni] }; for (int i = 0; i < nv; i++) a.V[i] = new Vector3(r.ReadUInt16() / 30000f - 1, r.ReadUInt16() / 30000f, r.ReadUInt16() / 30000f - 1); for (int i = 0; i < nv; i++) { a.N[i] = new Vector3(r.ReadSByte(), r.ReadSByte(), r.ReadSByte()) / 126f; a.C[i] = new Color32(r.ReadByte(), r.ReadByte(), r.ReadByte(), 255); } for (int i = 0; i < ni; i++) a.T[i] = r.ReadUInt16(); toys[name] = a; }
		}
	}
	public Mesh Bake() { Mesh m = new Mesh(); if (v.Count > 65535) m.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32; m.SetVertices(v); m.SetNormals(n); m.SetColors(c); m.SetUVs(0, uv); m.SetTriangles(t, 0); m.UploadMeshData(true); return m; }
	/** Two materials: the first count of triangles belong to the first */
	public static Mesh Bake(Clay a, Clay b) { int k = a.v.Count, s = a.t.Count; Clay x = new Clay(); x.v.AddRange(a.v); x.v.AddRange(b.v); x.n.AddRange(a.n); x.n.AddRange(b.n); x.c.AddRange(a.c); x.c.AddRange(b.c); x.uv.AddRange(a.uv); x.uv.AddRange(b.uv); Mesh m = new Mesh(); m.SetVertices(x.v); m.SetNormals(x.n); m.SetColors(x.c); m.SetUVs(0, x.uv); m.subMeshCount = 2; m.SetTriangles(a.t, 0); m.SetTriangles(b.t.ConvertAll(i => i + k), 1); return m; }
	public static Matrix4x4 Put(Vector3 at, Vector3 size, Quaternion? turn = null) => Matrix4x4.TRS(at, turn ?? Quaternion.identity, size);
}
}
