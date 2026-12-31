#pragma once
#include "Board.h"
#include "Chance.h"

/* A round: a mini-game gives coins and the order of play, then everybody plays one card and does what the space at the end says, nothing more.
   Three hot spots at a time; a photo there costs 10 coins; most photos after 10 rounds win. If the lead is shared, up to 10 extra rounds follow. */
namespace hsh
{
constexpr int ROUNDS = 10, EXTRA = 10, HAND = 5, PHOTO_COST = 10, JUMP_COST = 5, START_COINS = 10, PICK_ROUND = 8, PICK_OF = 3, GOODS = 3, MIN_SEATS = 2, MAX_SEATS = 4;
constexpr int MINI_PAY[4] = { 10, 5, 3, 1 };
/** One person always plays against exactly one computer traveler; more people may add some, up to four seats */
inline int cpuMin(int people) { return people <= 1 ? 1 : 0; }
inline int cpuMax(int people) { return people <= 1 ? 1 : MAX_SEATS - people; }
/** One against the rest: how many have to be beaten; coins for the one, or for each of the others */
inline int duelNeed(int seats) { return std::min(2, seats - 1); }
constexpr int DUEL_ONE = 10; inline int duelRest(int seats) { return seats == 2 ? 5 : 3; }
/** Birthday and snacks: coins per other traveler */
inline int giftOf(int seats) { return seats == 2 ? 4 : seats == 3 ? 3 : 2; }

/** The caller has to pass 2 to 4 travelers */
Result createGame(const std::vector<Setup>& setup, uint32_t seed, const std::vector<int>& recent = {});
bool isLegal(const GameState& s, int by, const Action& a);
/** An illegal action changes nothing and has no events */
Result reduce(const GameState& s, int by, const Action& a);
std::vector<int> exits(const GameState& s); bool canPay(const Player& p); bool canPhoto(const GameState& s);
/** Spaces a plane or coach card can go to from here */ std::vector<int> targets(const GameState& s, Card c);
/** Places 1 to 4: most photos, then most coins. Equal in both = the same place. */ std::vector<int> standing(const std::vector<Player>& P);
/** Every space that can be the end of exactly n steps */ std::vector<int> reachable(const GameState& s, int n);
/** What a computer traveler does */ Action chooseAction(const GameState& s);
inline int photoPlace(int photo) { return photo / 3; }
inline int photoTheme(int photo) { return photo % 3; }
}
