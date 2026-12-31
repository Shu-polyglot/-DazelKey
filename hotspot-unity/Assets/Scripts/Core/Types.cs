using System;
using System.Collections.Generic;

/* The rules of HOT SPOT HUNT without any Unity type. Tests/run.sh compiles the same files alone and compares them step by step
   with games recorded from the live game (world-trip/src/core). */
namespace HotSpot.Core
{
/** A text in both languages */
public readonly struct Text { public readonly string En, Ja; public Text(string en, string ja) { En = en; Ja = ja; } public Text(string both) : this(both, both) { } public bool Empty => string.IsNullOrEmpty(En); }
public delegate double Rand();

public enum SpaceKind { Start, Country, Airport, Seaport, Job, Surprise, Shop, Train, Duel }
public enum Phase { Pick, Mini, Move, Fork, Photo, Port, Shop, Duel, Over }
public enum Source { Start, Mini, Duel, Job, Surprise, Photo, Port, Shop }
public enum Ride { Plane, Ferry, Bus }
/** A card is 1, 2 or 3 (walking, face down) or one of these (open). The order must stay: the random numbers depend on it. */
public static class Cards { public const int Train = 4, Balloon = 5, Taxi = 6, Heli = 7, Plane = 8, Coach = 9, Vehicles = 6; public static bool IsVehicle(int c) => c >= 4; public static VehicleDef Def(int c) => Data.VEHICLE[c - 4]; }

public sealed class Setup { public string Name = ""; public int Chara; public bool Cpu; }
public sealed class Player
{
	public string Name = ""; public int Chara, Id, Pos, Coins, Wins; public bool Cpu, Ticket; public List<int> Hand = new List<int>(); /** place * 3 + theme */ public List<int> Photos = new List<int>(); /** -1 = standing still */ public int From = -1; public int[] Ledger = new int[8];
	public Player Copy() { Player p = (Player)MemberwiseClone(); p.Hand = new List<int>(Hand); p.Photos = new List<int>(Photos); p.Ledger = (int[])Ledger.Clone(); return p; }
}
/** By: the vehicle card, or 0 */
public struct Walk { public int Left, By; public bool Fresh, Quiet; }
public sealed class GameState
{
	public uint Rng; public int Seq, Round, At, Turn; public List<Player> Players = new List<Player>(); public List<int> Order = new List<int>(); public Phase Phase = Phase.Mini;
	/** index in MINIS, or -1 */ public int Mini = -1; public List<int> Offer = new List<int>(), Bag = new List<int>(); public Walk? Walk; /** places */ public List<int> Hot = new List<int>(); public int Theme = -1; public List<int> Past = new List<int>(); public bool Last; /** vehicle cards for sale */ public List<int> Goods = new List<int>();
	public GameState Copy() { GameState s = (GameState)MemberwiseClone(); s.Players = Players.ConvertAll(p => p.Copy()); s.Order = new List<int>(Order); s.Offer = new List<int>(Offer); s.Bag = new List<int>(Bag); s.Hot = new List<int>(Hot); s.Past = new List<int>(Past); s.Goods = new List<int>(Goods); return s; }
	public Player Me => Players[Turn];
}

public enum Act { Pick, Mini, Card, Go, Photo, Jump, Buy }
public sealed class Move
{
	public const int None = -1; public Act Type; /** pick, card, buy: which one. photo: 1 = yes */ public int I = None; /** card: steps for the taxi */ public int N = None; /** card, go, jump: a space */ public int To = None; /** mini: results, None = played automatically */ public List<int> Scores = new List<int>();
	public static Move Pick(int k) => new Move { Type = Act.Pick, I = k }; public static Move Mini(List<int> s) => new Move { Type = Act.Mini, Scores = s }; public static Move Card(int k, int steps = None, int goal = None) => new Move { Type = Act.Card, I = k, N = steps, To = goal };
	public static Move Go(int to) => new Move { Type = Act.Go, To = to }; public static Move Photo(bool yes) => new Move { Type = Act.Photo, I = yes ? 1 : 0 }; public static Move Jump(int to) => new Move { Type = Act.Jump, To = to }; public static Move Buy(int k) => new Move { Type = Act.Buy, I = k };
	static readonly string[] Names = { "pick", "mini", "card", "go", "photo", "jump", "buy" };
	public string Write() => Names[(int)Type] + " " + (Type == Act.Mini ? string.Join(" ", Scores) : I + " " + N + " " + To);
	public static Move Read(string line)
	{
		string[] w = line.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); int k = w.Length > 1 ? Array.IndexOf(Names, w[0]) : -1; if (k < 0) return null; List<int> n = new List<int>(); for (int i = 1; i < w.Length; i++) { if (!int.TryParse(w[i], out int x)) return null; n.Add(x); }
		if ((Act)k == Act.Mini) return Mini(n); return n.Count < 3 ? null : new Move { Type = (Act)k, I = n[0], N = n[1], To = n[2] };
	}
}

