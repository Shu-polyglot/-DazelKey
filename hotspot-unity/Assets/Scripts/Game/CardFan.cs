using System;
using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** What is on a card. Big: a number or range. Small: a name. Turns: it comes face down and turns over by itself. */
public sealed class Face { public string Photo = "", Big = "", Small = ""; public bool Gold, Usable = true, Turns; }
/** Hand: a fan, the first tap lifts, the second plays. Show: large in the middle of a page. Pile: an album, the top one goes to the bottom. */
public enum Spread { Hand, Show, Pile }
/** All cards of the game are solid slabs with their own camera. A flick does exactly what a tap does: Play is called in one place only. */
public sealed class CardFan : MonoBehaviour
{
	sealed class One { public Face Face; public Tactile Hold = new Tactile(); public Transform T; public GameObject Below; public Material Edge, Photo; public float Enter, Raise, Turn, W; public Vector2 Middle; }
	const int Layer = 8; const float Depth = 10, Ratio = 1.4f, Px = 390; readonly List<One> cards = new List<One>(); readonly List<int> order = new List<int>(); Spread spread; bool ask; Action<int> play, lift; int chosen = -1, held = -1, flying = -1; Camera cam; Transform curtain; Material cloth; float clock;
	public bool Empty => cards.Count == 0; public int Chosen => chosen; public Camera Eye => cam; static Mesh slab, below, back; float Scale => Mathf.Min(UnityEngine.Screen.width, UnityEngine.Screen.height * 0.62f) / Px;
	public void Build()
	{
		gameObject.layer = Layer; cam = gameObject.AddComponent<Camera>(); cam.clearFlags = CameraClearFlags.Depth; cam.cullingMask = 1 << Layer; cam.depth = 1; cam.fieldOfView = 26; cam.nearClipPlane = 1; cam.farClipPlane = 40; cam.allowHDR = false; Clay c = new Clay(); Color w = Color.white; int a = c.Dot(new Vector3(-1, -1, 0), Vector3.back, w), b = c.Dot(new Vector3(1, -1, 0), Vector3.back, w), d = c.Dot(new Vector3(1, 1, 0), Vector3.back, w), e = c.Dot(new Vector3(-1, 1, 0), Vector3.back, w); c.Tri(a, b, d); c.Tri(a, d, e); cloth = Kit.Paint("Flat"); cloth.renderQueue = 2900; curtain = Kit.Thing("Curtain", transform, c.Bake(), cloth).transform; curtain.localPosition = new Vector3(0, 0, 30); curtain.localScale = new Vector3(40, 40, 1); curtain.gameObject.SetActive(false);
	}
	/** The page behind the cards, over the whole picture */
	public void Curtain(Color c) { curtain.gameObject.SetActive(c.a > 0.003f); cloth.SetColor("_Color", c); }

