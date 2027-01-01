using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/**
 * The eyes of the visitor. Over the map the camera looks down at 55 degrees: drag moves the map, two fingers or the wheel go nearer, a tap on a landmark goes there.
 * In a place one stands on the ground: drag looks around, a tap on the ground walks there, the arrow of the page (or Escape) leads back.
 */
public sealed class View : MonoBehaviour
{
	public const float Tilt = 55; const float Wide = 35; public static readonly Vector3 MapSun = new Vector3(-0.66f, 0.70f, -0.27f).normalized;
	enum Mode { Map, Fly, Near, Place } Mode mode = Mode.Map; Camera eye; GameObject map; Material poster, real, veil; Transform sheet; Scene scene; int place = -1;
	Vector3 at, speed, grab; float far = -1, want, white, t; bool back, down, moved, press; Vector3 from; Vector2 last; float yaw, pitch, turnYaw, turnPitch, pinch; int w, h; Vector3 feet, goal; bool walk; float step; float stuck;
	float nearYaw, nearPitch = 24, fitAll, fitHigh, midAll, midHigh; const float Close = 3.3f;
	/* for the checks */ public int Here => mode == Mode.Map ? -1 : place; public bool Inside => mode == Mode.Place; public float Far => far; public Vector3 Feet => feet;

	public void Build(GameObject world)
	{
		foreach (Camera c in Camera.allCameras) Destroy(c.gameObject); map = world; eye = gameObject.AddComponent<Camera>(); eye.clearFlags = CameraClearFlags.Skybox; eye.allowHDR = false; poster = Kit.Paint("Sky"); real = Kit.Paint("Sky"); real.SetFloat("_Real", 1); veil = Kit.Paint("Flat");
		Clay q = new Clay(); q.Quad(new Vector3(-9, -9, 0), new Vector3(9, -9, 0), new Vector3(9, 9, 0), new Vector3(-9, 9, 0), new Vector3(0, 0, -1), Color.white); sheet = Kit.Thing("Veil", transform, q.Bake(), veil).transform; sheet.localPosition = new Vector3(0, 0, 1); veil.renderQueue = 4000;
		Outside(); int first = Asked(); if (first >= 0) { place = first; Fit(); at = Held(Map.Toy(first)); if (Places.Has(first)) { white = 1; Enter(); } else { mode = Mode.Near; at = Map.Toy(first); far = want = fitHigh; } } LateUpdate();
	}
	/** An address that ends in #tokyo opens there */
	static int Asked() { string u = Application.absoluteURL ?? ""; int i = u.IndexOf('#'); if (i >= 0) for (int k = 0; k < Data.PLACES.Length; k++) if (Data.PLACES[k].Toy == u.Substring(i + 1)) return k; return -1; }
	void Outside() { map.SetActive(true); if (scene != null) scene.Root.SetActive(false); scene = null; RenderSettings.skybox = poster; Shader.SetGlobalVector("_HsSun", MapSun); Web.Place(false); }
	void Enter() { scene = Places.Get(place); scene.Root.SetActive(true); map.SetActive(false); RenderSettings.skybox = real; Shader.SetGlobalVector("_HsSun", scene.Sun); mode = Mode.Place; feet = goal = scene.Start; yaw = scene.Yaw; pitch = scene.Pitch; turnYaw = turnPitch = 0; walk = false; Web.Place(true); }
	/** Called by the button of the page */
	[UnityEngine.Scripting.Preserve] public void Back() { if (mode == Mode.Map || back) return; back = true; if (mode == Mode.Fly) t = 1 - t; else { t = 0; if (mode == Mode.Near) mode = Mode.Fly; } down = false; }

