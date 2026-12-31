using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
/** Place: index in PLACES, or -1 */
public sealed class Stop { public int Id, Place; public SpaceKind Kind; public double Lon, Lat; }
/** The network on the globe, built once from PLACES and ROADS. Places come first, so the id of a named space is its index in PLACES. */
public static class Board
{
	public const int Inf = 1 << 28; const double Deg = Math.PI / 180, Gap = 11; // degrees between spaces
	static readonly SpaceKind[] Fill = { SpaceKind.Job, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Duel, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Duel, SpaceKind.Shop };
	public static readonly List<Stop> Stops = new List<Stop>(); public static readonly List<List<int>> Next = new List<List<int>>(); /** the spaces along each road, ends included */ public static readonly List<List<int>> Paths = new List<List<int>>(); static readonly int[][] Dist;
	/** Right-handed, y up, as in the live game */
	public static (double X, double Y, double Z) Vec(double lon, double lat) => (Math.Cos(lat * Deg) * Math.Cos(lon * Deg), Math.Sin(lat * Deg), -Math.Cos(lat * Deg) * Math.Sin(lon * Deg));
	static Board()
	{
		for (int i = 0; i < Data.PLACES.Length; i++) { Place p = Data.PLACES[i]; Stops.Add(new Stop { Id = i, Place = i, Kind = p.Kind, Lon = p.Lon, Lat = p.Lat }); Next.Add(new List<int>()); }
		int fill = 0; foreach (Road r in Data.ROADS)
		{
			var a = Vec(Data.PLACES[r.A].Lon, Data.PLACES[r.A].Lat); var b = Vec(Data.PLACES[r.B].Lon, Data.PLACES[r.B].Lat); double d = Math.Acos(Math.Max(-1, Math.Min(1, a.X * b.X + a.Y * b.Y + a.Z * b.Z))) / Deg, w = d * Deg; int n = Math.Max(2, (int)Math.Floor(d / Gap + 0.5)); List<int> path = new List<int> { r.A };
			for (int i = 1; i < n; i++) { double t = (double)i / n, p = Math.Sin((1 - t) * w) / Math.Sin(w), q = Math.Sin(t * w) / Math.Sin(w), x = a.X * p + b.X * q, y = a.Y * p + b.Y * q, z = a.Z * p + b.Z * q; path.Add(Stops.Count); Stops.Add(new Stop { Id = Stops.Count, Place = -1, Kind = Fill[fill++ % 14], Lon = Math.Atan2(-z, x) / Deg, Lat = Math.Asin(y) / Deg }); Next.Add(new List<int>()); }
			path.Add(r.B); for (int i = 0; i < n; i++) { Next[path[i]].Add(path[i + 1]); Next[path[i + 1]].Add(path[i]); } Paths.Add(path);
		}
		Dist = new int[Stops.Count][]; for (int to = 0; to < Stops.Count; to++) { int[] D = new int[Stops.Count]; for (int i = 0; i < D.Length; i++) D[i] = Inf; List<int> q = new List<int> { to }; D[to] = 0; for (int i = 0; i < q.Count; i++) foreach (int k in Next[q[i]]) if (D[k] == Inf) { D[k] = D[q[i]] + 1; q.Add(k); } Dist[to] = D; }
	}
	public static int Steps(int from, int to) => Dist[to][from];
	/** From a through b to the next named place */
	public static (int Id, int Steps) LeadsTo(int a, int b) { int p = a, id = b, n = 1; while (Stops[id].Place < 0) { int to = -1; foreach (int k in Next[id]) if (k != p) { to = k; break; } p = id; id = to; n++; } return (id, n); }
	public static bool IsPort(int space) => Stops[space].Kind == SpaceKind.Airport || Stops[space].Kind == SpaceKind.Seaport;
	/** Airports lead to airports, seaports to seaports */
	public static List<int> Links(int space) { List<int> o = new List<int>(); if (IsPort(space)) foreach (Stop s in Stops) if (s.Id != space && s.Kind == Stops[space].Kind) o.Add(s.Id); return o; }
	public static List<int> Airports() { List<int> o = new List<int>(); foreach (Stop s in Stops) if (s.Kind == SpaceKind.Airport) o.Add(s.Id); return o; }
	public static int MiniById(string id) => Array.FindIndex(Data.MINIS, m => m.Id == id);
}
}
