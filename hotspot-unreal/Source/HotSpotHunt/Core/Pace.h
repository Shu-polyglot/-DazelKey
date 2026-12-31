#pragma once
/** Seconds. The rhythm of the live game (world-trip/src/pace.ts); every number is a minimum for a player who does not touch anything. */
namespace hsh { namespace pace {
constexpr double Mission = 6, Round = 5, Turn = 3, Card = 1.7, Wind = 3, Orbit = 5.5, Coins = 2, StepShort = 0.92, StepLong = 0.8, Shop = 2.6, Town = 5, Event = 4, Pick = 3, Mini = 5, Result = 5, Line = 1.2, Reveal = 5.5, RoundEnd = 6, Goal = 6, Close = 0.7, Open = 0.7, Still = 0.15, Least = 0.9;
inline double stepTime(int spaces) { return spaces > 8 ? StepLong : StepShort; }
inline double resultTime(int lines) { return Result + Line * (lines > 1 ? lines - 1 : 0); }
} }
