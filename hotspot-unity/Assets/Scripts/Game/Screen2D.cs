using System;
using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
/** Everything flat: names, numbers, buttons, mini-games. Drawn anew for each picture; what was drawn is also what can be touched. */
public sealed class Screen2D : MonoBehaviour
{
	static readonly Color Ink = Kit.Hex("#1d3a4c"), Paper = Kit.Hex("#fffaf0"), Pink = Kit.Hex("#ff4f87"), Sun = Kit.Hex("#ffd34a"), Sea = Kit.Hex("#1f8fc9"), Quiet = Kit.Hex("#c5d2d8"), Good = Kit.Hex("#2eac62"), Bad = Kit.Hex("#e8413a"), White = Color.white; Director D; struct Hit { public Rect R; public Action Do; public string Name; } readonly List<Hit> hits = new List<Hit>(); GUIStyle pen; readonly GUIContent word = new GUIContent(); float W, H, S; int pressed = -1, focus = -1; bool hold, onArena, onRail, onCards; Rect arena, rail;
	public void Build(Director d) { D = d; useGUILayout = false; }
	static Color A(Color c, float a) { c.a *= a; return c; } static bool Dark(Color c) => c.r * 0.3f + c.g * 0.59f + c.b * 0.11f < 0.62f;

	/* ---- drawing ---- */
	void Box(float x, float y, float w, float h, Color c, float r = 0) { if (c.a > 0.003f && w > 0 && h > 0) GUI.DrawTexture(new Rect(x, y, w, h), Texture2D.whiteTexture, ScaleMode.StretchToFill, true, 0, c, 0, Mathf.Min(r, Mathf.Min(w, h) / 2)); }
	Vector2 Measure(string t, float size) { pen.fontSize = Mathf.Max(6, Mathf.RoundToInt(size)); word.text = t; return pen.CalcSize(word); }
	/** align 0 = x is the left side, 0.5 = the middle, 1 = the right side. y is the middle. */
	void Write(string t, float x, float y, float size, Color c, float align = 0.5f, float most = 0) { if (string.IsNullOrEmpty(t) || c.a < 0.01f) return; Vector2 m = Measure(t, size); if (most > 0 && m.x > most) m = Measure(t, size * most / m.x); pen.normal.textColor = c; word.text = t; pen.Draw(new Rect(x - m.x * align, y - m.y / 2, m.x + 2, m.y), word, false, false, false, false); }
	void Loud(string t, float x, float y, float size, Color c, float align = 0.5f, float most = 0) { Write(t, x + 0.05f * size, y + 0.07f * size, size, A(Ink, 0.75f * c.a), align, most); Write(t, x, y, size, c, align, most); }
	/** Returns the y below the last row */
	float Wrap(string t, float y, float width, float size, Color c) { List<string> rows = new List<string>(); string row = ""; int gap = -1; foreach (char k in t ?? "") { if (k == ' ') gap = row.Length; row += k; if (row.Length > 1 && Measure(row, size).x > width) { int cut = !Kit.Ja && gap > 0 ? gap : row.Length - 1; rows.Add(row.Substring(0, cut).Trim()); row = row.Substring(cut).TrimStart(); gap = -1; } } if (row != "") rows.Add(row); foreach (string r in rows) { Write(r, W / 2, y, size, c); y += size * 1.45f; } return y; }
	/** A thick, soft key that goes down under the finger */
	void Button(string t, float x, float y, float w, float h, Color c, Action act, bool usable = true, float size = 18, string name = null)
	{
		int i = hits.Count; float d = pressed == i && usable ? 4 * S : 0, r = Mathf.Min(h / 2, 20 * S); Color f = usable ? c : Quiet; if (f.a > 0.01f) { Box(x, y + 6 * S, w, h, A(Color.Lerp(f, Ink, 0.45f), f.a), r); Box(x, y + d, w, h, f, r); Box(x + r * 0.55f, y + d + 4 * S, w - r * 1.1f, h * 0.17f, A(White, 0.35f), h); } if (focus == i) Box(x - 4 * S, y + h + 9 * S, w + 8 * S, 5 * S, Sun, 3 * S); Write(t, x + w / 2, y + d + h / 2, size * S, Dark(f) ? White : Ink, 0.5f, w * 0.9f); hits.Add(new Hit { R = new Rect(x, y, w, h + 6 * S), Do = usable ? act : null, Name = name ?? t });
	}
	/** A line of round dots, for drawings */
	void Line(IList<P2> p, float x, float y, float z, Color c, float thick) { for (int i = 0; i < p.Count; i++) { float ax = x + (float)p[i].X / 100 * z, ay = y + (float)p[i].Y / 100 * z; if (i == 0) { Box(ax - thick / 2, ay - thick / 2, thick, thick, c, thick); continue; } float bx = x + (float)p[i - 1].X / 100 * z, by = y + (float)p[i - 1].Y / 100 * z; int n = Mathf.Max(1, Mathf.CeilToInt(Mathf.Sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)) / (thick * 0.45f))); for (int k = 1; k <= n; k++) Box(Mathf.Lerp(bx, ax, (float)k / n) - thick / 2, Mathf.Lerp(by, ay, (float)k / n) - thick / 2, thick, thick, c, thick); } }
	void Flag(int i, float x, float y, float w, float h)
	{
		FlagDef f = Data.FLAGS[i]; int n = f.Colors.Length; Color K(int k) => Kit.Hex(f.Colors[k]); void Q(float a, float b, float u, float v, Color c, float r = 0) => Box(x + a / 90 * w, y + b / 60 * h, u / 90 * w, v / 60 * h, c, r); Box(x - 3 * S, y - 3 * S, w + 6 * S, h + 8 * S, Ink, 6 * S);
		switch (f.Kind) { case 'v': for (int k = 0; k < n; k++) Q(90f / n * k, 0, 90f / n + 0.3f, 60, K(k)); break; case 'h': for (int k = 0; k < n; k++) Q(0, 60f / n * k, 90, 60f / n + 0.3f, K(k)); break; case 'o': Q(0, 0, 90, 60, K(0)); Q(27, 12, 36, 36, K(1), h); break; case 'p': Q(0, 0, 90, 60, K(0)); Q(39, 12, 12, 36, K(1)); Q(27, 24, 36, 12, K(1)); break; default: Q(0, 0, 90, 60, K(0)); Q(25, 0, 14, 60, K(1)); Q(0, 23, 90, 14, K(1)); if (n > 2) { Q(28.5f, 0, 7, 60, K(2)); Q(0, 26.5f, 90, 7, K(2)); } break; }
	}
	void OnGUI()
	{
		if (Event.current.type != EventType.Repaint || D == null) return; if (pen == null) pen = new GUIStyle { font = Kit.Type, alignment = TextAnchor.MiddleCenter, wordWrap = false, clipping = TextClipping.Overflow }; W = UnityEngine.Screen.width; H = UnityEngine.Screen.height; S = Mathf.Min(W / 390, H / 720); hits.Clear(); arena = rail = default;
		switch (D.Scene) { case Scene.Title: Title(); break; case Scene.Trip: if (D.Cover < 1) Hud(1 - D.Cover); if (D.Page != null) DrawPage(); break; case Scene.Rule: case Scene.Count: Rule(); break; case Scene.Mini: Mini(); break; case Scene.Results: Results(); break; } if (focus >= hits.Count) focus = -1;
	}

	/* ---- scenes ---- */
	void Title()
	{
		Loud("HOT SPOT", W / 2, H * 0.105f, 56 * S, White); Loud("HUNT", W / 2, H * 0.105f + 52 * S, 56 * S, Sun); float w = 350 * S, x = W / 2 - w / 2, y = H - 252 * S; int n = D.People; float q = w / 4; for (int i = 0; i < n; i++) { int k = i; Button(D.SeatName(i), x + i * q + 3 * S, y, q - 6 * S, 44 * S, Kit.Seat(D.Seats[i].Chara), () => D.NextChara(k), true, 14, Kit.Say("Change traveler ", "旅人を変える ") + (i + 1)); Button("Aa", x + i * q + q / 2 - 18 * S, y - 34 * S, 36 * S, 26 * S, Paper, () => D.AskName(k), true, 12, Kit.Say("Name ", "名前 ") + (i + 1)); } y += 58 * S;
		void Pips(string t, int now, int from, int lo, int hi, Action<int> set) { Loud(t, x + 34 * S, y + 21 * S, 16 * S, White); for (int i = from; i < from + 4; i++) { int k = i; Button(i.ToString(), x + (72 + (i - from) * 70) * S, y, 62 * S, 42 * S, i == now ? Sun : Paper, () => set(k), i >= lo && i <= hi, 19, t + " " + i); } y += 56 * S; } Pips(Kit.Say("People", "人間"), n, 1, 1, 4, D.SetPeople); Pips("CPU", D.Cpus, 0, Rules.CpuMin(n), Rules.CpuMax(n), D.SetCpus);
		bool old = D.CanResume; if (old) Button(Kit.Say("Continue", "つづき"), x, y, w * 0.36f, 60 * S, Paper, D.Resume); Button(Kit.Say("START", "出発！"), old ? x + w * 0.39f : x, y, old ? w * 0.61f : w, 60 * S, Pink, D.Begin, true, 28); Top();
	}
	void Top() { Button(Kit.Ja ? "EN" : "日本語", W - 78 * S, 12 * S, 66 * S, 44 * S, Paper, () => Kit.Ja = !Kit.Ja, true, 14); Button(Sound.On ? "♪" : "–", 12 * S, 12 * S, 48 * S, 44 * S, Paper, Sound.Toggle, true, 20, Kit.Say("Sound", "音")); Button(Kit.Calm ? "II" : "»", 66 * S, 12 * S, 48 * S, 44 * S, Paper, () => Kit.Calm = !Kit.Calm, true, 18, Kit.Say("Motion", "動き")); }
	void Purse(float x, float y, Purse p, float a) { Box(x, y - 8 * S, 13 * S, 16 * S, A(Paper, a), 3 * S); Box(x + 2 * S, y - 6 * S, 9 * S, 9 * S, A(Sea, a), 2 * S); Write(p.Photos.ToString(), x + 17 * S, y, 16 * S, A(White, a), 0); Box(x + 36 * S, y - 8 * S, 16 * S, 16 * S, A(Kit.Hex("#d98e12"), a), 9 * S); Box(x + 37 * S, y - 7 * S, 13 * S, 13 * S, A(Sun, a), 9 * S); Write(p.Coins.ToString(), x + 55 * S, y, 16 * S, A(White, a), 0); }
	void Hud(float a)
	{
		int n = D.Shown.Count; float w = Mathf.Min(W - 12 * S, 470 * S), x = W / 2 - w / 2, cell = w / Mathf.Max(1, n); for (int i = 0; i < n; i++) { bool now = i == D.Active; Color k = Kit.Seat(D.Trip.Seats[i].Chara); float cx = x + i * cell + 3 * S; if (now) Box(cx - 3 * S, 5 * S, cell, 56 * S, A(Sun, a), 17 * S); Box(cx, 8 * S, cell - 6 * S, 50 * S, A(Color.Lerp(k, Ink, now ? 0.05f : 0.35f), a), 14 * S); Write(D.NameOf(i), cx + 9 * S, 22 * S, 13 * S, A(White, a), 0, cell - 24 * S); Purse(cx + 9 * S, 43 * S, D.Shown[i], a); }
		GameState s = D.Trip.State; if (D.Active < 0) return; Loud((s.Round > Rules.Rounds ? "+" + (s.Round - Rules.Rounds) : s.Round + "/" + Rules.Rounds), W / 2, 78 * S, 17 * S, A(White, a)); for (int i = 0; i < s.Hot.Count; i++) { float y = (92 + 35 * i) * S, b = 136 * S; Box(W - b - 8 * S, y + 3 * S, b, 30 * S, A(Kit.Hex("#a8255a"), a), 11 * S); Box(W - b - 8 * S, y, b, 30 * S, A(Pink, a), 11 * S); Write(Kit.PlaceName(s.Hot[i]), W - b, y + 15 * S, 13 * S, A(White, a), 0, 92 * S); Write(Board.Steps(s.Players[D.Active].Pos, s.Hot[i]).ToString(), W - 18 * S, y + 15 * S, 18 * S, A(Sun, a), 1); }
		if (D.Left > 0) Loud(D.Left.ToString(), 46 * S, 164 * S, 84 * S, A(Sun, a)); if (D.BigLeft > 0) Loud(D.Big, W / 2, H * 0.36f - (Pace.Coins - D.BigLeft) * 18 * S, 60 * S, A(D.BigColor, a * Mathf.Min(1, D.BigLeft * 2))); if (D.Page != null) return;
		if (D.Prompt != "") { float t = Measure(D.Prompt, 18 * S).x + 40 * S, y = H * (H > W ? 0.645f : D.Fan.Empty ? 0.62f : 0.53f); if (t > W - 20 * S) t = W - 20 * S; Box(W / 2 - t / 2, y - 17 * S, t, 40 * S, A(Ink, 0.4f), 20 * S); Box(W / 2 - t / 2, y - 20 * S, t, 40 * S, Paper, 20 * S); Write(D.Prompt, W / 2, y, 18 * S, Ink, 0.5f, t - 26 * S); }
		int c = D.Choices.Count; bool cards = !D.Fan.Empty, stack = c > 2; float bw = stack ? 310 * S : 164 * S, y0 = cards ? H - 60 * S : H * 0.72f; for (int i = 0; i < c; i++) { Choice o = D.Choices[i]; Button(o.Words, stack ? W / 2 - bw / 2 : W / 2 + (i - c / 2f) * (bw + 10 * S) + 5 * S, stack ? y0 + (i * 64 - 24) * S : y0, bw, (cards ? 46 : 52) * S, o.Main ? Pink : Paper, () => D.Pick(o)); } if (D.CpuNow) Button(D.Fast ? "»»" : "»", 10 * S, 72 * S, 58 * S, 44 * S, Paper, () => D.Fast = !D.Fast, true, 22, Kit.Say("Faster", "早送り"));
	}
	void DrawPage()
	{
		Page p = D.Page; float a = D.Cover, t = D.PageTime; hits.Clear(); hits.Add(new Hit { R = new Rect(0, 0, W, H), Do = () => { if (D.CpuNow && !p.Hold) D.Fast = true; else D.NextPage(); }, Name = p.Title }); bool cards = p.Cards.Count > 0; int parts = 2 + p.Lines.Count, at = 0; float gap = Mathf.Clamp(p.Seconds * 0.45f / parts, 0.1f, 1.1f); float Next() { float k = Kit.Calm ? 1 : Mathf.Clamp01((t - 0.75f - gap * at) / 0.35f); at++; return k * a; }
		float y = H * (cards ? 0.13f : p.Lines.Count > 0 ? 0.2f : 0.4f), k1 = Next(); Loud(p.Over, W / 2, y - (1 - k1) * 12 * S, 25 * S, A(Sun, k1), 0.5f, W * 0.9f); y += 50 * S; float size = p.Title.Length < 4 ? 110 : cards ? 38 : 50, k2 = Next(); if (size > 100) y += 24 * S; Loud(p.Title, W / 2, y + (1 - k2) * 16 * S, size * S, A(White, k2), 0.5f, W * 0.9f); y += size * S * 0.62f + 22 * S; if (p.Sub != "") y = Wrap(p.Sub, y, W * 0.86f, 20 * S, A(White, Kit.Calm ? a : a * Mathf.Clamp01((t - 0.75f - gap * 1.6f) / 0.35f)));
		foreach (string l in p.Lines) { float k = Next(), lw = 340 * S; Box(W / 2 - lw / 2, y + 4 * S + (1 - k) * 18 * S, lw, 42 * S, A(Ink, 0.4f * k), 14 * S); Box(W / 2 - lw / 2, y + (1 - k) * 18 * S, lw, 42 * S, A(Paper, k), 14 * S); Write(l, W / 2, y + 21 * S + (1 - k) * 18 * S, 18 * S, A(Ink, k), 0.5f, lw - 24 * S); y += 50 * S; } if (p.Hold && D.PageReady) { hits.Clear(); Button(Kit.Say("Next", "次へ"), W / 2 - 115 * S, H - 96 * S, 230 * S, 60 * S, Pink, D.NextPage, true, 23); }
	}
	void Back(Color c) { Box(0, 0, W, H, c); for (int i = 0; i < 6; i++) { float r = (70 + i * 23 % 60) * S; Box((i * 0.23f + 0.02f) % 1 * W - r / 2, (i * 0.37f + 0.08f) % 1 * H - r / 2, r, r, A(White, 0.06f), r); } }
	void Rule()
	{
		MiniDef g = Data.MINIS[D.MiniId]; Color c = Kit.Seat(D.Trip.Seats[D.MiniSeat].Chara) * 0.8f; c.a = 1; Back(c); if (D.Scene == Scene.Count) { int k = Mathf.Clamp(Mathf.CeilToInt(D.CountLeft), 1, 3); float u = 1 - (D.CountLeft - (k - 1)); Loud(k.ToString(), W / 2, H / 2, (Kit.Calm ? 190 : 230 - 50 * Mathf.Clamp01(u * 4)) * S, Sun); return; }
		Loud(D.NameOf(D.MiniSeat), W / 2, H * 0.12f, 30 * S, Sun); float x = W / 2 - 174 * S, y = H * 0.19f, w = 348 * S; Box(x, y + 8 * S, w, 306 * S, A(Ink, 0.4f), 26 * S); Box(x, y, w, 306 * S, Paper, 26 * S); Write(Kit.Say(g.Name), W / 2, y + 42 * S, 28 * S, Ink, 0.5f, w - 30 * S); Wrap(Kit.Say(g.Rule), y + 92 * S, w - 40 * S, 17 * S, Ink); int n = D.Trip.Seats.Count; string pay = ""; if (D.Trip.State.Phase == Phase.Duel) pay = "●" + Rules.DuelOne + " : ●" + Rules.DuelRest(n); else for (int i = 0; i < n; i++) pay += (i > 0 ? "   " : "") + (i + 1) + ". ●" + Rules.MiniPay[i]; Write(pay, W / 2, y + 272 * S, 20 * S, Kit.Hex("#b9691c"), 0.5f, w - 30 * S);
		Button(Kit.Say("Skip", "スキップ"), x, H - 112 * S, 110 * S, 60 * S, Paper, D.SkipMini, true, 16); Button(Kit.Say("PLAY", "プレイ"), x + 122 * S, H - 112 * S, w - 122 * S, 60 * S, Pink, D.PlayMini, true, 26);
	}
	static Color TintOf(Item i) { switch (i.Look) { case Look.Good: return Good; case Look.Bad: return Bad; case Look.Lit: return Sun; case Look.Chosen: return Sea; case Look.Off: return Quiet; default: return Paper; } }
	static Color ActorColor(Item i) { if (i.Look != Look.Normal) return TintOf(i); switch (i.Pic) { case "target": return Pink; case "rock": return Kit.Hex("#7b7f86"); case "suitcase": return Kit.Hex("#e08a4f"); case "chest": return Kit.Hex("#9a6a43"); case "chest-gold": return Sun; case "turtle": return Good; case "fox": return Kit.Hex("#f08a3c"); default: return Ink; } }
	void Mini()
	{
		Play g = D.Mini; if (g == null) return; View V = g.V; float w = Mathf.Min(W - 24 * S, 380 * S), x = W / 2 - w / 2; Back(Kit.Hex("#c9ecf5")); Box(0, 0, W, 62 * S, Kit.Seat(D.Trip.Seats[D.MiniSeat].Chara)); Write(V.Info, x, 32 * S, 25 * S, White, 0); Box(x + w - 150 * S, 24 * S, 150 * S, 16 * S, A(Ink, 0.45f), 8 * S); Box(x + w - 150 * S, 24 * S, Mathf.Max(16, 150 * (1 - (float)(g.Now / (g.Def.Sec * 1000.0)))) * S, 16 * S, Sun, 8 * S);
		float y = 96 * S; if (!V.Ask.Empty) y = Wrap(Kit.Say(V.Ask), y, w, 19 * S, Ink) + 8 * S; if (V.Flag >= 0) { Flag(V.Flag, W / 2 - 90 * S, y, 180 * S, 120 * S); y += 142 * S; } if (!V.Digits.Empty) { Write(Kit.Say(V.Digits), W / 2, y + 30 * S, 48 * S, V.AskColor == "" ? Ink : Kit.Hex(V.AskColor), 0.5f, w); y += 76 * S; }
		if (V.Bar) { Box(x, y, w, 40 * S, Quiet, 14 * S); if (V.ZoneTo > V.ZoneFrom) Box(x + w * (float)V.ZoneFrom / 100, y, w * (float)(V.ZoneTo - V.ZoneFrom) / 100, 40 * S, Good, 6 * S); Box(x + Mathf.Clamp(w * (float)V.Needle / 100 - 5 * S, 0, w - 10 * S), y - 6 * S, 10 * S, 52 * S, Bad, 5 * S); y += 68 * S; } float bottom = H - (V.Buttons.Count == 0 ? 20 : 100) * S;
		if (V.Arena || V.Canvas) { float z = Mathf.Min(w, bottom - y - (V.Cells.Count == 0 ? 10 : 92) * S), ax = W / 2 - z / 2; arena = new Rect(ax, y, z, z); Box(ax, y + 6 * S, z, z, A(Ink, 0.3f), 18 * S); Box(ax, y, z, z, V.Canvas ? Paper : Kit.Hex("#8fd6e6"), 18 * S); foreach (Item i in V.Actors) { float iw = (float)i.W / 100 * z, ih = (float)i.H / 100 * z, ix = ax + (float)i.X / 100 * z, iy = y + (float)i.Y / 100 * z; if (iy < y || iy + ih > y + z + 1) continue; Color k = ActorColor(i); float r = i.Pic == "target" ? iw : iw * 0.28f; Box(ix, iy + 5 * S, iw, ih, Color.Lerp(k, Ink, 0.45f), r); Box(ix, iy, iw, ih, k, r); if (i.Pic == "target") { Box(ix + iw * 0.2f, iy + ih * 0.2f, iw * 0.6f, ih * 0.6f, White, iw); Box(ix + iw * 0.36f, iy + ih * 0.36f, iw * 0.28f, ih * 0.28f, Pink, iw); } else Box(ix + iw * 0.14f, iy + ih * 0.1f, iw * 0.72f, ih * 0.16f, A(White, 0.4f), iw); }
			if (V.Canvas) { foreach (List<P2> l in V.Model) Line(l, ax, y, z, A(Sea, 0.4f), 6 * S); if (!V.InkHidden) foreach (List<P2> l in V.Ink) Line(l, ax, y, z, Ink, 7 * S); } y += z + 14 * S; }
		else if (V.Actors.Count > 0) { float z = 110 * S; foreach (Item i in V.Actors) Box(W / 2 - z / 2 + (float)i.X / 100 * z, y + (float)i.Y / 100 * z, (float)i.W / 100 * z - 1, (float)i.H / 100 * z - 1, Ink, 3 * S); y += z + 14 * S; }
		if (V.Slider) { rail = new Rect(x, y, w, 58 * S); Box(x, y + 22 * S, w, 14 * S, Quiet, 7 * S); float u = (float)(V.Value - V.Min) / Mathf.Max(1, V.Max - V.Min); Box(x + u * (w - 46 * S), y + 9 * S, 46 * S, 46 * S, Kit.Hex("#a8255a"), 23 * S); Box(x + u * (w - 46 * S), y + 5 * S, 46 * S, 46 * S, Pink, 23 * S); y += 78 * S; }
		int n = V.Cells.Count; if (n > 0) { int cols = Mathf.Max(1, V.Cols), rows = (n + cols - 1) / cols; float q = 8 * S, cw = (w - q * (cols - 1)) / cols, ch = Mathf.Clamp((bottom - y - q * rows) / rows, 30 * S, Mathf.Min(cw, (rows == 1 ? 190 : 98) * S)); for (int i = 0; i < n; i++) { Item it = V.Cells[i]; int k = i; float ix = x + i % cols * (cw + q), iy = y + i / cols * (ch + q); string l = Kit.Say(it.Label), nt = Kit.Say(it.Note); Button(nt == "" ? l : "", ix, iy, cw, ch - 7 * S, TintOf(it), () => g.Press(k), true, Mathf.Clamp(ch / S * 0.36f, 13, 32), l); if (nt != "") { Color o = Dark(TintOf(it)) ? White : Ink; Write(l, ix + cw / 2, iy + ch * 0.34f, 18 * S, o, 0.5f, cw * 0.92f); Write(nt, ix + cw / 2, iy + ch * 0.64f, 13 * S, o, 0.5f, cw * 0.94f); } } y += rows * (ch + q); }
		if (!V.Out.Empty) Loud(Kit.Say(V.Out), W / 2, Mathf.Min(y + 20 * S, bottom - 14 * S), 22 * S, Pink, 0.5f, w); int b = V.Buttons.Count; for (int i = 0; i < b; i++) { float bw = (w - 8 * S * (b - 1)) / b; Look l = V.Buttons[i].Look; int k = i; Button(Kit.Say(V.Buttons[i].Label), x + i * (bw + 8 * S), H - 88 * S, bw, 64 * S, l == Look.Chosen ? Sun : Pink, () => g.Press(Play.Button + k), l != Look.Off, 20); }
	}
	static readonly string[] En = { "Start", "Mini", "Duel", "Job", "Surprise", "Photo", "Port", "Shop" }, Jp = { "開始", "ミニ", "対決", "仕事", "ハプニング", "写真", "港", "店" };
	void Results()
	{
		List<Player> P = D.Trip.State.Players; List<int> R = Rules.Standing(P), o = new List<int>(); for (int r = 1; r <= 4; r++) for (int i = 0; i < P.Count; i++) if (R[i] == r) o.Add(i); float w = 362 * S, x = W / 2 - w / 2, y = 22 * S; foreach (int i in o)
		{
			int k = i; Button("", x, y, w, 72 * S, D.Album == i ? Sun : Paper, () => D.ShowAlbum(k), true, 18, R[i] + " " + D.NameOf(i)); Box(x + 8 * S, y + 10 * S, 46 * S, 46 * S, Kit.Seat(P[i].Chara), 23 * S); Write(R[i].ToString(), x + 31 * S, y + 33 * S, 30 * S, White); Write(D.NameOf(i), x + 64 * S, y + 23 * S, 18 * S, Ink, 0, 130 * S); Write(P[i].Photos.Count + Kit.Say(" photos", "枚") + "   ●" + P[i].Coins, x + w - 14 * S, y + 23 * S, 18 * S, Ink, 1, 160 * S);
			string l = ""; for (int s = 0; s < 8; s++) if (P[i].Ledger[s] != 0) l += Kit.Say(En[s], Jp[s]) + (P[i].Ledger[s] > 0 ? "+" : "−") + Mathf.Abs(P[i].Ledger[s]) + "  "; Write(l.Trim(), x + 64 * S, y + 51 * S, 12.5f * S, Ink, 0, w - 78 * S); y += 86 * S;
		}
		Button(Kit.Say("Title", "タイトル"), W / 2 - 175 * S, H - 80 * S, 126 * S, 58 * S, Paper, D.ToTitle, true, 17); Button(Kit.Say("Again!", "もう一度！"), W / 2 - 38 * S, H - 80 * S, 213 * S, 58 * S, Pink, () => { D.ToTitle(); D.Begin(); }, true, 22);
	}

	/* ---- finger, mouse (Unity reports the first finger as the mouse) and keys ---- */
	void Touch(Core.Touch t, Vector2 p) { Play g = D.Mini; if (g == null) return; if (onRail) g.Slide(g.V.Min + Mathf.RoundToInt(Mathf.Clamp01((p.x - rail.x) / Mathf.Max(1, rail.width)) * (g.V.Max - g.V.Min))); else if (arena.width > 0) g.Touch(t, Mathf.Clamp((p.x - arena.x) / arena.width * 100, 0, 100), Mathf.Clamp((p.y - arena.y) / arena.height * 100, 0, 100)); }
	void Update()
	{
		if (D == null) return; Vector2 p = new Vector2(Input.mousePosition.x, UnityEngine.Screen.height - Input.mousePosition.y); bool mini = D.Scene == Scene.Mini;
		if (Input.GetMouseButtonDown(0))
		{
			Sound.Wake(); focus = -1; pressed = -1; onRail = mini && rail.Contains(p); onArena = !onRail && mini && arena.Contains(p); onCards = false; if (onRail || onArena) Touch(Core.Touch.Down, p); else
			{
				bool wide = D.Page != null; if (wide && !D.Fan.Empty) onCards = D.Fan.Down(p); if (!onCards) for (int i = hits.Count - 1; i >= 0; i--) if (hits[i].R.Contains(p)) { pressed = i; break; } if (pressed < 0 && !onCards && (D.Scene == Scene.Trip || D.Scene == Scene.Results)) onCards = D.Fan.Down(p); hold = mini && pressed >= 0; if (hold) { if (hits[pressed].Do != null) Sound.Play("tick"); hits[pressed].Do?.Invoke(); } // mini-games answer to the touch itself, everything else to its end
			}
		}
		else if (Input.GetMouseButton(0)) { if (onRail || onArena) Touch(Core.Touch.Move, p); else if (onCards) D.Fan.Move(p); }
		if (Input.GetMouseButtonUp(0))
		{
			if (onArena) Touch(Core.Touch.Up, p); else if (onCards) { D.Fan.Move(p); D.Fan.Up(); } else if (pressed >= 0) { int i = pressed; pressed = -1; if (hold) D.Mini?.Release(); else if (i < hits.Count && hits[i].R.Contains(p) && hits[i].Do != null) { Sound.Play("tap"); hits[i].Do(); } } pressed = -1; hold = onArena = onRail = onCards = false;
		}
		Keys(mini);
	}
	void Keys(bool mini)
	{
		if (Input.GetKeyDown(KeyCode.Tab) && hits.Count > 0) { int n = hits.Count; focus = (focus + (Input.GetKey(KeyCode.LeftShift) ? n - 1 : 1) + n) % n; Web.Say(hits[focus].Name ?? ""); return; } bool go = Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.Space); if (Input.GetKeyUp(KeyCode.Space) || Input.GetKeyUp(KeyCode.Return)) if (mini) D.Mini?.Release();
		if (focus >= 0 && focus < hits.Count && go) { Sound.Wake(); hits[focus].Do?.Invoke(); return; } if (mini) { if (go && D.Mini.V.Buttons.Count > 0) D.Mini.Press(Play.Button); if (D.Mini != null && D.Mini.Def.Engine == Engine.Dodge) { if (Input.GetKeyDown(KeyCode.LeftArrow)) D.Mini.Press(Play.Button); if (Input.GetKeyDown(KeyCode.RightArrow)) D.Mini.Press(Play.Button + 1); } for (int i = 0; i < 9; i++) if (D.Mini != null && i < D.Mini.V.Cells.Count && Input.GetKeyDown(KeyCode.Alpha1 + i)) D.Mini.Press(i); return; }
		if (D.Page != null) { if (go) D.NextPage(); return; } int s = Input.GetKeyDown(KeyCode.LeftArrow) ? -1 : Input.GetKeyDown(KeyCode.RightArrow) ? 1 : 0; if (s != 0) { focus = -1; D.Fan.Key(s, false); } else if (go) D.Fan.Key(0, true);
	}
}
}
