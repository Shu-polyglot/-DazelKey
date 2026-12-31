#include "Board.h"
#include <algorithm>
#include <cmath>

namespace hsh
{
namespace
{
constexpr double DEG = 3.141592653589793 / 180; constexpr double GAP = 11; // degrees between spaces
const SpaceKind FILL[] = { SpaceKind::Job, SpaceKind::Surprise, SpaceKind::Train, SpaceKind::Job, SpaceKind::Shop, SpaceKind::Surprise, SpaceKind::Duel, SpaceKind::Job, SpaceKind::Shop, SpaceKind::Surprise, SpaceKind::Train, SpaceKind::Job, SpaceKind::Duel, SpaceKind::Shop };
Board build()
{
	Board B; for (size_t i = 0; i < PLACES.size(); i++) B.spaces.push_back({ static_cast<int>(i), PLACES[i].kind, PLACES[i].lon, PLACES[i].lat, static_cast<int>(i) });
	B.next.resize(PLACES.size()); int fill = 0;
	for (const Road& r : ROADS)
	{
		const V3 a = toVec(PLACES[r.a].lon, PLACES[r.a].lat), b = toVec(PLACES[r.b].lon, PLACES[r.b].lat);
		const double d = std::acos(std::max(-1.0, std::min(1.0, a.x * b.x + a.y * b.y + a.z * b.z))) / DEG, w = d * DEG; const int n = std::max(2, static_cast<int>(std::floor(d / GAP + 0.5))); Path path{ r.a, r.b, { r.a } };
		for (int i = 1; i < n; i++)
		{
			const double t = static_cast<double>(i) / n, p = std::sin((1 - t) * w) / std::sin(w), q = std::sin(t * w) / std::sin(w), x = a.x * p + b.x * q, y = a.y * p + b.y * q, z = a.z * p + b.z * q;
			const int id = static_cast<int>(B.spaces.size()); B.spaces.push_back({ id, FILL[fill++ % 14], std::atan2(-z, x) / DEG, std::asin(y) / DEG, -1 }); B.next.emplace_back(); path.ids.push_back(id);
		}
		path.ids.push_back(r.b); for (int i = 0; i < n; i++) { B.next[path.ids[i]].push_back(path.ids[i + 1]); B.next[path.ids[i + 1]].push_back(path.ids[i]); }
		B.paths.push_back(path);
	}
	const int size = static_cast<int>(B.spaces.size()); B.dist.assign(size, std::vector<int>(size, INF));
	for (int to = 0; to < size; to++) { std::vector<int>& D = B.dist[to]; std::vector<int> q{ to }; D[to] = 0; for (size_t i = 0; i < q.size(); i++) for (int k : B.next[q[i]]) if (D[k] == INF) { D[k] = D[q[i]] + 1; q.push_back(k); } }
	return B;
}
}
V3 toVec(double lon, double lat) { return { std::cos(lat * DEG) * std::cos(lon * DEG), std::sin(lat * DEG), -std::cos(lat * DEG) * std::sin(lon * DEG) }; }
const Board& board() { static const Board B = build(); return B; }
int walkSteps(int from, int to) { return board().dist[to][from]; }
std::vector<int> route(int from, int to) { std::vector<int> out{ from }; for (int at = from; at != to;) { int best = board().next[at][0]; for (int k : board().next[at]) if (walkSteps(k, to) < walkSteps(best, to)) best = k; at = best; out.push_back(at); } return out; }
Leads leadsTo(int a, int b) { Leads L{ b, 1, { a, b } }; int p = a; while (board().spaces[L.id].place < 0) { int to = NONE; for (int k : board().next[L.id]) if (k != p) { to = k; break; } p = L.id; L.id = to; L.steps++; L.ids.push_back(to); } return L; }
bool isPort(int space) { const SpaceKind k = board().spaces[space].kind; return k == SpaceKind::Airport || k == SpaceKind::Seaport; }
std::vector<int> linksAt(int space) { std::vector<int> out; if (!isPort(space)) return out; for (const Space& s : board().spaces) if (s.id != space && s.kind == board().spaces[space].kind) out.push_back(s.id); return out; }
std::vector<int> airports() { std::vector<int> out; for (const Space& s : board().spaces) if (s.kind == SpaceKind::Airport) out.push_back(s.id); return out; }
int placeByKey(const std::string& key) { for (size_t i = 0; i < PLACES.size(); i++) if (key == PLACES[i].key) return static_cast<int>(i); return NONE; }
int miniById(const std::string& id) { for (size_t i = 0; i < MINIS.size(); i++) if (id == MINIS[i].id) return static_cast<int>(i); return NONE; }
}