	/* ---- the slab: photograph, bevelled edge, two loose sheets below, a printed back ---- */
	static List<Vector2> Outline(float w, float h, float r) { List<Vector2> p = new List<Vector2>(); for (int q = 0; q < 4; q++) for (int k = 0; k <= 6; k++) { float t = (q + k / 6f) * Mathf.PI / 2; p.Add(new Vector2((q == 0 || q == 3 ? 1 : -1) * (w / 2 - r) + Mathf.Cos(t) * r, (q < 2 ? 1 : -1) * (h / 2 - r) + Mathf.Sin(t) * r)); } return p; }
	static void Lid(Clay c, List<Vector2> p, float z, Vector3 look, Color k, Matrix4x4 m) { Vector3 n = m.MultiplyVector(look).normalized; int mid = c.Dot(m.MultiplyPoint3x4(new Vector3(0, 0, z)), n, k, new Vector2(0.5f, 0.5f)), b = c.Corners; foreach (Vector2 q in p) c.Dot(m.MultiplyPoint3x4(new Vector3(q.x, q.y, z)), n, k, new Vector2(0.5f + q.x * (look.z < 0 ? 1 : -1), 0.5f + q.y / Ratio)); for (int i = 0; i < p.Count; i++) c.Tri(mid, b + i, b + (i + 1) % p.Count); }
	static void Wall(Clay c, List<Vector2> p, float z0, List<Vector2> q, float z1, Color k, Matrix4x4 m) { for (int i = 0; i < p.Count; i++) { int j = (i + 1) % p.Count; Vector3 a = new Vector3(p[i].x, p[i].y, z0), b = new Vector3(p[j].x, p[j].y, z0), d = new Vector3(q[i].x, q[i].y, z1), e = new Vector3(q[j].x, q[j].y, z1), n = m.MultiplyVector(Vector3.Cross(b - a, d - a)).normalized; if (Vector3.Dot(n, m.MultiplyVector(a + b)) < 0) n = -n; int s = c.Dot(m.MultiplyPoint3x4(a), n, k); c.Dot(m.MultiplyPoint3x4(b), n, k); c.Dot(m.MultiplyPoint3x4(d), n, k); c.Dot(m.MultiplyPoint3x4(e), n, k); c.Tri(s, s + 1, s + 3); c.Tri(s, s + 3, s + 2); } }
	static void Shapes()
	{
		if (slab != null) return; List<Vector2> big = Outline(1, Ratio, 0.1f), low = Outline(0.93f, Ratio - 0.07f, 0.075f); Color w = Clay.Gloss(Color.white, 0.5f); Matrix4x4 I = Matrix4x4.identity; Clay front = new Clay(), edge = new Clay(); Lid(front, low, -0.055f, Vector3.back, w, I); Wall(edge, big, 0.02f, big, -0.035f, w, I); Wall(edge, big, -0.035f, low, -0.055f, w, I); slab = Clay.Bake(front, edge); Clay r = new Clay(); Lid(r, big, 0.02f, Vector3.forward, w, I); back = r.Bake();
		Clay s = new Clay(); for (int k = 0; k < 2; k++) { Color paper = Clay.Gloss(Kit.Hex(k == 0 ? "#efe2c0" : "#dccba2"), 0.1f); Matrix4x4 m = Clay.Put(new Vector3(k == 0 ? 0.025f : -0.03f, -0.03f - 0.012f * k, 0.05f + 0.04f * k), Vector3.one, Quaternion.Euler(0, 0, k == 0 ? -2.6f : 3.6f)); Lid(s, big, -0.012f, Vector3.back, paper, m); Wall(s, big, 0.012f, big, -0.012f, paper * 0.86f, m); } below = s.Bake();
	}
	static Mesh soft; static Mesh Soft() { if (soft != null) return soft; Clay c = new Clay(); List<Vector2> a = Outline(0.8f, 1.2f, 0.12f), b = Outline(1.35f, 1.75f, 0.35f); int m = c.Dot(Vector3.zero, Vector3.back, new Color(0, 0.05f, 0.1f, 0.5f)), s = c.Corners; foreach (Vector2 p in a) c.Dot(p, Vector3.back, new Color(0, 0.05f, 0.1f, 0.5f)); foreach (Vector2 p in b) c.Dot(p, Vector3.back, new Color(0, 0.05f, 0.1f, 0)); int n = a.Count; for (int i = 0; i < n; i++) { int j = (i + 1) % n; c.Tri(m, s + i, s + j); c.Tri(s + i, s + j, s + n + j); c.Tri(s + i, s + n + j, s + n + i); } return soft = c.Bake(); }
	static void Letters(Transform on, string text, float y, float high, float wide) { if (text == "") return; for (int k = 0; k < 2; k++) { GameObject g = new GameObject("Letters"); g.layer = Layer; g.transform.SetParent(on, false); g.transform.localPosition = new Vector3(k == 0 ? 0.012f : 0, y - (k == 0 ? 0.014f : 0), k == 0 ? -0.06f : -0.075f); TextMesh t = g.AddComponent<TextMesh>(); t.font = Kit.Type; t.fontSize = 64; t.anchor = TextAnchor.MiddleCenter; t.alignment = TextAlignment.Center; t.text = text; t.color = k == 0 ? new Color(0, 0.08f, 0.14f, 0.75f) : Color.white; float m = Mathf.Max(0.55f, Width(text)); t.characterSize = Mathf.Min(high, wide / m) * 10 / 64; Material p = Kit.Paint("Text"); p.mainTexture = Kit.Type.material.mainTexture; g.GetComponent<MeshRenderer>().sharedMaterial = p; } }
	/** In heights of a letter */
	static float Width(string s) { float w = 0; foreach (char c in s) w += c > 0x2000 ? 1.02f : c == ' ' || c == '·' || c == '.' ? 0.35f : 0.64f; return w; }

