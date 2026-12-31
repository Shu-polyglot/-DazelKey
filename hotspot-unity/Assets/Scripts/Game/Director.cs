using System;
using System.Collections.Generic;
using HotSpot.Core;
using UnityEngine;

namespace HotSpot.Game
{
public enum Scene { Title, Trip, Rule, Count, Mini, Results }
/** A full-screen page. Lines appear one after the other. Hold = waits for "Next". */
public sealed class Page { public string Over = "", Title = "", Sub = "", Cue = "c_soft"; public List<string> Lines = new List<string>(); public List<Face> Cards = new List<Face>(); public float Seconds; public bool Hold; public Color Tone = Director.Navy; }
public sealed class Choice { public string Words; public Action Do; public bool Main; }
public struct Purse { public int Coins, Photos; }
/** Plays what the rules report, one thing after the other, and asks people what they want to do. The rules decide everything; this only shows it. */
public sealed class Director : MonoBehaviour
{
	public static readonly Color Navy = Kit.Hex("#0f3d63"), Teal = Kit.Hex("#0d6b77"), Plum = Kit.Hex("#5c2f7d"), Amber = Kit.Hex("#b4690f"), Gold = Kit.Hex("#ffc93c"), Red = Kit.Hex("#ff6a52");
	public Scene Scene { get; private set; } = Scene.Title; public Trip Trip = new Trip(); public Globe Globe; public CardFan Fan; public Camera Cam; public int People = 1, Cpus = 1; public readonly Setup[] Seats = { new Setup { Chara = 0 }, new Setup { Chara = 1 }, new Setup { Chara = 2 }, new Setup { Chara = 3 } };
	public readonly List<Purse> Shown = new List<Purse>(); public readonly List<Choice> Choices = new List<Choice>(); public string Prompt = "", Big = ""; public Color BigColor; public float BigLeft, CountLeft; public int Left, Seat = -1, MiniId, MiniSeat; public bool Fast; public Page Page { get; private set; } public float PageTime { get; private set; } public Play Mini { get; private set; } public int Album { get; private set; } = -1;
	sealed class Beat { public float Seconds; public Action Begin; public Func<bool> Done; } readonly List<Beat> beats = new List<Beat>(); Beat beat; float beatLeft, clock, far = 27, farAt = 27; Vector3 look, lookAt; Action covered; readonly List<Traveler> figures = new List<Traveler>(); readonly List<string> lines = new List<string>(); readonly Queue<int> queue = new Queue<int>(); List<int> scores = new List<int>(); int steps, vehicle, lastCount;
	GameState S => Trip.State; const float North = 24;
	public void Build() { look = lookAt = Kit.Dir(122, North); Settle(); Sound.Music("title"); }

