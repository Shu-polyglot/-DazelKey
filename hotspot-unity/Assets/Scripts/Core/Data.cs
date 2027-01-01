// The places and roads of the board. Kinds and roads are those of the live game; the positions are real since WORLD-01.
namespace HotSpot.Core
{
public static class Data
{
	/* key, where its space lies, kind, its landmark and where that stands: in the real city. The space lies beside it, in the same country or on the sea next to it. */
	public static readonly Place[] PLACES =
	{
		new Place("start", 144, 33.1, SpaceKind.Start, "tokyo", 139.7, 35.7) /* Tokyo */,
		new Place("france", 1.8, 44.5, SpaceKind.Country, "paris", 2.35, 48.85) /* Paris */,
		new Place("spain", -8, 37.5, SpaceKind.Country, "madrid", -3.7, 40.4) /* Madrid */,
		new Place("greece", 18.9, 36.1, SpaceKind.Country, "athens", 23.7, 38) /* Athens */,
		new Place("egypt", 28.8, 26, SpaceKind.Country, "cairo", 31.2, 30) /* Cairo */,
		new Place("kenya", 37.7, 3.6, SpaceKind.Country, "nairobi", 36.8, -1.3) /* Nairobi */,
		new Place("india", 78.6, 20, SpaceKind.Country, "mumbai", 72.9, 19.1) /* Mumbai */,
		new Place("thailand", 102.6, 17.7, SpaceKind.Country, "bangkok", 100.5, 13.75) /* Bangkok */,
		new Place("china", 112.3, 36.5, SpaceKind.Country, "beijing", 116.4, 39.9) /* Beijing */,
		new Place("australia", 145.2, -33.3, SpaceKind.Country, "sydney", 151.2, -33.9) /* Sydney */,
		new Place("usa", -79, 42.9, SpaceKind.Country, "newyork", -74, 40.7) /* New York */,
		new Place("peru", -75.5, -10.1, SpaceKind.Country, "lima", -72, -13.5) /* Machu Picchu */,
		new Place("brazil", -45.3, -18.9, SpaceKind.Country, "rio", -43.2, -22.9) /* Rio de Janeiro */,
		new Place("finland", 24.8, 66.9, SpaceKind.Airport, "baikal", 26, 62.5) /* Finland, lakeland */,
		new Place("westcoast", -120.5, 38, SpaceKind.Airport, "losangeles", -118.2, 34.05) /* Los Angeles */,
		new Place("hongkong", 117.3, 18.7, SpaceKind.Airport, "manila", 114.2, 22.3) /* Hong Kong */,
		new Place("panama", -78.4, 13.5, SpaceKind.Seaport, "havana", -79.5, 9) /* Panama City */,
		new Place("newzealand", 179, -42.4, SpaceKind.Seaport, "auckland", 176.2, -38.1) /* Rotorua, North Island */,
		new Place("southafrica", 23.6, -31.3, SpaceKind.Seaport, "capetown", 18.4, -33.9) /* Cape Town */
	};
	/* from, to, how many steps, how far its middle bends to the side on the map, in units, so that it passes the landmarks */
	public static readonly Road[] ROADS =
	{
		new Road(0, 8, 2, 0.04),
		new Road(0, 15, 2, 0.05),
		new Road(0, 14, 7, 0.16),
		new Road(0, 9, 6, -0.04),
		new Road(8, 15, 2, 0.18),
		new Road(8, 13, 5, -0.01),
		new Road(8, 6, 3, 0),
		new Road(15, 7, 2, -0.02),
		new Road(7, 6, 2, 0.08),
		new Road(7, 9, 5, 0),
		new Road(9, 17, 3, -0.49),
		new Road(17, 11, 9, -0.07),
		new Road(17, 14, 9, 0.01),
		new Road(6, 4, 4, -0.37),
		new Road(6, 5, 4, 0.48),
		new Road(4, 3, 2, 0.01),
		new Road(4, 5, 2, -0.03),
		new Road(4, 2, 3, -0.03),
		new Road(5, 18, 3, -0.65),
		new Road(18, 9, 9, -0.04),
		new Road(18, 12, 6, -0.18),
		new Road(3, 1, 2, -0.06),
		new Road(3, 13, 2, 0.28),
		new Road(1, 2, 2, -0.63),
		new Road(1, 13, 2, 0.01),
		new Road(2, 12, 6, -0.2),
		new Road(2, 10, 5, -0.37),
		new Road(13, 10, 5, -0.1),
		new Road(10, 14, 3, -0.01),
		new Road(10, 16, 3, -0.03),
		new Road(14, 16, 4, 0.08),
		new Road(16, 11, 2, 0.31),
		new Road(16, 12, 4, -0.15),
		new Road(11, 12, 2, 0.02)
	};
	/* lon, lat, size, model: real mountains */
	public static readonly (double Lon, double Lat, float Size, int Toy)[] PEAKS =
	{
		(86.9, 28.0, 1.05f, 1) /* Everest */, (81, 30.3, 0.85f, 0), (76.5, 35.9, 0.95f, 1) /* K2 */, (80.1, 42, 0.75f, 0) /* Tian Shan */, (87, 49.5, 0.7f, 1) /* Altai */, (7.9, 46, 0.6f, 0) /* Alps */, (43.5, 42.9, 0.6f, 1) /* Caucasus */, (-7, 31.3, 0.55f, 2) /* Atlas */, (38.5, 12.5, 0.6f, 2) /* Ethiopia */, (29.4, -29.3, 0.55f, 2) /* Drakensberg */,
		(-70, -32.7, 0.85f, 1) /* Aconcagua */, (-78.3, -1.4, 0.6f, 0) /* Chimborazo */, (-67.5, -21, 0.7f, 2), (-73, -49.3, 0.6f, 1) /* Patagonia */, (-106, 39.3, 0.75f, 1) /* Rocky Mountains */, (-117, 51.5, 0.75f, 0) /* Canadian Rockies */, (-151, 63.1, 0.75f, 0) /* Denali */, (60, 64, 0.5f, 2) /* Ural */, (8.3, 61.6, 0.5f, 2) /* Norway */, (137.5, -4, 0.55f, 0) /* New Guinea */, (170.2, -43.6, 0.45f, 0) /* Southern Alps */, (160.5, 56, 0.5f, 0) /* Kamchatka */, (-63.4, -71.4, 0.55f, 1) /* Mount Jackson */
	};
}
}
