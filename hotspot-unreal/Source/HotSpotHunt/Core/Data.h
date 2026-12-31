#pragma once
#include "Types.h"

/* All fixed data. Data.gen.cpp is written by Tools/export.mjs from the sources of the live game; do not edit it by hand. */
namespace hsh
{
struct Place { const char* key; Pair name; double lon, lat; SpaceKind kind; /** landmark model */ const char* toy; };
struct Road { int a, b; };
struct VehicleDef { const char* key; Pair name; Pair note; int price; /** chosen by the player; 0 = none */ int steps[3]; int stepCount; /** drawn by lot; 0 = no lot */ int lotFrom, lotTo; const char* reach; };
struct JobDef { const char* id; Pair title, text; int pay; };
struct SurpriseDef { const char* id; Pair title, text; bool good; };
enum class Cat : uint8_t { Reflex, Memory, Quiz, Luck, Social, Drawing, Timing };
enum class Engine : uint8_t { RedLight, Signal, Targets, Quiz, Dodge, Order, GoNoGo, Cells, Changed, Recall, Sequence, Where, Slider, Scramble, Picks, Bomb, Dice, Draw, Pixel, Clock, Bar, Hunt, Shells, Race, Boxes };
enum class Unit : uint8_t { Points, Ms, Off, Dev };
struct MiniDef { const char* id; Pair name; Cat cat; Engine engine; int sec; Pair rule; Unit unit; /** a game of chance: the computer plays it for real */ bool chance; int cpuLow, cpuHigh; const char* arg; bool high() const { return unit == Unit::Points; } };
struct Truth { bool ok; Pair text; };
struct Who { Pair q, a; };
struct Height { Pair name; double m; };
struct Guess { Pair q; int a, min, max; Pair unit; };
struct Swatch { const char* color; Pair name; };
struct FlagDef { Pair name; char kind; std::vector<const char*> colors; };
struct P2 { double x, y; };
struct Shape { const char* key; Pair name; std::vector<std::vector<P2>> lines; };

extern const std::vector<Place> PLACES; extern const std::vector<Road> ROADS; extern const VehicleDef VEHICLE[VehicleCount];
extern const Pair THEMES[3]; /** [place - 1][theme] */ extern const Pair SOUVENIRS[12][3]; extern const Pair FIGURES[4]; /** wide 2.0:1 mask, one bit per point, 1 = land */
extern const std::vector<JobDef> JOBS; extern const std::vector<SurpriseDef> SURPRISES; extern const std::vector<MiniDef> MINIS; extern const double SKILL[7][4];
extern const std::vector<Truth> TRUTHS; extern const std::vector<Who> WHO; extern const std::vector<Pair> FAKES, FACTS, CROWD; extern const std::vector<Height> HEIGHTS; extern const std::vector<Guess> GUESSES; extern const std::vector<Swatch> SWATCHES; extern const std::vector<FlagDef> FLAGS; extern const std::vector<Shape> SHAPES; extern const std::vector<const char*> PIXELS;
/** names of the map, cut into letters */ extern const std::vector<std::vector<const char*>> WORDS_EN, WORDS_JA;
int placeByKey(const std::string& key); int miniById(const std::string& id);
}