	/* ---- the whole map in the picture, whatever its shape ---- */
	static Quaternion Down => Quaternion.Euler(Tilt, 0, 0); float Aspect => (float)Screen.width / Mathf.Max(1, Screen.height); static float Half => Mathf.Tan(Wide / 2 * Mathf.Deg2Rad);
	static float Row(float z, float d, float mid) { float a = Tilt * Mathf.Deg2Rad, o = z - mid; return o * Mathf.Sin(a) / ((d + o * Mathf.Cos(a)) * Half); } // height in the picture, -1 to 1
	void Fit()
	{
		float lo = (float)Flat.Low - 0.9f, hi = (float)Flat.Top + 0.7f, x = (float)Flat.Width / 2 + 0.8f; float Mid(float d) { float a = lo, b = hi; for (int i = 0; i < 24; i++) { float m = (a + b) / 2; if (Row(hi, d, m) + Row(lo, d, m) > 0) a = m; else b = m; } return (a + b) / 2; }
		bool Fits(float d, bool sides) { float m = Mid(d); return Row(hi, d, m) < 0.96f && (!sides || x / ((d + (lo - m) * Mathf.Cos(Tilt * Mathf.Deg2Rad)) * Half * Aspect) < 0.98f); }
		float Least(bool sides) { float a = 20, b = 400; for (int i = 0; i < 24; i++) { float m = (a + b) / 2; if (Fits(m, sides)) b = m; else a = m; } return b; }
		fitHigh = Least(false); fitAll = Least(true); midHigh = Mid(fitHigh); midAll = Mid(fitAll); bool first = far < 0; w = Screen.width; h = Screen.height; if (first || want > fitAll) { far = want = Aspect >= 1.2f ? fitAll : fitHigh; } if (first) at = new Vector3((float)Flat.X(122), 0, Mid(far));
	}
	Vector3 Held(Vector3 p)
	{
		float k = Mathf.Clamp01(want / fitHigh), mid = want >= fitHigh ? Mathf.Lerp(midHigh, midAll, (want - fitHigh) / Mathf.Max(0.01f, fitAll - fitHigh)) : midHigh, z = (1 - k) * (float)(Flat.Top - Flat.Low) * 0.5f, x = Mathf.Max(0, (float)Flat.Width / 2 + 1.2f - want * Half * Aspect); return new Vector3(Mathf.Clamp(p.x, -x, x), 0, Mathf.Clamp(p.z, mid - z, mid + z));
	}
	Vector3 Ray(Vector2 p) { float k = Mathf.Tan(eye.fieldOfView / 2 * Mathf.Deg2Rad); return (transform.rotation * new Vector3((p.x / Screen.width * 2 - 1) * k * Aspect, (p.y / Screen.height * 2 - 1) * k, 1)).normalized; }
	bool Hit(Vector2 p, out Vector3 g) { Vector3 d = Ray(p), o = transform.position; g = o; if (d.y > -0.01f) return false; g = o + d * (o.y / -d.y); return true; }