	/* ---- before the trip ---- */
	public void SetPeople(int n) { People = Mathf.Clamp(n, 1, 4); SetCpus(Cpus); } public void SetCpus(int n) { Cpus = Mathf.Clamp(n, Rules.CpuMin(People), Rules.CpuMax(People)); Settle(); }
	/** The next traveler nobody has; with four people two of them change places */
	public void NextChara(int seat) { int was = Seats[seat].Chara, k = was; for (int t = 0; t < 4; t++) { k = (k + 1) % 4; int other = -1; for (int j = 0; j < People; j++) if (j != seat && Seats[j].Chara == k) other = j; if (other >= 0 && People < 4) continue; if (other >= 0) Seats[other].Chara = was; break; } Seats[seat].Chara = k; Settle(); }
	public void AskName(int seat) { string n = Web.Ask(Kit.Say("Name", "名前"), Seats[seat].Name) ?? ""; string o = ""; foreach (char c in n.Trim()) if (o.Length < 8 && Kit.Type.HasCharacter(c)) o += c; Seats[seat].Name = o; }
	public string SeatName(int i) => i < People ? (Seats[i].Name != "" ? Seats[i].Name : Kit.Say(Data.FIGURES[Seats[i].Chara])) : "CPU"; public string NameOf(int p) { if (p < 0 || p >= Trip.Seats.Count) return ""; Setup s = Trip.Seats[p]; return s.Name != "" ? s.Name : Kit.Say(Data.FIGURES[s.Chara]); }
	List<Setup> Party() { List<Setup> o = new List<Setup>(); for (int i = 0; i < People; i++) o.Add(new Setup { Chara = Seats[i].Chara, Name = Seats[i].Name }); for (int i = 0; i < Cpus; i++) for (int c = 0; c < 4; c++) if (!o.Exists(p => p.Chara == c)) { o.Add(new Setup { Chara = c, Cpu = true }); break; } return o; }
	public void Begin()
	{
		uint seed = (uint)UnityEngine.Random.Range(0, 65536) << 16 | (uint)UnityEngine.Random.Range(0, 65536); List<Core.Beat> e = Trip.Start(Party(), seed, new List<int>(Kit.Recent())); if (e.Count == 0) return; Fan.Clear(); Scene = Scene.Trip; Settle(); Sound.Music("intro"); Sound.Play("v_intro");
		Show(new Page { Over = "HOT SPOT HUNT", Title = Kit.Say("Turn cards, travel, take photos!", "カードで旅して写真を集めろ！"), Seconds = Pace.Mission }); Say(Pace.Orbit, () => { lookAt = Kit.Dir(Data.PLACES[0].Lon, 25); farAt = 23; }); Run(e);
	}
	void Save(bool keep) { if (keep) PlayerPrefs.SetString("trip", Trip.Save()); else PlayerPrefs.DeleteKey("trip"); PlayerPrefs.Save(); } public bool CanResume => PlayerPrefs.HasKey("trip");
	public void Resume() { Trip t = Trip.Load(PlayerPrefs.GetString("trip", "")); if (t == null || t.State.Phase == Phase.Over) { Save(false); return; } Trip = t; Fan.Clear(); Scene = Scene.Trip; Settle(); Left = 0; Theme(); }
	public void ToTitle() { beats.Clear(); beat = null; Page = null; Mini = null; queue.Clear(); lines.Clear(); Choices.Clear(); Prompt = ""; Fan.Clear(); Album = -1; Scene = Scene.Title; Settle(); Sound.Music("title"); }
	void Theme() => Sound.Music(S.Round >= Rules.PickRound ? "tense" : "board"); public int Active => S.Players.Count == 0 ? -1 : S.Turn; public bool CpuNow => Scene == Scene.Trip && Seat >= 0 && Seat < Trip.Seats.Count && Trip.Seats[Seat].Cpu;
	/** Puts everybody and the pins where the rules say */
	void Settle()
	{
		bool title = Scene == Scene.Title; foreach (Traveler t in figures) Destroy(t.gameObject); figures.Clear(); Shown.Clear(); List<Setup> who = title ? Party() : Trip.Seats;
		for (int i = 0; i < who.Count; i++) { Traveler t = new GameObject("Traveler").AddComponent<Traveler>(); t.Dress(who[i].Chara); t.Stand(title ? 0 : S.Players[i].Pos, i, who.Count); figures.Add(t); if (!title) Shown.Add(new Purse { Coins = S.Players[i].Coins, Photos = S.Players[i].Photos.Count }); } Globe.SetHot(title ? new List<int>() : S.Hot); Globe.SetGoals(null); if (title) { lookAt = Kit.Dir(122, North); farAt = 27; }
	}

