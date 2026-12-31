using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace HotSpot.Core
{
/** One game on this device. It is saved as its start and the list of all moves, and loaded by playing them again. */
public sealed class Trip
{
	static readonly List<Beat> Nothing = new List<Beat>(); uint seed; List<int> recent = new List<int>(); readonly List<(int By, Move A)> log = new List<(int, Move)>(); public GameState State { get; private set; } = new GameState(); public List<Setup> Seats { get; private set; } = new List<Setup>();
	/** false = not an allowed mix of people and computer travelers */
	public static bool Allowed(List<Setup> S) { int cpus = S.Count(p => p.Cpu), people = S.Count - cpus; return people >= 1 && S.Count <= Rules.MaxSeats && cpus >= Rules.CpuMin(people) && cpus <= Rules.CpuMax(people) && S.All(p => p.Chara >= 0 && p.Chara < 4); }
	public List<Beat> Start(List<Setup> S, uint withSeed, List<int> lately) { log.Clear(); if (!Allowed(S)) return Nothing; Seats = S; seed = withSeed; recent = lately; Result R = Rules.Create(S, seed, recent); State = R.State; return R.Beats; }
	List<Beat> Play(int by, Move a) { if (!Rules.IsLegal(State, by, a)) return Nothing; Result R = Rules.Reduce(State, by, a); State = R.State; log.Add((by, a)); return R.Beats; }
	/** by = a person. Empty = not allowed now. */
	public List<Beat> Send(int by, Move a) => by < 0 || by >= Seats.Count || Seats[by].Cpu ? Nothing : Play(by, a);
	public bool CpuTurn => State.Players.Count > 0 && State.Phase != Phase.Over && State.Phase != Phase.Duel && State.Me.Cpu;
	/** Lets the computer traveler whose turn it is make one move */
	public List<Beat> CpuStep() => CpuTurn ? Play(State.Turn, Ai.Choose(State)) : Nothing;
	public string Save() { StringBuilder o = new StringBuilder("hotspothunt 1\nseed " + seed + "\nrecent " + string.Join(" ", recent) + "\n"); foreach (Setup p in Seats) o.Append("seat ").Append(p.Cpu ? 1 : 0).Append(' ').Append(p.Chara).Append(' ').Append(p.Name.Replace('\n', ' ')).Append('\n'); foreach ((int by, Move a) in log) o.Append("do ").Append(by).Append(' ').Append(a.Write()).Append('\n'); return o.ToString(); }
	/** null = broken */
	public static Trip Load(string text)
	{
		string[] lines = (text ?? "").Split('\n'); if (lines[0] != "hotspothunt 1") return null; Trip T = new Trip(); List<Setup> S = new List<Setup>(); uint seed = 0; List<int> old = new List<int>(); bool running = false;
		foreach (string line in lines.Skip(1))
		{
			string[] w = line.Split(new[] { ' ' }, 4); if (w[0] == "seed") { if (w.Length < 2 || !uint.TryParse(w[1], out seed)) return null; } else if (w[0] == "recent") { foreach (string x in line.Split(' ').Skip(1)) if (int.TryParse(x, out int k) && k >= 0 && k < Data.MINIS.Length) old.Add(k); }
			else if (w[0] == "seat") { if (w.Length < 3 || !int.TryParse(w[2], out int chara)) return null; S.Add(new Setup { Cpu = w[1] == "1", Chara = chara, Name = w.Length > 3 ? w[3] : "" }); }
			else if (w[0] == "do") { if (!running) { if (T.Start(S, seed, old).Count == 0) return null; running = true; } string[] d = line.Split(new[] { ' ' }, 3); Move a = d.Length > 2 ? Move.Read(d[2]) : null; if (a == null || !int.TryParse(d[1], out int by) || T.Play(by, a).Count == 0) return null; }
		}
		return running || T.Start(S, seed, old).Count > 0 ? T : null;
	}
}
}
