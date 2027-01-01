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
public enum Phase { Move, Fork, Photo, Port, Shop, Over }
public enum Source { Start, Job, Surprise, Photo, Port, Shop }
public enum Ride { Plane, Ferry, Bus }
/** A card is 1, 2 or 3 (walking, face down) or one of these (open). The order must stay: the random numbers depend on it. */
public static class Cards { public const int Train = 4, Balloon = 5, Taxi = 6, Heli = 7, Plane = 8, Coach = 9, Vehicles = 6; public static bool IsVehicle(int c) => c >= 4; public static VehicleDef Def(int c) => Data.VEHICLE[c - 4]; }

public sealed class Setup { public string Name = ""; public int Chara; public bool Cpu; }
public sealed class Player
{
	public string Name = ""; public int Chara, Id, Pos, Coins; public bool Cpu, Ticket; public List<int> Hand = new List<int>(); /** place * 3 + theme */ public List<int> Photos = new List<int>(); /** -1 = standing still */ public int From = -1; public int[] Ledger = new int[6];
	public Player Copy() { Player p = (Player)MemberwiseClone(); p.Hand = new List<int>(Hand); p.Photos = new List<int>(Photos); p.Ledger = (int[])Ledger.Clone(); return p; }
}
/** By: the vehicle card, or 0 */
public struct Walk { public int Left, By; public bool Fresh, Quiet; }
public sealed class GameState
{
	public uint Rng; public int Seq, Round, At, Turn; public List<Player> Players = new List<Player>(); public List<int> Order = new List<int>(); public Phase Phase = Phase.Move;
	public Walk? Walk; /** places */ public List<int> Hot = new List<int>(); public int Theme = -1; public List<int> Past = new List<int>(); public bool Last; /** vehicle cards for sale */ public List<int> Goods = new List<int>();
	public GameState Copy() { GameState s = (GameState)MemberwiseClone(); s.Players = Players.ConvertAll(p => p.Copy()); s.Order = new List<int>(Order); s.Hot = new List<int>(Hot); s.Past = new List<int>(Past); s.Goods = new List<int>(Goods); return s; }
	public Player Me => Players[Turn];
}

public enum Act { Card, Go, Photo, Jump, Buy }
public sealed class Move
{
	public const int None = -1; public Act Type; /** card, buy: which one. photo: 1 = yes */ public int I = None; /** card: steps for the taxi */ public int N = None; /** card, go, jump: a space */ public int To = None;
	public static Move Card(int k, int steps = None, int goal = None) => new Move { Type = Act.Card, I = k, N = steps, To = goal };
	public static Move Go(int to) => new Move { Type = Act.Go, To = to }; public static Move Photo(bool yes) => new Move { Type = Act.Photo, I = yes ? 1 : 0 }; public static Move Jump(int to) => new Move { Type = Act.Jump, To = to }; public static Move Buy(int k) => new Move { Type = Act.Buy, I = k };
	static readonly string[] Names = { "card", "go", "photo", "jump", "buy" };
	public string Write() => Names[(int)Type] + " " + I + " " + N + " " + To;
	public static Move Read(string line)
	{
		string[] w = line.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); int k = w.Length > 1 ? Array.IndexOf(Names, w[0]) : -1; if (k < 0) return null; List<int> n = new List<int>(); for (int i = 1; i < w.Length; i++) { if (!int.TryParse(w[i], out int x)) return null; n.Add(x); }
		return n.Count < 3 ? null : new Move { Type = (Act)k, I = n[0], N = n[1], To = n[2] };
	}
}

public enum Ev { Round, Turn, Draw, Card, Step, Fork, Land, Coins, Photo, Job, Poor, HotSpots, Gain, Hand, Ticket, Surprise, Swap, Ride, Win }
public enum Why { Start, New, Moved, Final, Taken }
/** What happened, in order; the screen only replays this list. What A to D mean depends on T, see Rules.cs. */
public sealed class Beat { public Ev T; public int P, A, B, C, D; public List<int> List = new List<int>(), Ranks = new List<int>(); }
public sealed class Result { public GameState State; public List<Beat> Beats = new List<Beat>(); }

/* fixed data */
public sealed class Place { public readonly string Key, Toy; public readonly Text Name; public readonly double Lon, Lat; public readonly SpaceKind Kind; public Place(string key, Text name, double lon, double lat, SpaceKind kind, string toy) { Key = key; Name = name; Lon = lon; Lat = lat; Kind = kind; Toy = toy; } }
public readonly struct Road { public readonly int A, B; public Road(int a, int b) { A = a; B = b; } }
/** Steps: chosen by the player. LotFrom to LotTo: drawn by lot, 0 = no lot. */
public sealed class VehicleDef { public readonly string Key, Reach; public readonly Text Name, Note; public readonly int Price, StepCount, LotFrom, LotTo; public readonly int[] Steps; public VehicleDef(string key, Text name, Text note, int price, int[] steps, int stepCount, int lotFrom, int lotTo, string reach) { Key = key; Name = name; Note = note; Price = price; Steps = steps; StepCount = stepCount; LotFrom = lotFrom; LotTo = lotTo; Reach = reach; } }
public sealed class JobDef { public readonly string Id; public readonly Text Title, Words; public readonly int Pay; public JobDef(string id, Text title, Text words, int pay) { Id = id; Title = title; Words = words; Pay = pay; } }
public sealed class SurpriseDef { public readonly string Id; public readonly Text Title, Words; public readonly bool Good; public SurpriseDef(string id, Text title, Text words, bool good) { Id = id; Title = title; Words = words; Good = good; } }
/** Seconds. The rhythm of the live game (world-trip/src/pace.ts); each is a minimum for a player who does not touch anything. */
public static class Pace
{
	public const float Mission = 6, Round = 5, Turn = 3, Card = 1.7f, Wind = 3, Orbit = 5.5f, Coins = 2, StepShort = 0.92f, StepLong = 0.8f, Town = 5, Event = 4, Reveal = 5.5f, Goal = 6, Close = 0.7f, Open = 0.7f, Still = 0.15f, Least = 0.9f;
	public static float StepTime(int spaces) => spaces > 8 ? StepLong : StepShort; public static float ResultTime(int lines) => 5 + 1.2f * Math.Max(0, lines - 1);
}
}
