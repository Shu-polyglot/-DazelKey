#pragma once
#include "Data.h"

namespace hsh
{
struct V3 { double x, y, z; };
/** lon, lat in degrees to a point on the unit globe, y up (as in the live game) */
V3 toVec(double lon, double lat);
struct Space { int id; SpaceKind kind; double lon, lat; /** index in PLACES, or -1 */ int place; };
/** ids: the spaces along the road, ends included */
struct Path { int a, b; std::vector<int> ids; };
struct Board { std::vector<Space> spaces; std::vector<std::vector<int>> next; std::vector<Path> paths; std::vector<std::vector<int>> dist; };
/** Built once from PLACES and ROADS. Places come first, so the id of a named space is its index in PLACES. */
const Board& board();
int walkSteps(int from, int to); std::vector<int> route(int from, int to);
struct Leads { int id, steps; std::vector<int> ids; }; /** Walk from a through b until the next named place */ Leads leadsTo(int a, int b);
bool isPort(int space); /** airports lead to airports, seaports to seaports */ std::vector<int> linksAt(int space); std::vector<int> airports();
constexpr int INF = 1 << 28;
}
