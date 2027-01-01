/* The board without any Unity type. Tests/run.sh compiles the same files alone. */
namespace HotSpot.Core
{
/** Only the color of a space depends on this. The order must stay: Globe.Tint follows it. */
public enum SpaceKind { Start, Country, Airport, Seaport, Job, Surprise, Shop, Train, Duel }
/** Lon, Lat: its space. Toy: the landmark beside it, at ToyLon, ToyLat. */
public sealed class Place { public readonly string Key, Toy; public readonly double Lon, Lat, ToyLon, ToyLat; public readonly SpaceKind Kind; public Place(string key, double lon, double lat, SpaceKind kind, string toy, double toyLon, double toyLat) { Key = key; Lon = lon; Lat = lat; Kind = kind; Toy = toy; ToyLon = toyLon; ToyLat = toyLat; } }
public readonly struct Road { public readonly int A, B, Steps; public readonly double Bend; public Road(int a, int b, int steps, double bend) { A = a; B = b; Steps = steps; Bend = bend; } }
}