	/* ---- time ---- */
	void Say(float seconds, Action begin, Func<bool> done = null) => beats.Add(new Beat { Seconds = seconds, Begin = begin, Done = done });
	void Show(Page p, Action whenCovered = null) => Say(0, () => { Page = p; PageTime = 0; covered = whenCovered; Prompt = ""; Fan.Clear(); Web.Say((p.Over + " " + p.Title + " " + p.Sub + " " + string.Join(", ", p.Lines)).Trim()); }, () => Page == null);
	static float Fade => Kit.Calm ? Pace.Still : Pace.Close;
	/** 0 = the world, 1 = nothing but the page */
	public float Cover => Page == null ? 0 : Mathf.SmoothStep(0, 1, Mathf.Clamp01(Mathf.Min(PageTime / Fade, (Mathf.Max(Page.Seconds, Pace.Least) - PageTime) / Fade))); public bool PageReady => Page != null && PageTime >= Mathf.Max(1.6f, Page.Seconds * 0.62f);
	public void NextPage() { if (!PageReady || !Page.Hold) return; Page.Hold = false; PageTime = Mathf.Max(PageTime, Page.Seconds - Pace.Open); Sound.Play("tap"); }
	void Float(string t, Color c) { Big = t; BigColor = c; BigLeft = Pace.Coins; } void Frame(int space, float distance) { lookAt = Kit.Dir(space); farAt = distance; }
	void Update()
	{
		float real = Mathf.Min(Time.unscaledDeltaTime, 0.1f), dt = real; if (CpuNow) { if (Fast) dt *= 3; } else Fast = false; clock += real; BigLeft = Mathf.Max(0, BigLeft - real);
		if (Page != null)
		{
			bool was = PageTime >= Fade; float hold = Page.Seconds - Pace.Open; PageTime += Mathf.Min(dt, Mathf.Max(real, Page.Seconds * real / Pace.Least)); if (Page.Hold) PageTime = Mathf.Min(PageTime, hold); if (!was && PageTime >= Fade) { Sound.Play(Page.Cue); if (Page.Cards.Count > 0) Fan.Deal(Page.Cards, Spread.Show, false, _ => NextPage()); Action f = covered; covered = null; f?.Invoke(); } if (Page.Cards.Count > 0 && PageTime > Page.Seconds - Pace.Open && !Fan.Empty) Fan.Clear();
			if (PageTime >= Page.Seconds) { if (Page.Cards.Count > 0) Fan.Clear(); Page = null; }
		}
		Color cloth = Page != null ? Page.Tone : Scene == Scene.Results ? new Color(0.03f, 0.16f, 0.27f, 0.62f) : Color.clear; if (Page != null) cloth.a = Cover; Fan.Curtain(cloth);
		if (Scene == Scene.Count) { CountLeft -= real; int n = Mathf.CeilToInt(CountLeft); if (n != lastCount && n > 0) { lastCount = n; Sound.Play("count"); } if (CountLeft <= 0) { Sound.Play("go"); Scene = Scene.Mini; Mini = Play.Make(MiniId, () => Math.Min(UnityEngine.Random.value, 0.9999999), Kit.Ja); } }
		else if (Scene == Scene.Mini && Mini != null) { Mini.Tick(real * 1000); if (Mini.Done) { scores[MiniSeat] = Mini.Score; Mini = null; Sound.Play("good"); NextMini(); } }
		else if (Scene == Scene.Trip)
		{
			if (beat != null) { beatLeft -= dt; if (beatLeft <= 0 && (beat.Done == null || beat.Done())) beat = null; }
			if (beat == null && beats.Count > 0) { beat = beats[0]; beats.RemoveAt(0); beatLeft = beat.Seconds; beat.Begin?.Invoke(); } else if (beat == null && Fan.Empty && Choices.Count == 0 && S.Players.Count > 0) Ask();
		}
	}
	/* The camera looks down from the south, 34 degrees off the vertical, and keeps the world above the cards */
	void LateUpdate()
	{
		float dt = Mathf.Min(Time.unscaledDeltaTime, 0.1f), t = Kit.Calm ? 1 : 1 - Mathf.Exp(-dt * 2.6f); if (Scene == Scene.Title && !Kit.Calm) lookAt = Kit.Dir(122 + 14 * Mathf.Sin(clock * 0.12f), North); if (Seat >= 0 && Seat < figures.Count && figures[Seat].Moving) lookAt = figures[Seat].Up; if (Vector3.Dot(look, lookAt) < -0.999f) look = Quaternion.AngleAxis(3, Vector3.up) * look; look = Vector3.Slerp(look, lookAt, t).normalized; far = Mathf.Lerp(far, farAt, t);
		bool title = Scene == Scene.Title; float aspect = (float)UnityEngine.Screen.width / Mathf.Max(1, UnityEngine.Screen.height), half = Mathf.Tan(17.5f * Mathf.Deg2Rad), pitch = (title ? 8 : 38) * Mathf.Deg2Rad, d = far * Mathf.Max(1, 0.56f / aspect) * (!title && aspect < 0.8f ? 1.25f : 1) * (title && aspect < 0.8f ? 1.45f : 1); Vector3 north = Vector3.ProjectOnPlane(Vector3.up, look).normalized; if (north.sqrMagnitude < 0.5f) north = Vector3.forward;
		Vector3 aim = look * Kit.R * (title ? 0.1f : 1), eye = aim + (look * Mathf.Cos(pitch) - north * Mathf.Sin(pitch)) * d, ahead = (aim - eye).normalized, up = Vector3.ProjectOnPlane(north, ahead).normalized; eye -= up * d * half * (title ? (aspect < 0.8f ? 0.08f : -0.2f) : 0.24f); Cam.transform.SetPositionAndRotation(eye, Quaternion.LookRotation(ahead, up)); Cam.fieldOfView = 35;
		Shader.SetGlobalVector("_HsSun", (-ahead * 0.62f + up * 0.55f - Cam.transform.right * 0.55f).normalized);
	}