public enum Ev { Round, Pick, MiniGame, Turn, Draw, Card, Step, Fork, Land, Coins, Photo, Job, DuelStart, Duel, Poor, HotSpots, Gain, Hand, Ticket, Surprise, Swap, Ride, Win }
public enum Why { Start, New, Moved, Final, Taken }
/** What happened, in order; the screen only replays this list. What A to D mean depends on T, see Rules.cs. */
public sealed class Beat { public Ev T; public int P, A, B, C, D; public List<int> List = new List<int>(), Scores = new List<int>(), Ranks = new List<int>(), Pay = new List<int>(), Order = new List<int>(); public List<bool> Autos = new List<bool>(); }
public sealed class Result { public GameState State; public List<Beat> Beats = new List<Beat>(); }

/* fixed data */
public sealed class Place { public readonly string Key, Toy; public readonly Text Name; public readonly double Lon, Lat; public readonly SpaceKind Kind; public Place(string key, Text name, double lon, double lat, SpaceKind kind, string toy) { Key = key; Name = name; Lon = lon; Lat = lat; Kind = kind; Toy = toy; } }
public readonly struct Road { public readonly int A, B; public Road(int a, int b) { A = a; B = b; } }
/** Steps: chosen by the player. LotFrom to LotTo: drawn by lot, 0 = no lot. */
public sealed class VehicleDef { public readonly string Key, Reach; public readonly Text Name, Note; public readonly int Price, StepCount, LotFrom, LotTo; public readonly int[] Steps; public VehicleDef(string key, Text name, Text note, int price, int[] steps, int stepCount, int lotFrom, int lotTo, string reach) { Key = key; Name = name; Note = note; Price = price; Steps = steps; StepCount = stepCount; LotFrom = lotFrom; LotTo = lotTo; Reach = reach; } }
public sealed class JobDef { public readonly string Id; public readonly Text Title, Words; public readonly int Pay; public JobDef(string id, Text title, Text words, int pay) { Id = id; Title = title; Words = words; Pay = pay; } }
public sealed class SurpriseDef { public readonly string Id; public readonly Text Title, Words; public readonly bool Good; public SurpriseDef(string id, Text title, Text words, bool good) { Id = id; Title = title; Words = words; Good = good; } }
public enum Cat { Reflex, Memory, Quiz, Luck, Social, Drawing, Timing }
public enum Engine { RedLight, Signal, Targets, Quiz, Dodge, Order, GoNoGo, Cells, Changed, Recall, Sequence, Where, Slider, Scramble, Picks, Bomb, Dice, Draw, Pixel, Clock, Bar, Hunt, Shells, Race, Boxes }
public enum Unit { Points, Ms, Off, Dev }
/** Chance: the computer plays it for real */
public sealed class MiniDef { public readonly string Id, Arg; public readonly Text Name, Rule; public readonly Cat Cat; public readonly Engine Engine; public readonly int Sec, CpuLow, CpuHigh; public readonly Unit Unit; public readonly bool Chance; public bool High => Unit == Unit.Points; public MiniDef(string id, Text name, Cat cat, Engine engine, int sec, Text rule, Unit unit, bool chance, int low, int high, string arg) { Id = id; Name = name; Cat = cat; Engine = engine; Sec = sec; Rule = rule; Unit = unit; Chance = chance; CpuLow = low; CpuHigh = high; Arg = arg; } }
public sealed class Truth { public readonly bool Ok; public readonly Text Words; public Truth(bool ok, Text words) { Ok = ok; Words = words; } }
public sealed class Who { public readonly Text Q, A; public Who(Text q, Text a) { Q = q; A = a; } }
public sealed class Height { public readonly Text Name; public readonly double M; public Height(Text name, double m) { Name = name; M = m; } }
public sealed class Guess { public readonly Text Q, Unit; public readonly int A, Min, Max; public Guess(Text q, int a, int min, int max, Text unit) { Q = q; A = a; Min = min; Max = max; Unit = unit; } }
public sealed class Swatch { public readonly string Color; public readonly Text Name; public Swatch(string color, Text name) { Color = color; Name = name; } }
public sealed class FlagDef { public readonly Text Name; public readonly char Kind; public readonly string[] Colors; public FlagDef(Text name, char kind, string[] colors) { Name = name; Kind = kind; Colors = colors; } }
public readonly struct P2 { public readonly double X, Y; public P2(double x, double y) { X = x; Y = y; } }
public sealed class Shape { public readonly string Key; public readonly Text Name; public readonly P2[][] Lines; public Shape(string key, Text name, P2[][] lines) { Key = key; Name = name; Lines = lines; } }

/** Seconds. The rhythm of the live game (world-trip/src/pace.ts); each is a minimum for a player who does not touch anything. */
public static class Pace
{
	public const float Mission = 6, Round = 5, Turn = 3, Card = 1.7f, Wind = 3, Orbit = 5.5f, Coins = 2, StepShort = 0.92f, StepLong = 0.8f, Town = 5, Event = 4, Pick = 3, Reveal = 5.5f, RoundEnd = 6, Goal = 6, Close = 0.7f, Open = 0.7f, Still = 0.15f, Least = 0.9f;
	public static float StepTime(int spaces) => spaces > 8 ? StepLong : StepShort; public static float ResultTime(int lines) => 5 + 1.2f * Math.Max(0, lines - 1);
}
}
