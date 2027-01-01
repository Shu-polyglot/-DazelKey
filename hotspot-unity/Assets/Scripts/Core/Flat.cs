using System;

namespace HotSpot.Core
{
/** The flat map: longitude to the right, latitude up, both true to scale at 36 degrees (Tokyo). Cut in the Atlantic, so that the Pacific is whole. */
public static class Flat
{
	public const double Unit = Math.PI / 18, Mid = 155, North = 84, South = -74; public static readonly double Side = Math.Cos(36 * Math.PI / 180) * Unit, Width = 360 * Side, Top = North * Unit, Low = South * Unit;
	public static double Wrap(double d) => d - 360 * Math.Floor((d + 180) / 360); public static double X(double lon) => Wrap(lon - Mid) * Side; public static double Z(double lat) => lat * Unit;
	public static double Lon(double x) => Wrap(x / Side + Mid); public static double Lat(double z) => z / Unit; /** the same point, inside the map */ public static double In(double x) => x - Width * Math.Floor((x + Width / 2) / Width);
}
}