	/* ---- what happened ---- */
	void Run(List<Core.Beat> e) { Fan.Clear(); Choices.Clear(); Prompt = ""; Globe.SetGoals(null); foreach (Core.Beat b in e) One(b); Say(0, () => Save(S.Phase != Phase.Over)); }
	void Send(Move a) { int by = Active; if (Trip.Seats[by].Cpu) by = Trip.Seats.FindIndex(p => !p.Cpu); List<Core.Beat> e = Trip.Send(by, a); if (e.Count > 0) Run(e); }
	/** Everything a turn has brought, on one page */
	void Flush(int seat) { if (lines.Count == 0) return; Show(new Page { Over = Kit.Say("RESULT", "結果"), Title = NameOf(seat), Lines = new List<string>(lines), Seconds = Pace.ResultTime(lines.Count), Hold = seat >= 0 && !Trip.Seats[seat].Cpu, Cue = "c_good" }); lines.Clear(); }
	static string Plus(int n) => (n > 0 ? "+" : "−") + Mathf.Abs(n); Face PlaceFace(int p) => new Face { Photo = Kit.PlaceKey(p), Small = Kit.PlaceName(p) }; int turnOf;
	void Earn(int p, int n) { if (p < Shown.Count) { Purse q = Shown[p]; q.Coins += n; Shown[p] = q; } }
	void One(Core.Beat e)
	{
		int p = e.P; string who = NameOf(p); switch (e.T)
		{
		case Ev.Round: Flush(turnOf); { int r = e.A; Show(new Page { Over = e.B > 0 ? Kit.Say("OVERTIME", "延長") : "ROUND", Title = r.ToString("00"), Sub = e.B > 0 ? Kit.Say("First photo wins ×2", "最初の写真は2枚ぶん") : Kit.Say("Mini-game!", "ミニゲーム！"), Seconds = Pace.Round, Cue = "c_bell" }, () => { Left = 0; Seat = -1; Theme(); Sound.Play(r >= Rules.PickRound ? "v_last" : "v_round"); }); } break;
		case Ev.Pick: Show(new Page { Over = who, Title = Kit.Say(Data.MINIS[e.A].Name), Seconds = Pace.Pick, Tone = Teal }); break;
		case Ev.MiniGame: { Kit.Remember(e.A); Page g = new Page { Over = Kit.Say(Data.MINIS[e.A].Name), Title = Kit.Say("Coins + order", "コインと順番"), Seconds = Pace.RoundEnd, Hold = true, Tone = Amber, Cue = "s_result" }; foreach (int i in e.Order) g.Lines.Add(e.Ranks[i] + "   " + NameOf(i) + "   " + Score(e.A, e.Scores[i]) + "   ●+" + e.Pay[i]); List<int> pay = e.Pay; Show(g, () => { for (int i = 0; i < pay.Count; i++) Earn(i, pay[i]); }); break; }
		case Ev.Turn: { Flush(turnOf); turnOf = p; bool cpu = Trip.Seats[p].Cpu; Show(new Page { Over = cpu ? "CPU" : "YOUR TURN", Title = who, Sub = cpu ? "" : Kit.Say("Your turn", "あなたの番"), Tone = Kit.Seat(Trip.Seats[p].Chara) * 0.72f, Seconds = Pace.Turn, Cue = "c_turn" }, () => { Seat = p; Left = 0; if (!cpu) Sound.Play("v_turn"); lookAt = look = figures[p].Up; farAt = 13; }); break; }
		case Ev.Card:
		{
			bool v = Cards.IsVehicle(e.B); int n = e.C, to = e.D, c = e.B; steps = n; Show(new Page { Over = v ? Kit.Say(Cards.Def(c).Name) : Kit.Say("Card", "カード"), Title = to >= 0 ? Kit.PlaceName(to) : "", Cards = { new Face { Photo = Kit.CardKey(c, true), Big = to >= 0 ? "" : n.ToString(), Small = to >= 0 ? Kit.PlaceName(to) : "", Gold = v, Turns = !v } }, Seconds = v && Cards.Def(c).LotTo > 0 ? Pace.Wind : Mathf.Max(2.4f, Pace.Card), Tone = Teal, Cue = "flip" }, () => { Left = n; vehicle = v ? c : 0; farAt = 11; }); break;
		}
		case Ev.Step: { int a = e.A, b = e.B, l = e.C; float t = Pace.StepTime(steps); Say(t, () => { Left = l + 1; Sound.Play("hop"); figures[p].Go(a, b, t * 0.88f, vehicle == Cards.Balloon || vehicle == Cards.Heli ? 0.5f : 0, vehicle); }, () => !figures[p].Moving); break; }
		case Ev.Fork: { int a = e.A, l = e.B; Say(0.5f, () => { Left = l; figures[p].Rest(); Frame(a, 14); }); break; }
		case Ev.Land: { int a = e.A, place = Board.Stops[a].Place; Say(0.3f, () => { Left = 0; vehicle = 0; figures[p].Rest(); Frame(a, 9.5f); }); if (place < 0) break; bool isHot = hots.Contains(place); Show(new Page { Over = isHot ? "HOT SPOT" : Kit.Say("ARRIVAL", "到着"), Title = Kit.PlaceName(place), Cards = { new Face { Photo = Kit.PlaceKey(place), Small = Kit.PlaceName(place), Gold = isHot } }, Seconds = Pace.Town, Tone = isHot ? Amber : Navy, Cue = isHot ? "c_gold" : "c_good" }); break; }
		case Ev.Coins: { int d = e.A; Say(0.7f, () => { Earn(p, d); Float("● " + Plus(d), d > 0 ? Gold : Red); Sound.Play(d > 0 ? "plus" : "minus"); }); lines.Add(who + "   ● " + Plus(d)); break; }
		case Ev.Photo: { int pl = e.B / 3; Show(new Page { Over = e.D > 0 ? Kit.Say("BONUS PHOTO", "ボーナス写真") : Kit.Say("PHOTO!", "記念写真！"), Title = Kit.Say(Data.SOUVENIRS[pl - 1][e.B % 3]), Cards = { new Face { Photo = Kit.PlaceKey(pl), Small = Kit.PlaceName(pl), Gold = true } }, Seconds = Pace.Reveal, Tone = Amber, Cue = "photo" }, () => { Purse q = Shown[p]; q.Photos++; Shown[p] = q; figures[p].Cheer(6); Sound.Play("v_photo"); Sound.Play("applause"); }); break; }
		case Ev.Job: lines.Add(Kit.Say(Data.JOBS[e.A].Title)); break;
		case Ev.Surprise: { SurpriseDef s = Data.SURPRISES[e.A]; string t = Kit.Say(s.Title); Show(new Page { Over = Kit.Say("SURPRISE", "ハプニング"), Title = t, Sub = Kit.Say(s.Words).Replace("{n}", Rules.GiftOf(Trip.Seats.Count).ToString()), Seconds = Pace.Event, Tone = s.Good ? Teal : Plum, Cue = s.Good ? "c_good" : "c_low" }); lines.Add(t); break; }
		case Ev.DuelStart: Show(new Page { Over = Kit.Say("ONE AGAINST ALL", "1対全員"), Title = who, Sub = Kit.Say(Data.MINIS[e.A].Name), Seconds = Pace.Event, Tone = Plum, Cue = "c_low" }); break;
		case Ev.Duel: { Page g = new Page { Over = Kit.Say("ONE AGAINST ALL", "1対全員"), Title = e.D > 0 ? who + Kit.Say(" wins!", "の勝ち！") : Kit.Say("The others win!", "ほかの人の勝ち！"), Seconds = Pace.RoundEnd, Hold = true, Tone = Plum, Cue = "s_result" }; for (int i = 0; i < e.Scores.Count; i++) g.Lines.Add(NameOf(i) + "   " + Score(e.A, e.Scores[i]) + "   ●+" + e.Pay[i]); List<int> pay = e.Pay; Show(g, () => { for (int i = 0; i < pay.Count; i++) Earn(i, pay[i]); }); break; }
		case Ev.Poor: lines.Add(Kit.Say("Too few coins for a photo", "写真のコインが足りない")); break;
		case Ev.HotSpots: { List<int> k = e.List; hots = new List<int>(k); if (e.B == (int)Why.Taken) { Say(0, () => Globe.SetHot(k)); break; } Page g = new Page { Over = "HOT SPOTS", Title = Kit.Say(Data.THEMES[e.A]), Seconds = Pace.Reveal, Tone = Amber, Cue = "s_hot" }; foreach (int i in k) { Face f = PlaceFace(i); f.Gold = true; g.Cards.Add(f); } Show(g, () => { Globe.SetHot(k); if (k.Count > 0) Frame(k[0], 22); }); break; }
		case Ev.Gain: lines.Add("+ " + Kit.Say(Cards.Def(e.A).Name)); break;
		case Ev.Hand: lines.Add(Kit.Say("Walking cards = ", "徒歩カード = ") + (e.A > 0 ? 3 : 1)); break;
		case Ev.Ticket: lines.Add(Kit.Say("Next photo: free", "次の写真は無料")); break;
		case Ev.Swap: { int q = e.A, a = e.B, b = e.C; Say(2.4f, () => { figures[p].Go(a, b, 2.1f, 1.8f, 0); figures[q].Go(b, a, 2.1f, 2.6f, 0); farAt = 21; Sound.Play("jet"); }); break; }
		case Ev.Ride: { int a = e.B, b = e.C, m = e.A; Say(2.8f, () => { figures[p].Go(a, b, 2.6f, m == (int)Ride.Plane ? 2.2f : 0.35f, m == (int)Ride.Plane ? Cards.Plane : m == (int)Ride.Ferry ? -1 : Cards.Coach); farAt = 18; Sound.Play(m == (int)Ride.Plane ? "jet" : m == (int)Ride.Ferry ? "horn" : "whistle"); }); break; }
		case Ev.Win: Flush(turnOf); { int w = e.List[0]; Show(new Page { Over = Kit.Say("WINNER", "優勝"), Title = NameOf(w), Seconds = Pace.Goal, Tone = Amber, Cue = "win" }, () => { figures[w].Cheer(999); lookAt = look = figures[w].Up; farAt = 8; Sound.Music("results"); Sound.Play("cheer"); Sound.Play("v_win"); }); Say(0, ToResults); } break;
		}
	}
	List<int> hots = new List<int>();
	public static string Score(int mini, int v) { switch (Data.MINIS[mini].Unit) { case Unit.Ms: return (v / 1000f).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) + (Kit.Ja ? "秒" : "s"); case Unit.Points: return v.ToString(); default: return "±" + v; } }
	void ToResults() { Scene = Scene.Results; Seat = -1; Album = -1; ShowAlbum(S.Turn); }
	/** The photos of one traveler as a pile of cards to flick through */
	public void ShowAlbum(int seat) { if (Album == seat) return; Album = seat; List<Face> f = new List<Face>(); foreach (int id in S.Players[seat].Photos) { Face k = PlaceFace(id / 3); k.Gold = true; f.Add(k); } Fan.Deal(f, Spread.Pile, false, null); }

