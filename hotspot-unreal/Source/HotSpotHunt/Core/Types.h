#pragma once
/* The rules of HOT SPOT HUNT in plain C++17: no Unreal types, no exceptions, no RTTI. The same files are compiled by UnrealBuildTool
   and by Tests/run.sh, where they are compared step by step with the TypeScript rules of the live game (world-trip/src/core). */
#include <cstdint>
#include <functional>
#include <string>
#include <vector>

namespace hsh
{
/** A fixed text in both languages */
struct Pair { const char* en; const char* ja; };
/** A text put together at run time */
struct Text { std::string en, ja; Text() {} Text(const Pair& p) : en(p.en), ja(p.ja) {} Text(std::string e, std::string j) : en(std::move(e)), ja(std::move(j)) {} bool empty() const { return en.empty(); } };
using Rand = std::function<double()>;

enum class SpaceKind : uint8_t { Start, Country, Airport, Seaport, Job, Surprise, Shop, Train, Duel };
/** The order of the shop list. Do not change: the random numbers depend on it. */
enum Vehicle : int { VTrain, VBalloon, VTaxi, VHeli, VPlane, VCoach, VehicleCount };
/** A card is 1, 2 or 3 (walking, face down) or 4 + Vehicle (open) */
using Card = int;
inline bool isVehicle(Card c) { return c >= 4 && c < 4 + VehicleCount; }
inline Vehicle vehicleOf(Card c) { return static_cast<Vehicle>(c - 4); }
enum class Phase : uint8_t { Pick, Mini, Move, Fork, Photo, Port, Shop, Duel, Over };
enum Source : int { SStart, SMini, SDuel, SJob, SSurprise, SPhoto, SPort, SShop, SourceCount };
enum class Ride : uint8_t { Plane, Ferry, Bus };

struct Setup { std::string name; int chara = 0; bool cpu = false; };
struct Player : Setup
{
	int id = 0, pos = 0, coins = 0; std::vector<Card> hand; /** place * 3 + theme */ std::vector<int> photos; /** -1 = standing still */ int from = -1; bool ticket = false; int wins = 0; int ledger[SourceCount] = {0, 0, 0, 0, 0, 0, 0, 0};
};
struct Walk { int left = 0; bool fresh = false, quiet = false; /** a card, or 0 */ Card by = 0; };
struct GameState
{
	uint32_t rng = 0; int seq = 0, round = 0; std::vector<Player> players; std::vector<int> order; int at = 0, turn = 0; Phase phase = Phase::Mini;
	/** index in MINIS, or -1 */ int mini = -1; std::vector<int> offer, bag; bool walking = false; Walk walk; /** ids of places */ std::vector<int> hot; int theme = -1; std::vector<int> past; bool last = false; std::vector<Vehicle> goods;
};

enum class Act : uint8_t { Pick, Mini, Card, Go, Photo, Jump, Buy };
constexpr int NONE = -1;
struct Action
{
	Act type = Act::Pick; /** pick, card, buy: which one. photo: 1 = yes */ int i = NONE; /** card: steps for the taxi */ int n = NONE; /** card, go, jump: a space */ int to = NONE; /** mini: results, NONE = played automatically */ std::vector<int> scores;
	static Action pick(int k) { Action a; a.type = Act::Pick; a.i = k; return a; }
	static Action mini(std::vector<int> s) { Action a; a.type = Act::Mini; a.scores = std::move(s); return a; }
	static Action card(int k, int steps = NONE, int goal = NONE) { Action a; a.type = Act::Card; a.i = k; a.n = steps; a.to = goal; return a; }
	static Action go(int space) { Action a; a.type = Act::Go; a.to = space; return a; }
	static Action photo(bool yes) { Action a; a.type = Act::Photo; a.i = yes ? 1 : 0; return a; }
	static Action jump(int space) { Action a; a.type = Act::Jump; a.to = space; return a; }
	static Action buy(int k) { Action a; a.type = Act::Buy; a.i = k; return a; }
};

enum class Ev : uint8_t { Round, Pick, MiniGame, Turn, Draw, Card, Step, Fork, Land, Coins, Photo, Job, DuelStart, Duel, Poor, HotSpots, Gain, Hand, Ticket, Surprise, Swap, Ride, Win };
enum class Why : uint8_t { Start, New, Moved, Final, Taken };
/** What happened, in order. The screen only replays this list. */
struct Event
{
	Ev t = Ev::Round; int p = 0; /** what the numbers mean depends on t, see Rules.cpp */ int a = 0, b = 0, c = 0, d = 0; std::vector<int> list, scores, ranks, pay, order; std::vector<bool> autos;
};
struct Result { GameState state; std::vector<Event> events; };
}
