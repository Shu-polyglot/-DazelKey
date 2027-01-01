/* The board without any Unity type. Tests/run.sh compiles the same files alone. */
namespace HotSpot.Core
{
/** Only the color of a space depends on this. The order must stay: Globe.Tint follows it. */
public enum SpaceKind { Start, Country, Airport, Seaport, Job, Surprise, Shop, Train, Duel }
/** Toy: the landmark beside it */
public sealed class Place { public readonly string Key, Toy; public readonly double Lon, Lat; public readonly SpaceKind Kind; public Place(string key, double lon, double lat, SpaceKind kind, string toy) { Key = key; Lon = lon; Lat = lat; Kind = kind; Toy = toy; } }
public readonly struct Road { public readonly int A, B; public Road(int a, int b) { A = a; B = b; } }
}
