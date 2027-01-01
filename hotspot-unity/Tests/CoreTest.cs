using System; using System.Globalization; using System.IO; using HotSpot.Core;
/* Compares the board with the one recorded from the live game: number, kind, place and neighbours of every space */
static class CoreTest
{
	static int Main(string[] a)
	{
		int spaces = 0, wrong = 0; foreach (string line in File.ReadAllLines(a[0])) { string[] w = line.Substring(2).Split(' '); Stop s = Board.Stops[int.Parse(w[0])]; spaces++; double N(int i) => double.Parse(w[i], CultureInfo.InvariantCulture); if (!((int)s.Kind == int.Parse(w[1]) && Math.Abs(s.Lon - N(2)) < 1e-9 && Math.Abs(s.Lat - N(3)) < 1e-9 && string.Join(".", Board.Next[s.Id]) == w[4])) wrong++; }
		bool ok = wrong == 0 && spaces == 117 && spaces == Board.Stops.Count; Console.WriteLine((ok ? "ok   " : "FAIL ") + $"the board is the one of the live game: {spaces} spaces, {Board.Paths.Count} roads, differences {wrong}"); return ok ? 0 : 1;
	}
}
