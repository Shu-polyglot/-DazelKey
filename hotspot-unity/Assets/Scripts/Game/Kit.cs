using System;
using System.Collections.Generic;
using System.IO;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** Colors, places on the map, materials and models: what the other files need */
public static class Kit
{
	static int calm = -1;
	/** Reduced motion, from the browser */
	public static bool Calm { get { if (calm < 0) calm = Web.Calm() ? 1 : 0; return calm == 1; } }
	public static Color Hex(string s) { int v = Convert.ToInt32(s.Substring(1), 16); return s.Length == 4 ? new Color((v >> 8 & 15) / 15f, (v >> 4 & 15) / 15f, (v & 15) / 15f) : new Color((v >> 16 & 255) / 255f, (v >> 8 & 255) / 255f, (v & 255) / 255f); }
	/* ---- the ground ---- */
	static Earth earth; public static Earth Earth => earth ??= new Earth(Resources.Load<TextAsset>("earth").bytes);
	static float Edge(double d) => Mathf.Clamp01((float)d / 2); /** On the ground of the flat map; the land sinks to the sea at the frame */
	public static Vector3 Ground(double x, double z) { double lat = Flat.Lat(z); return new Vector3((float)x, Earth.Height(Flat.Lon(x), lat) * Edge(Flat.North - lat) * Edge(lat - Flat.South) * Edge((Flat.Width / 2 - Math.Abs(x)) / Flat.Side), (float)z); } public static Vector3 Stand(double lon, double lat) => Ground(Flat.X(lon), Flat.Z(lat));
	static float[] lift; /** How high a space lies so that no ground shows through it at a coast or in the mountains */
	public static Vector3 Space(int space)
	{
		if (lift == null) { lift = new float[Board.Stops.Count]; foreach (Stop s in Board.Stops) { float r = s.Place >= 0 ? 0.36f : 0.27f; lift[s.Id] = Ground(s.X, s.Z).y; for (int i = 0; i < 12; i++) lift[s.Id] = Mathf.Max(lift[s.Id], Ground(s.X + Mathf.Cos(i * Mathf.PI / 6) * r, s.Z + Mathf.Sin(i * Mathf.PI / 6) * r).y); } } Stop o = Board.Stops[space]; return new Vector3((float)o.X, lift[space], (float)o.Z);
	}
	public static Quaternion Turn(float degrees) => Quaternion.Euler(0, degrees, 0);
	public static Texture2D Sheet(int w, int h, TextureFormat f, byte[] b) { Texture2D t = new Texture2D(w, h, f, false, true); t.LoadRawTextureData(b); t.wrapModeU = f == TextureFormat.RG16 ? TextureWrapMode.Clamp : TextureWrapMode.Repeat; t.wrapModeV = TextureWrapMode.Clamp; t.filterMode = f == TextureFormat.RG16 ? FilterMode.Point : FilterMode.Bilinear; t.Apply(false, true); return t; }

