using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** A small round person, turned from clay in code: walks from space to space, breathes, blinks, cheers, rides */
public sealed class Traveler : MonoBehaviour
{
	Transform body, head, eyes, ride, spot; readonly Transform[] arm = new Transform[2], leg = new Transform[2]; Vector3 a, b, heading; float left, span, lift, floorA, floorB, floor_, joy, seed, clock; public bool Moving => left > 0; public Vector3 Up => transform.position.normalized;
	static Transform Joint(string n, Transform on, Vector3 at) { Transform t = new GameObject(n).transform; t.SetParent(on, false); t.localPosition = at; return t; }
	static Transform Part(string n, Transform on, Vector3 at, Clay c) { Transform t = Kit.Thing(n, on, c.Bake(), Kit.Toy).transform; t.localPosition = at; return t; }
	static Matrix4x4 M(float x, float y, float z, float w, float h, float d) => Clay.Put(new Vector3(x, y, z), new Vector3(w, h, d));
	public void Dress(int chara)
	{
		int i = Mathf.Clamp(chara, 0, 3); Color S = Clay.Gloss(Kit.Hex(new[] { "#f6cba6", "#e9b188", "#93603f", "#fde2cd" }[i]), 0.2f), H = Clay.Gloss(Kit.Hex(new[] { "#5d3a22", "#c35a2c", "#241d29", "#e6bf66" }[i]), 0.35f), C = Clay.Gloss(Kit.Seat(i), 0.15f), D = C * 0.72f, W = Kit.Hex("#fffaf0"), K = Clay.Gloss(Kit.Hex("#241a1a"), 0.9f); seed = i * 1.7f; body = Joint("Body", transform, Vector3.zero);
		Clay t = new Clay().Ball(M(0, 0.27f, 0, 0.36f, 0.38f, 0.32f), C, 16, 10).Lathe(M(0, 0.13f, 0, 1, 1, 1), 16, new[] { D }, 0.12f, 0, 0.185f, 0.05f, 0.18f, 0.1f).Ball(M(0, 0.45f, 0, 0.21f, 0.09f, 0.2f), W, 12, 6); t.Lathe(Clay.Put(new Vector3(0, 0.27f, -0.17f), Vector3.one, Quaternion.Euler(-90, 0, 0)), 14, new[] { Kit.Hex("#a8693c") }, 0.13f, 0, 0.13f, 0.07f, 0.09f, 0.11f, 0, 0.12f); Part("Coat", body, Vector3.zero, t);
		head = Joint("Head", body, new Vector3(0, 0.66f, 0)); Clay h = new Clay().Ball(M(0, 0, 0, 0.5f, 0.46f, 0.47f), S, 20, 14).Ball(M(0, 0.06f, -0.045f, 0.55f, 0.47f, 0.49f), H, 18, 12).Ball(M(0.07f, 0.17f, 0.13f, 0.32f, 0.16f, 0.24f), H, 12, 8).Ball(M(-0.1f, 0.165f, 0.12f, 0.26f, 0.15f, 0.24f), H, 12, 8).Ball(M(0, -0.03f, 0.235f, 0.05f, 0.045f, 0.05f), S * 0.94f, 8, 6).Ball(M(0, -0.1f, 0.212f, 0.09f, 0.028f, 0.03f), Kit.Hex("#a64a42"), 8, 5);
		for (int k = -1; k <= 1; k += 2) { h.Ball(M(0.25f * k, -0.01f, 0, 0.07f, 0.1f, 0.08f), S, 8, 6).Ball(M(0.14f * k, -0.065f, 0.185f, 0.08f, 0.045f, 0.035f), Color.Lerp(S, Kit.Hex("#f0705f"), 0.5f), 8, 5).Ball(Clay.Put(new Vector3(0.09f * k, 0.085f, 0.215f), new Vector3(0.075f, 0.018f, 0.03f), Quaternion.Euler(0, 20 * k, -6 * k)), H, 6, 4); if (i == 0) h.Ball(M(0.25f * k, -0.12f, -0.09f, 0.15f, 0.24f, 0.15f), H, 10, 8); if (i == 2) h.Ball(M(0.17f * k, 0.24f, -0.06f, 0.2f, 0.2f, 0.2f), H, 12, 8); } if (i == 3) h.Lathe(Clay.Put(new Vector3(0, 0.15f, -0.02f), Vector3.one, Quaternion.Euler(-8, 0, 0)), 20, new[] { Kit.Hex("#f3d58a"), Kit.Hex("#e8c26b"), C, Kit.Hex("#f3d58a") }, 0.4f, 0, 0.38f, 0.02f, 0.27f, 0.03f, 0.255f, 0.09f, 0.2f, 0.17f, 0, 0.19f); if (i == 1) h.Ball(M(0, 0.2f, 0.02f, 0.5f, 0.2f, 0.47f), C, 16, 8).Ball(M(0, 0.15f, 0.24f, 0.32f, 0.04f, 0.2f), D, 12, 5); Part("Face", head, Vector3.zero, h);
		Clay e = new Clay(); for (int k = -1; k <= 1; k += 2) e.Ball(M(0.09f * k, 0, 0, 0.055f, 0.1f, 0.03f), K, 10, 8).Ball(M(0.09f * k + 0.012f, 0.025f, 0.013f, 0.018f, 0.026f, 0.012f), Color.white, 6, 4); eyes = Part("Eyes", head, new Vector3(0, 0.005f, 0.222f), e);
		for (int k = 0; k < 2; k++) { float s = k == 0 ? -1 : 1; arm[k] = Joint("Arm", body, new Vector3(0.165f * s, 0.38f, 0)); Part("Sleeve", arm[k], Vector3.zero, new Clay().Ball(M(0.02f * s, -0.08f, 0, 0.11f, 0.21f, 0.11f), C, 10, 7).Ball(M(0.03f * s, -0.18f, 0, 0.095f, 0.095f, 0.095f), S, 8, 6)); leg[k] = Joint("Leg", body, new Vector3(0.08f * s, 0.15f, 0)); Part("Shoe", leg[k], Vector3.zero, new Clay().Lathe(M(0, -0.13f, 0, 1, 1, 1), 10, new[] { Kit.Hex("#3e5266") }, 0.055f, 0, 0.06f, 0.15f).Ball(M(0, -0.12f, 0.03f, 0.12f, 0.08f, 0.19f), Kit.Hex("#7a4a26"), 10, 6)); }
		Material dark = Kit.Paint("Flat"); dark.SetColor("_Color", Color.white); spot = Kit.Thing("Contact", transform, new Clay().Spot(Vector3.zero, Vector3.up, 0.3f, 0.5f).Bake(), dark).transform;
	}
	/** card 0 = on foot; otherwise what carries the traveler: a vehicle card, or -1 for the ferry */
	void Board_(int card)
	{
		if (ride != null) Destroy(ride.gameObject); ride = null; if (card == 0) return; Clay c = new Clay(); string n = card == -1 ? "v_ferry" : card == Cards.Train ? "v_train" : card == Cards.Balloon ? "v_balloon" : card == Cards.Taxi ? "v_taxi" : card == Cards.Heli ? "v_heli" : card == Cards.Coach ? "v_bus" : ""; if (!c.Model(n, Matrix4x4.Scale(Vector3.one * (card == Cards.Balloon ? 2.1f : 1.35f)), null, 0.4f)) Plane(c); ride = Part("Ride", transform, Vector3.zero, c);
	}
	static void Plane(Clay c) { Color w = Clay.Gloss(Kit.Hex("#fffdf6"), 0.6f), r = Clay.Gloss(Kit.Hex("#e8413a"), 0.5f), g = Clay.Gloss(Kit.Hex("#8fd3ee"), 0.9f); c.Ball(M(0, 0.3f, 0, 0.42f, 0.42f, 1.5f), w, 16, 10).Ball(M(0, 0.44f, 0.38f, 0.28f, 0.2f, 0.36f), g, 10, 7).Ball(M(0, 0.25f, 0.02f, 1.75f, 0.07f, 0.36f), r, 14, 6).Ball(M(0, 0.4f, -0.64f, 0.62f, 0.05f, 0.2f), r, 10, 5).Ball(M(0, 0.56f, -0.64f, 0.06f, 0.4f, 0.24f), r, 8, 6); }
	void Place(Vector3 d, float height) { transform.SetPositionAndRotation(Kit.Ground(d) + d * (0.085f + floor_ + height), Kit.Upright(d, heading)); if (spot != null) { spot.localPosition = new Vector3(0, 0.012f - height, 0); spot.localScale = Vector3.one * Mathf.Max(0.35f, 1 - height * 0.3f); } }
	public void Stand(int space, int slot, int of) { Vector3 d = Kit.Dir(space); if (of > 1) { Vector3 x = Vector3.Cross(d, Vector3.up).normalized, y = Vector3.Cross(d, x); float t = 2 * Mathf.PI * slot / of; d = (d + (x * Mathf.Cos(t) + y * Mathf.Sin(t)) * 0.03f).normalized; } a = b = d; floorA = floorB = floor_ = Kit.Lift(space); left = 0; heading = Vector3.down; Board_(0); Place(d, 0); }
	public void Go(int from, int to, float seconds, float height, int card) { a = Kit.Dir(from); b = Kit.Dir(to); floorA = Kit.Lift(from); floorB = Kit.Lift(to); span = left = Mathf.Max(0.05f, seconds); lift = height; heading = b - a; Board_(card); }
	public void Rest() { heading = Vector3.down; Board_(0); if (left <= 0) Place(b, 0); } public void Cheer(float seconds = 3) => joy = seconds;
	void Update()
	{
		if (head == null) return; float dt = Time.deltaTime; clock += dt; joy = Mathf.Max(0, joy - dt); bool walk = left > 0, foot = ride == null; float swing = 0, hop = 0;
		if (walk) { left = Mathf.Max(0, left - dt); float u = 1 - left / span, e = lift > 0 ? u * u * (3 - 2 * u) : u; Vector3 d = Vector3.Slerp(a, b, e).normalized; floor_ = Mathf.Lerp(floorA, floorB, e); Vector3 ahead = Vector3.ProjectOnPlane(b - d, d); if (ahead.sqrMagnitude > 1e-5f) heading = ahead; Place(d, lift * Mathf.Sin(Mathf.PI * e)); if (foot) { swing = Mathf.Sin(clock * 11) * 34; hop = Mathf.Abs(Mathf.Sin(clock * 11)) * 0.045f; } }
		if (Kit.Calm) hop = 0; else if (joy > 0) hop = Mathf.Abs(Mathf.Sin(clock * 7)) * 0.2f; float breath = Kit.Calm ? 0 : Mathf.Sin(clock * 1.6f + seed); body.localPosition = new Vector3(0, hop + (foot ? 0 : 0.2f), 0); body.localScale = new Vector3(1 - 0.006f * breath, 1 + 0.014f * breath, 1); body.localRotation = Quaternion.Euler(walk && foot ? 5 : 0, 0, walk ? swing * 0.08f : breath * 1.2f); head.localRotation = Quaternion.Euler(0, Kit.Calm ? 0 : 7 * Mathf.Sin(clock * 0.6f + seed), 0);
		for (int k = 0; k < 2; k++) { float s = k == 0 ? -1 : 1; arm[k].localRotation = joy > 0 ? Quaternion.Euler(0, 0, s * 150) : Quaternion.Euler(swing * s, 0, s * 14); leg[k].localRotation = Quaternion.Euler(-swing * s, 0, 0); } eyes.localScale = new Vector3(1, (clock + seed) % 3.9f < 0.12f ? 0.12f : 1, 1);
	}
}
}
