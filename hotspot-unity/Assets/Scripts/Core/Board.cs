using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
/** Place: index in PLACES, or -1 */
public sealed class Stop { public int Id, Place; public SpaceKind Kind; public double Lon, Lat; }
/** The network on the globe, built once from PLACES and ROADS. Places come first, so the id of a named space is its index in PLACES. */
public static class Board
{
	const double Deg = Math.PI / 180;
	static readonly SpaceKind[] Fill = { SpaceKind.Job, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Duel, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Duel, SpaceKind.Shop };
	public static readonly List<Stop> Stops = new List<Stop>(); public static readonly List<List<int>> Next = new List<List<int>>(); /** the spaces along each road, ends included */ public static readonly List<List<int>> Paths = new List<List<int>>();
	/** Right-handed, y up, as in the live game */
	public static (double X, double Y, double Z) Vec(double lon, double lat) => (Math.Cos(lat * Deg) * Math.Cos(lon * Deg), Math.Sin(lat * Deg), -Math.Cos(lat * Deg) * Math.Sin(lon * Deg));
	static Board()
	{
		for (int i = 0; i < Data.PLACES.Length; i++) { Place p = Data.PLACES[i]; Stops.Add(new Stop { Id = i, Place = i, Kind = p.Kind, Lon = p.Lon, Lat = p.Lat }); Next.Add(new List<int>()); }
		int fill = 0; foreach (Road r in Data.ROADS)
		{
			var a = Vec(Data.PLACES[r.A].Lon, Data.PLACES[r.A].Lat); var b = Vec(Data.PLACES[r.B].Lon, Data.PLACES[r.B].Lat); double w = Math.Acos(Math.Max(-1, Math.Min(1, a.X * b.X + a.Y * b.Y + a.Z * b.Z))), sx = a.Y * b.Z - a.Z * b.Y, sy = a.Z * b.X - a.X * b.Z, sz = a.X * b.Y - a.Y * b.X, side = Math.Tan(r.Bend * Deg) / Math.Sqrt(sx * sx + sy * sy + sz * sz); int n = r.Steps; List<int> path = new List<int> { r.A };
			for (int i = 1; i < n; i++) { double t = (double)i / n, p = Math.Sin((1 - t) * w) / Math.Sin(w), q = Math.Sin(t * w) / Math.Sin(w), o = Math.Sin(Math.PI * t) * side, x = a.X * p + b.X * q + sx * o, y = a.Y * p + b.Y * q + sy * o, z = a.Z * p + b.Z * q + sz * o; path.Add(Stops.Count); Stops.Add(new Stop { Id = Stops.Count, Place = -1, Kind = Fill[fill++ % 14], Lon = Math.Atan2(-z, x) / Deg, Lat = Math.Asin(y / Math.Sqrt(x * x + y * y + z * z)) / Deg }); Next.Add(new List<int>()); }
			path.Add(r.B); for (int i = 0; i < n; i++) { Next[path[i]].Add(path[i + 1]); Next[path[i + 1]].Add(path[i]); } Paths.Add(path);
		}
	}
}
}