	/* ---- materials and models ---- */
	static readonly Dictionary<string, Shader> shaders = new Dictionary<string, Shader>();
	public static Material Paint(string kind) { if (!shaders.TryGetValue(kind, out Shader s)) shaders[kind] = s = Resources.Load<Shader>("Shaders/" + kind); return new Material(s); }
	static Material toy; /** the one material of the whole world */ public static Material Toy => toy != null ? toy : toy = Paint("Toy");
	public static GameObject Thing(string name, Transform on, Mesh mesh, params Material[] m) { GameObject g = new GameObject(name); if (on != null) { g.transform.SetParent(on, false); g.layer = on.gameObject.layer; } g.AddComponent<MeshFilter>().sharedMesh = mesh; g.AddComponent<MeshRenderer>().sharedMaterials = m; return g; }
}
/** Painted corners and triangles that become one mesh. Everything that stands still on the map is melted into a few of these: few draw calls. */
public sealed class Clay
{
	sealed class Toy { public Vector3[] V, N; public Color32[] C; public int[] T; } static Dictionary<string, Toy> toys; readonly List<Vector3> v = new List<Vector3>(), n = new List<Vector3>(); readonly List<Color32> c = new List<Color32>(); readonly List<Vector2> uv = new List<Vector2>(); readonly List<int> t = new List<int>(); public int Corners => v.Count; /** What it is made of, for the Place shader: pattern and its measure */ public Vector2 Of; public List<Vector3> Points => v; public List<int> Sides => t; public int Triangles => t.Count / 3;
	public int Dot(Vector3 at, Vector3 normal, Color color, Vector2 u = default) { v.Add(at); n.Add(normal); c.Add(color); uv.Add(u.x == 0 && u.y == 0 ? Of : u); return v.Count - 1; }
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
	/** Four corners in a round; the side it looks to */
	public Clay Quad(Vector3 a, Vector3 b, Vector3 d, Vector3 e, Vector3 look, Color k) { int i = Dot(a, look, k); Dot(b, look, k); Dot(d, look, k); Dot(e, look, k); Tri(i, i + 1, i + 2); Tri(i, i + 2, i + 3); return this; }
	/** A box around the middle of the matrix; each side flat. top: how much smaller it is above */
	public Clay Box(Matrix4x4 m, Color k, float top = 1)
	{
		Vector3 P(int x, int y, int z) => m.MultiplyPoint3x4(new Vector3(x * 0.5f * (y > 0 ? top : 1), y * 0.5f, z * 0.5f * (y > 0 ? top : 1))); Vector3 mid = m.MultiplyPoint3x4(Vector3.zero);
		void Side(Vector3 a, Vector3 b, Vector3 d, Vector3 e) { Vector3 n = Vector3.Cross(b - a, d - a).normalized; Quad(a, b, d, e, Vector3.Dot(n, (a + d) * 0.5f - mid) < 0 ? -n : n, k); }
		for (int s = -1; s <= 1; s += 2) { Side(P(s, -1, -1), P(s, -1, 1), P(s, 1, 1), P(s, 1, -1)); Side(P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)); Side(P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)); } return this;
	}
	public Clay Box(Vector3 mid, Vector3 size, Color k) => Box(Put(mid, size), k);
	/** A beam from a to b */
	public Clay Bar(Vector3 a, Vector3 b, float wide, Color k, float high = 0) { Vector3 d = b - a; float l = Mathf.Sqrt(d.sqrMagnitude); if (l < 1e-4f) return this; return Box(Put((a + b) * 0.5f, new Vector3(wide, high > 0 ? high : wide, l), Quaternion.LookRotation(d, Mathf.Abs(d.y) > l * 0.99f ? new Vector3(0, 0, 1) : Vector3.up)), k); }
	/** A bent surface from a formula of two numbers from 0 to 1; look: the way it faces, about. along: the measure of the pattern, from the same numbers */
	public Clay Cloth(int nu, int nv, Func<float, float, Vector3> f, Func<float, float, Vector3> look, Color k, float kind = 0, Func<float, float, float> along = null)
	{
		int b = v.Count; const float e = 0.01f; for (int y = 0; y <= nv; y++) for (int x = 0; x <= nu; x++) { float p = (float)x / nu, q = (float)y / nv; Vector3 n = Vector3.Cross(f(Mathf.Min(1, p + e), q) - f(Mathf.Max(0, p - e), q), f(p, Mathf.Min(1, q + e)) - f(p, Mathf.Max(0, q - e))).normalized; if (Vector3.Dot(n, look(p, q)) < 0) n = -n; Dot(f(p, q), n, k, new Vector2(kind, along == null ? 0 : along(p, q))); }
		for (int y = 0; y < nv; y++) for (int x = 0; x < nu; x++) { int i = b + y * (nu + 1) + x; Tri(i, i + 1, i + nu + 2); Tri(i, i + nu + 2, i + nu + 1); } return this;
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
	public static Matrix4x4 Put(Vector3 at, Vector3 size, Quaternion? turn = null) => Matrix4x4.TRS(at, turn ?? Quaternion.identity, size);
}
}
