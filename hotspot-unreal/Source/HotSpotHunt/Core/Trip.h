#pragma once
#include "Rules.h"

namespace hsh
{
/** One game on this device. It is saved as its start and the list of all actions, and loaded by playing them again. */
class Trip
{
public:
	/** false = not an allowed mix of people and computer travelers */
	static bool allowed(const std::vector<Setup>& setup);
	std::vector<Event> start(const std::vector<Setup>& setup, uint32_t seed, const std::vector<int>& recent = {});
	/** by = a person. Empty = not allowed now. */ std::vector<Event> send(int by, const Action& a);
	/** Lets the computer traveler whose turn it is play one action */ bool cpuTurn() const; std::vector<Event> cpuStep();
	const GameState& state() const { return Now; } const std::vector<Setup>& setup() const { return Who; }
	std::string save() const; bool load(const std::string& text);
private:
	GameState Now; std::vector<Setup> Who; uint32_t Seed = 0; std::vector<int> Recent; struct Entry { int by; Action a; }; std::vector<Entry> Log; std::vector<Event> play(int by, const Action& a);
};
std::string writeAction(const Action& a); bool readAction(const std::string& line, Action& out);
}