	/* ---- what to do ---- */
	void Ask()
	{
		if (S.Phase == Phase.Over) { ToResults(); return; } Seat = S.Phase == Phase.Mini ? -1 : S.Turn; hots = new List<int>(S.Hot); turnOf = S.Turn; if (S.Phase == Phase.Mini || S.Phase == Phase.Duel) { AskMini(); return; } if (Trip.CpuTurn) { Run(Trip.CpuStep()); return; } Player me = S.Me; List<Face> f = new List<Face>();
		switch (S.Phase)
		{
		case Phase.Pick: Prompt = Kit.Say("Pick a mini-game", "ミニゲームをえらぼう"); for (int i = 0; i < S.Offer.Count; i++) { int k = i; Choices.Add(new Choice { Words = Kit.Say(Data.MINIS[S.Offer[i]].Name), Do = () => Send(Move.Pick(k)) }); } break;
		case Phase.Fork: { List<int> E = Rules.Exits(S); foreach (int k in E) { var l = Board.LeadsTo(me.Pos, k); Face c = PlaceFace(Board.Stops[l.Id].Place); c.Big = l.Steps.ToString(); c.Gold = S.Hot.Contains(Board.Stops[l.Id].Place); f.Add(c); } Globe.SetGoals(E); Prompt = Kit.Say("Which way?", "どっちへ？"); Fan.Deal(f, Spread.Hand, true, i => Send(Move.Go(E[i])), i => Globe.SetGoals(new[] { E[i] })); break; }
		case Phase.Photo: Prompt = Kit.Say("Photo?", "写真をとる？") + (me.Ticket ? Kit.Say("  Free", "  無料") : "  ●" + Rules.PhotoCost); Choices.Add(new Choice { Words = Kit.Say("Not now", "やめる"), Do = () => Send(Move.Photo(false)) }); Choices.Add(new Choice { Words = Kit.Say("Take it!", "とる！"), Do = () => Send(Move.Photo(true)), Main = true }); break;
		case Phase.Port: { List<int> L = Board.Links(me.Pos); foreach (int k in L) { Face c = PlaceFace(k); c.Big = "●" + Rules.JumpCost; f.Add(c); } Prompt = Kit.Say("Jump?", "ジャンプする？"); Fan.Deal(f, Spread.Hand, true, i => Send(Move.Jump(L[i])), i => Frame(L[i], 16)); Choices.Add(new Choice { Words = Kit.Say("Stay", "とどまる"), Do = () => Send(Move.Jump(-1)) }); break; }
		case Phase.Shop: foreach (int v in S.Goods) f.Add(new Face { Photo = Kit.CardKey(v, true), Big = "●" + Cards.Def(v).Price, Small = Kit.Say(Cards.Def(v).Name), Gold = true, Usable = Cards.Def(v).Price <= me.Coins }); Prompt = Kit.Say("Shop", "お店"); Fan.Deal(f, Spread.Hand, true, i => Send(Move.Buy(i)), i => Prompt = Kit.Say(Cards.Def(S.Goods[i]).Note)); Choices.Add(new Choice { Words = Kit.Say("Leave", "出る"), Do = () => Send(Move.Buy(-1)) }); break;
		default: AskHand(); break;
		}
		Web.Say(Prompt);
	}
	void AskHand()
	{
		Player me = S.Me; Choices.Clear(); Globe.SetGoals(null); Frame(me.Pos, 14); List<Face> f = new List<Face>(); foreach (int c in me.Hand) { bool v = Cards.IsVehicle(c); f.Add(new Face { Photo = Kit.CardKey(c, v), Big = v ? Cards.Def(c).Reach : "?", Small = v ? Kit.Say(Cards.Def(c).Name) : "1·2·3", Gold = v, Usable = c < Cards.Plane || Rules.Targets(S, c).Count > 0 }); }
		Prompt = Kit.Say("Play a card", "カードをえらぼう"); if (Rules.CanPhoto(S)) Choices.Add(new Choice { Words = Kit.Say("Photo!", "写真！"), Do = () => Send(Move.Photo(true)), Main = true });
		Fan.Deal(f, Spread.Hand, true, i => { int c = S.Me.Hand[i]; if (c == Cards.Taxi || c >= Cards.Plane) AskGoal(i); else Send(Move.Card(i)); }, i =>
		{
			int c = S.Me.Hand[i]; List<int> g = new List<int>(); void Add(int n) { foreach (int k in Rules.Reachable(S, n)) if (!g.Contains(k)) g.Add(k); } if (!Cards.IsVehicle(c)) for (int n = 1; n <= 3; n++) Add(n); else { VehicleDef V = Cards.Def(c); if (V.LotTo > 0) for (int n = V.LotFrom; n <= V.LotTo; n++) Add(n); for (int k = 0; k < V.StepCount; k++) Add(V.Steps[k]); foreach (int k in Rules.Targets(S, c)) if (!g.Contains(k)) g.Add(k); } Globe.SetGoals(g); farAt = Cards.IsVehicle(c) ? 19 : 14;
		});
	}
	/** Taxi, plane and coach: where to? */
	void AskGoal(int card)
	{
		int c = S.Me.Hand[card]; List<Face> f = new List<Face>(); Choices.Clear(); Choices.Add(new Choice { Words = Kit.Say("Back", "もどる"), Do = AskHand }); if (c == Cards.Taxi) { for (int n = 1; n <= 3; n++) f.Add(new Face { Photo = "c-" + n, Big = n.ToString() }); Prompt = Kit.Say("How far?", "何マス？"); Fan.Deal(f, Spread.Hand, true, i => Send(Move.Card(card, i + 1)), i => Globe.SetGoals(Rules.Reachable(S, i + 1))); return; }
		List<int> T = Rules.Targets(S, c); foreach (int k in T) { Face a = PlaceFace(k); a.Gold = c == Cards.Coach; f.Add(a); } Prompt = Kit.Say("Where to?", "どこへ？"); Fan.Deal(f, Spread.Hand, true, i => Send(Move.Card(card, -1, T[i])), i => { Globe.SetGoals(new[] { T[i] }); Frame(T[i], 17); });
	}
	/* one device: people play one after the other, the computer's score comes from the rules */
	void AskMini() { MiniId = S.Mini; scores = Trip.Seats.ConvertAll(_ => -1); queue.Clear(); for (int i = 0; i < Trip.Seats.Count; i++) if (!Trip.Seats[i].Cpu) queue.Enqueue(i); NextMini(); }
	void NextMini() { if (queue.Count == 0) { Scene = Scene.Trip; Send(Move.Mini(scores)); return; } MiniSeat = queue.Dequeue(); Scene = Scene.Rule; Sound.Play("v_mini"); Web.Say(NameOf(MiniSeat) + ". " + Kit.Say(Data.MINIS[MiniId].Name) + ". " + Kit.Say(Data.MINIS[MiniId].Rule)); }
	public void PlayMini() { if (Scene == Scene.Rule) { Scene = Scene.Count; CountLeft = 3; lastCount = 9; } } public void SkipMini() { if (Scene == Scene.Rule) NextMini(); }
	public void Pick(Choice c) { if (Page != null || !Choices.Remove(c)) return; Choices.Clear(); Prompt = ""; Fan.Clear(); Sound.Play("tap"); c.Do(); }
}
}