	public void Clear() { foreach (One c in cards) { Destroy(c.Edge); Destroy(c.Photo); Destroy(c.T.gameObject); } cards.Clear(); order.Clear(); chosen = held = flying = -1; play = lift = null; }
	/** confirm: the first tap lifts the card and shows where it leads, the second one plays it. A flick plays at once. */
	public void Deal(List<Face> faces, Spread how, bool confirm, Action<int> onPlay, Action<int> onLift = null)
	{
		Clear(); Shapes(); spread = how; ask = confirm; play = onPlay; lift = onLift; for (int i = 0; i < faces.Count; i++)
		{
			Face f = faces[i]; One c = new One { Face = f, Enter = Kit.Calm ? 1 : -0.14f * i, Turn = f.Turns && !Kit.Calm ? 180 : 0 }; c.Hold.Calm = Kit.Calm; c.Hold.Allowed = how == Spread.Hand ? Tactile.Way.Up : Tactile.Way.Any; c.Photo = Kit.Paint("Photo"); c.Photo.SetColor("_Color", f.Usable ? Color.white : new Color(0.42f, 0.44f, 0.5f)); c.Edge = Kit.Paint("Toy"); c.Edge.SetFloat("_Near", 1); c.Edge.SetColor("_Color", Kit.Hex(f.Gold ? "#f0b63c" : "#fffaf0"));
			c.T = Kit.Thing("Card", transform, slab, c.Photo, c.Edge).transform; Material paper = Kit.Paint("Toy"), rear = Kit.Paint("Photo"), dark = Kit.Paint("Flat"); paper.SetFloat("_Near", 1); dark.SetColor("_Color", Color.white); dark.renderQueue = 2950; c.Below = Kit.Thing("Sheets", c.T, below, paper); Kit.Thing("Back", c.T, back, rear); Transform sh = Kit.Thing("Shadow", c.T, Soft(), dark).transform; sh.localPosition = new Vector3(0.05f, -0.09f, 0.35f); Letters(c.T, f.Big, f.Small == "" ? -0.42f : 0.36f, 0.34f, 0.8f); Letters(c.T, f.Small, -0.52f, 0.15f, 0.84f); Fill(c.Photo, f.Photo); Fill(rear, "c-back"); cards.Add(c); order.Add(i);
		}
		if (faces.Count > 0) Sound.Play("deal"); Pose(0);
	}
	static void Fill(Material m, string key) { if (key != "") Kit.Photo(key, t => { if (m == null) return; m.mainTexture = t; m.SetFloat("_Ready", 1); }); }
	/** Where a card rests, in pixels from the upper left */
	Vector2 Rest(int slot, int n, out float w, out float tilt)
	{
		float W = UnityEngine.Screen.width, H = UnityEngine.Screen.height, k = slot - (n - 1) / 2f; bool tall = H > W; if (spread == Spread.Show) { w = n == 1 ? Mathf.Min(W * 0.56f, H * 0.29f) : Mathf.Min(W * 0.29f, H * 0.22f); tilt = n == 1 ? 1.6f : k * 3; return new Vector2(W / 2 + k * w * 1.1f, H * 0.52f + k * k * w * 0.05f); }
		if (spread == Spread.Pile) { w = Mathf.Min(W * 0.34f, H * 0.17f); tilt = slot == 0 ? 0 : (slot % 2 == 0 ? 3.5f : -4.5f) * (1 + slot * 0.2f); return new Vector2(W / 2 + (slot % 2 == 0 ? 1 : -1) * slot * w * 0.045f, H * 0.735f - slot * w * 0.02f); }
		float room = Mathf.Min(W * 0.95f, H * (tall ? 1 : 0.95f)); w = Mathf.Min(H * (tall ? 0.125f : 0.17f), room / (n * 0.86f + 0.2f)); tilt = k * (n > 1 ? 3.2f : 0); return new Vector2(W / 2 + k * w * 0.9f, H * (tall ? 0.8f : 0.765f) + k * k * w * 0.03f);
	}
	/* LateUpdate: after the finger of this frame */
	void LateUpdate() => Pose(Time.deltaTime);
	void Pose(float dt)
	{
		clock = Time.unscaledTime; float W = UnityEngine.Screen.width, H = UnityEngine.Screen.height, unit = 2 * Depth * Mathf.Tan(cam.fieldOfView * Mathf.Deg2Rad / 2) / H, sc = Scale; int gone = -1, n = cards.Count;
		for (int i = 0; i < n; i++)
		{
			One c = cards[i]; int slot = order.IndexOf(i); if (dt > 0 && c.Hold.Tick(dt, clock)) gone = i; c.Enter = Mathf.Min(1, c.Enter + dt * 2.4f); c.Raise = Mathf.Lerp(c.Raise, i == chosen ? 1 : 0, 1 - Mathf.Exp(-dt * 11)); if (c.Face.Turns && c.Enter >= 1) c.Turn = Mathf.Lerp(c.Turn, 0, 1 - Mathf.Exp(-dt * 5)); if (c.Turn < 0.5f) c.Turn = 0;
			Vector2 p = Rest(slot, n, out float w, out float tilt); float ease = 1 - Mathf.Pow(1 - Mathf.Clamp01(c.Enter), 3), grip = c.Hold.Held ? 1 : 0; c.W = w; c.Middle = p - new Vector2(0, w * 0.3f * c.Raise); p = c.Middle + new Vector2((float)c.Hold.X.X, (float)c.Hold.Y.X) * sc + new Vector2(0, (1 - ease) * w * 2.6f); float z = Depth - (n - slot) * 0.02f - 0.9f * grip - 0.35f * c.Raise - (c.Hold.Flying ? 1 : 0), fit = z / Depth, float_ = Kit.Calm || spread == Spread.Pile ? 0 : Mathf.Sin(clock * 1.3f + i) * 2.2f;
			c.T.localPosition = new Vector3((p.x - W / 2) * unit * fit, (H / 2 - p.y) * unit * fit, z); c.T.localRotation = Quaternion.Euler((float)c.Hold.TiltX.X + 7 - 7 * c.Raise + float_ * 0.5f, (float)c.Hold.TiltY.X + float_ + c.Turn, -(tilt * (1 - c.Raise) + (float)c.Hold.Turn.X)); c.T.localScale = Vector3.one * (w * unit * fit * (1 + 0.1f * c.Raise + 0.08f * grip) * Mathf.Max(0.02f, (float)c.Hold.Alpha)); c.Below.SetActive(c.Turn < 60 && spread != Spread.Pile); c.Edge.SetColor("_Glow", i == chosen ? Kit.Hex("#ffd34a") * 0.45f : Color.clear);
		}
		if (gone >= 0) { flying = -1; Fire(gone); }
	}
	/* ---- finger, mouse, keys. Positions are pixels from the upper left. ---- */
	public bool Down(Vector2 p)
	{
		if (flying >= 0) return true; held = -1; for (int s = spread == Spread.Pile ? 0 : cards.Count - 1; s >= 0 && s < cards.Count; s += spread == Spread.Pile ? cards.Count : -1) { int i = order[s]; One c = cards[i]; if (c.Enter < 0.6f || Mathf.Abs(p.x - c.Middle.x) > c.W / 2 || Mathf.Abs(p.y - c.Middle.y) > c.W * Ratio / 2) continue; held = i; float k = Scale; c.Hold.Down(p.x / k, p.y / k, Time.unscaledTime, c.Middle.x / k, c.Middle.y / k, c.W / k, c.W * Ratio / k); return true; } return false;
	}
	public void Move(Vector2 p) { if (held >= 0 && held < cards.Count) cards[held].Hold.Move(p.x / Scale, p.y / Scale, Time.unscaledTime); }
	public void Up()
	{
		int i = held; held = -1; if (i < 0 || i >= cards.Count) return; Tactile.End e = cards[i].Hold.Up(Time.unscaledTime); if (e == Tactile.End.Tap) Tap(i); else if (e == Tactile.End.Flick && cards[i].Face.Usable) { if (chosen != i) { chosen = i; lift?.Invoke(i); } Sound.Play("flip"); if (Kit.Calm) Fire(i); else { flying = i; cards[i].Hold.Fly(); } }
	}
	public void Cancel() { if (held >= 0 && held < cards.Count) cards[held].Hold.Cancel(); held = -1; }
	void Tap(int i) { if (!cards[i].Face.Usable) return; if (!ask || chosen == i) { Sound.Play("card"); Fire(i); return; } chosen = i; Sound.Play("lift"); lift?.Invoke(i); }
	/** The only place where a card is played */
	void Fire(int i) { if (spread == Spread.Pile) { if (order.Count > 1) { order.Remove(i); order.Add(i); cards[i].Enter = Kit.Calm ? 1 : 0; } cards[i].Hold = new Tactile { Calm = Kit.Calm, Allowed = Tactile.Way.Any }; chosen = -1; return; } play?.Invoke(i); }
	public void Key(int step, bool go) { if (cards.Count == 0 || flying >= 0) return; if (spread == Spread.Pile) { Fire(order[0]); return; } if (go) { if (chosen >= 0 || !ask) { int i = Mathf.Max(0, chosen); if (cards[i].Face.Usable) Fire(i); } return; } int n = cards.Count; chosen = chosen < 0 ? (step > 0 ? 0 : n - 1) : (chosen + step + n) % n; Face f = cards[chosen].Face; Web.Say((f.Small + " " + f.Big).Trim()); lift?.Invoke(chosen); }
}
}