	/* ---- fingers ---- */
	void Update()
	{
		float dt = Mathf.Min(Time.unscaledDeltaTime, 0.1f); Vector2 p = Finger(); float unit = Mathf.Min(Screen.width, Screen.height); if (Input.GetKeyDown(KeyCode.Escape)) Back();
		if (Input.touchCount >= 2) { Vector2 a = Input.GetTouch(0).position, b = Input.GetTouch(1).position; float d = Mathf.Max(1, Mathf.Sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))); if (pinch > 0 && mode == Mode.Map) want *= pinch / d; pinch = d; moved = true; down = false; speed = Vector3.zero; } else pinch = 0;
		float wheel = Input.mouseScrollDelta.y; if (wheel != 0 && mode == Mode.Map) want *= Mathf.Exp(-Mathf.Clamp(wheel, -3, 3) * 0.09f); want = Mathf.Clamp(want, 7, fitAll);
		if (Input.GetMouseButtonDown(0) && Input.touchCount < 2) { down = true; moved = false; last = from = p; speed = Vector3.zero; turnYaw = turnPitch = 0; if (mode == Mode.Map) press = Hit(p, out grab); }
		if (down && Input.touchCount < 2)
		{
			Vector2 m = p - last; last = p; if (!moved && (p.x - from.x) * (p.x - from.x) + (p.y - from.y) * (p.y - from.y) > unit * unit * 0.0004f) { moved = true; if (mode == Mode.Map) press = Hit(p, out grab); }
			if (moved && mode == Mode.Map && press && Hit(p, out Vector3 now)) { Vector3 go = grab - now; go.y = 0; Vector3 was = at; at = Held(at + go); transform.position += at - was; if (dt > 0) speed = Vector3.Lerp(speed, (at - was) / dt, 0.4f); }
			else if (moved && (mode == Mode.Near || mode == Mode.Place)) { float k = eye.fieldOfView / Screen.height; if (mode == Mode.Place) { turnYaw = -m.x * k / Mathf.Max(dt, 0.001f); turnPitch = -m.y * k / Mathf.Max(dt, 0.001f); yaw -= m.x * k; pitch -= m.y * k; } else { nearYaw += m.x * k * 2.2f; nearPitch = Mathf.Clamp(nearPitch - m.y * k * 1.4f, 8, 70); } }
			if (!Input.GetMouseButton(0)) { down = false; if (!moved) Tap(p, unit); }
		}
		else { at = mode == Mode.Map ? Held(at + speed * dt) : at; speed *= Mathf.Exp(-dt * 5); yaw += turnYaw * dt; pitch += turnPitch * dt; float q = Mathf.Exp(-dt * 6); turnYaw *= q; turnPitch *= q; }
		if (mode == Mode.Place) { pitch = Mathf.Clamp(pitch, -40, 75); Walk(dt); scene.Move(feet, dt); }
		far = Mathf.Lerp(far, want, 1 - Mathf.Exp(-dt * 12)); Travel(Mathf.Min(Time.unscaledDeltaTime, 0.3f));
	}
	/** Where the finger is. The picture can get fewer dots while it rests (see Boot); the browser tells the new place only when it moves again. */
	Vector2 Finger()
	{
		Vector2 p = Input.mousePosition; if (p.x != raw.x || p.y != raw.y || Input.GetMouseButtonDown(0)) scale = 1; raw = p; if (w != Screen.width || h != Screen.height) { float k = w > 0 ? (float)Screen.width / w : 1, j = h > 0 ? (float)Screen.height / h : 1; if (down && Mathf.Abs(k - j) < 0.02f) { from = new Vector2(from.x * k, from.y * j); last = new Vector2(last.x * k, last.y * j); if (!fresh(p)) scale *= k; } Fit(); } seen = p; return new Vector2(p.x * scale, p.y * scale);
	}
	bool fresh(Vector2 p) => p.x != seen.x || p.y != seen.y; Vector2 raw, seen; float scale = 1;
	void Tap(Vector2 p, float unit)
	{
		if (mode == Mode.Place) { if (Hit(p, out Vector3 g) && (g - feet).sqrMagnitude < 120 * 120) { goal = new Vector3(g.x, scene.Start.y, g.z); walk = true; stuck = 0; } return; }
		if (mode != Mode.Map) return; int best = -1; float least = unit * 0.085f; Quaternion r = transform.rotation; for (int i = 0; i < Data.PLACES.Length; i++)
		{
			Vector3 d = Map.Toy(i) + Vector3.up * 0.3f - transform.position; float z = Vector3.Dot(d, r * Vector3.forward), k = Screen.height / (2 * Half * z), x = Screen.width / 2f + Vector3.Dot(d, transform.right) * k, y = Screen.height / 2f + Vector3.Dot(d, r * Vector3.up) * k, o = Mathf.Sqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y)) - 0.25f * k; if (o < least) { least = o; best = i; }
		}
		if (best >= 0) { place = best; mode = Mode.Fly; t = 0; back = false; nearYaw = 0; nearPitch = 24; speed = Vector3.zero; }
	}
	/* ---- on the ground ---- */
	void Walk(float dt)
	{
		float x = (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow) ? 1 : 0) - (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow) ? 1 : 0), z = (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow) ? 1 : 0) - (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow) ? 1 : 0); Vector3 go = Vector3.zero; float fast = 5;
		if (x != 0 || z != 0) { walk = false; go = Kit.Turn(yaw) * new Vector3(x, 0, z).normalized; } else if (walk) { go = goal - feet; go.y = 0; float l = Mathf.Sqrt(go.sqrMagnitude); if (l < 0.15f) { walk = false; return; } go = go / l; fast = Mathf.Clamp(l * 1.6f, 1.2f, 9); } else return;
		Vector3 m = go * (fast * dt), was = feet; if (scene.Free(feet + m)) feet += m; else if (scene.Free(feet + new Vector3(m.x, 0, 0))) feet.x += m.x; else if (scene.Free(feet + new Vector3(0, 0, m.z))) feet.z += m.z; float done = Mathf.Sqrt((feet - was).sqrMagnitude); step += done; if (done < fast * dt * 0.25f) { stuck += dt; if (stuck > 0.25f) walk = false; } else stuck = 0;
	}
	/* ---- between the map and a place ---- */
	void Travel(float dt)
	{
		float fade = Kit.Calm ? 4 : 2.2f; if (mode == Mode.Fly) t = Mathf.Min(1, t + dt / (Kit.Calm ? 0.01f : 1.5f));
		if (mode == Mode.Fly && !back) { bool on = Places.Has(place); if (on && t > 0.72f) white = Mathf.Min(1, white + dt * fade); if (t >= 1 && (!on || white >= 1)) { if (on) Enter(); else { mode = Mode.Near; Web.Place(true); } } return; }
		if (mode == Mode.Fly) { white = Mathf.Max(0, white - dt * fade); if (t >= 1) { mode = Mode.Map; back = false; place = -1; Web.Place(false); } return; }
		if (mode == Mode.Place && back) { white = Mathf.Min(1, white + dt * fade); if (white >= 1) { Outside(); mode = Mode.Fly; t = 0; } return; } white = Mathf.Max(0, white - dt * 1.4f);
	}
	void LateUpdate()
	{
		if (w != Screen.width || h != Screen.height) Fit();
		if (mode == Mode.Place)
		{
			eye.fieldOfView = Aspect >= 1 ? 58 : Mathf.Lerp(74, 58, (Aspect - 0.45f) / 0.55f); eye.nearClipPlane = 0.25f; eye.farClipPlane = 2200; transform.SetPositionAndRotation(feet + Vector3.up * (Kit.Calm ? 0 : Mathf.Sin(step * 2.6f) * 0.025f), Quaternion.Euler(-pitch, yaw, 0));
		}
		else
		{
			float k = mode == Mode.Map ? 0 : mode == Mode.Near ? 1 : back ? 1 - t : t; k = k * k * (3 - 2 * k); eye.fieldOfView = Wide; Vector3 to = at; float d = far, tilt = Tilt, turn = 0; if (place >= 0 && k > 0) { to = Vector3.Lerp(at, Map.Toy(place) + Vector3.up * 0.34f, k); d = Mathf.Exp(Mathf.Lerp(Mathf.Log(far), Mathf.Log(Close), k)); tilt = Mathf.Lerp(Tilt, nearPitch, k); turn = nearYaw * k; }
			Quaternion r = Quaternion.Euler(tilt, turn, 0); transform.SetPositionAndRotation(to - r * Vector3.forward * d, r); eye.nearClipPlane = Mathf.Max(0.3f, d * 0.12f); eye.farClipPlane = d * 2 + 60;
		}
		bool seen = white > 0.001f; if (sheet.gameObject.activeSelf != seen) sheet.gameObject.SetActive(seen); veil.SetColor("_Color", new Color(0.94f, 0.97f, 1, white)); float n = eye.nearClipPlane * 1.3f; sheet.localPosition = new Vector3(0, 0, n); sheet.localScale = Vector3.one * Mathf.Max(1, n * Aspect);
	}
}
}
