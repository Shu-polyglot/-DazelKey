// The places and roads of the board, taken over from the live game.
namespace HotSpot.Core
{
public static class Data
{
	public static readonly Place[] PLACES =
	{
		new Place("start", 139, 39, SpaceKind.Start, "tokyo"),
		new Place("france", 4, 50, SpaceKind.Country, "paris"),
		new Place("spain", -8, 37, SpaceKind.Country, "madrid"),
		new Place("greece", 24, 41, SpaceKind.Country, "athens"),
		new Place("egypt", 30, 23, SpaceKind.Country, "cairo"),
		new Place("kenya", 38, -3, SpaceKind.Country, "nairobi"),
		new Place("india", 77, 21, SpaceKind.Country, "mumbai"),
		new Place("thailand", 100, 10, SpaceKind.Country, "bangkok"),
		new Place("china", 107, 40, SpaceKind.Country, "beijing"),
		new Place("australia", 140, -28, SpaceKind.Country, "sydney"),
		new Place("usa", -77, 42, SpaceKind.Country, "newyork"),
		new Place("peru", -74, -15, SpaceKind.Country, "lima"),
		new Place("brazil", -46, -14, SpaceKind.Country, "rio"),
		new Place("finland", 27, 64, SpaceKind.Airport, "baikal"),
		new Place("westcoast", -119, 39, SpaceKind.Airport, "losangeles"),
		new Place("hongkong", 117, 22, SpaceKind.Airport, "manila"),
		new Place("panama", -80, 11, SpaceKind.Seaport, "havana"),
		new Place("newzealand", 174, -42, SpaceKind.Seaport, "auckland"),
		new Place("southafrica", 23, -31, SpaceKind.Seaport, "capetown")
	};
	public static readonly Road[] ROADS =
	{
		new Road(0, 8),
		new Road(0, 15),
		new Road(0, 14),
		new Road(0, 9),
		new Road(8, 15),
		new Road(8, 13),
		new Road(8, 6),
		new Road(15, 7),
		new Road(7, 6),
		new Road(7, 9),
		new Road(9, 17),
		new Road(17, 11),
		new Road(17, 14),
		new Road(6, 4),
		new Road(6, 5),
		new Road(4, 3),
		new Road(4, 5),
		new Road(4, 2),
		new Road(5, 18),
		new Road(18, 9),
		new Road(18, 12),
		new Road(3, 1),
		new Road(3, 13),
		new Road(1, 2),
		new Road(1, 13),
		new Road(2, 12),
		new Road(2, 10),
		new Road(13, 10),
		new Road(10, 14),
		new Road(10, 16),
		new Road(14, 16),
		new Road(16, 11),
		new Road(16, 12),
		new Road(11, 12)
	};
}
}
