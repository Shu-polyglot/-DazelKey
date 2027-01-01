using System;
using System.Collections.Generic;

namespace HotSpot.Core
{
/** Place: index in PLACES, or -1. X, Z: on the flat map */
public sealed class Stop { public int Id, Place; public SpaceKind Kind; public double X, Z; }
/** The network on the map, built once from PLACES and ROADS. Places come first, so the id of a named space is its index in PLACES. */
public static class Board
{
	static readonly SpaceKind[] Fill = { SpaceKind.Job, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Duel, SpaceKind.Job, SpaceKind.Shop, SpaceKind.Surprise, SpaceKind.Train, SpaceKind.Job, SpaceKind.Duel, SpaceKind.Shop };
	public static readonly List<Stop> Stops = new List<Stop>(); public static readonly List<List<int>> Next = new List<List<int>>(); /** the spaces along each road, ends included */ public static readonly List<List<int>> Paths = new List<List<int>>();
	/** A point of a road, t from 0 to 1. A road over the edge of the map goes on at the other side. */
	public static (double X, double Z) On(Road r, double t)
	{
		Place a = Data.PLACES[r.A], b = Data.PLACES[r.B]; double dx = Flat.Wrap(b.Lon - a.Lon) * Flat.Side, dz = Flat.Z(b.Lat) - Flat.Z(a.Lat), o = Math.Sin(Math.PI * t) * r.Bend / Math.Sqrt(dx * dx + dz * dz); return (Flat.In(Flat.X(a.Lon) + dx * t - dz * o), Flat.Z(a.Lat) + dz * t + dx * o);
	}
	static Board()
	{
		for (int i = 0; i < Data.PLACES.Length; i++) { Place p = Data.PLACES[i]; Stops.Add(new Stop { Id = i, Place = i, Kind = p.Kind, X = Flat.X(p.Lon), Z = Flat.Z(p.Lat) }); Next.Add(new List<int>()); }
		int fill = 0; foreach (Road r in Data.ROADS)
		{
			int n = r.Steps; List<int> path = new List<int> { r.A }; for (int i = 1; i < n; i++) { var at = On(r, (double)i / n); path.Add(Stops.Count); Stops.Add(new Stop { Id = Stops.Count, Place = -1, Kind = Fill[fill++ % 14], X = at.X, Z = at.Z }); Next.Add(new List<int>()); }
			path.Add(r.B); for (int i = 0; i < n; i++) { Next[path[i]].Add(path[i + 1]); Next[path[i + 1]].Add(path[i]); } Paths.Add(path);
		}
	}
}
}
