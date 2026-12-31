// Written when the sounds were recorded: where each one lies in audio/sfx.mp3 (start, length in seconds), and after how many seconds a piece of music begins again
using System.Collections.Generic;
using UnityEngine;

namespace HotSpot.Game
{
public static class Cues
{
	public static readonly Dictionary<string, float> Loop = new Dictionary<string, float> { { "title", 47.005f }, { "board", 65.135f }, { "tense", 54.127f }, { "results", 37.676f }, { "intro", 10.924f } };
	public static readonly Dictionary<string, Vector2> Sfx = new Dictionary<string, Vector2>
	{
		{ "tick", new Vector2(0.000f, 0.550f) },
		{ "tap", new Vector2(0.670f, 0.711f) },
		{ "hop", new Vector2(1.501f, 1.025f) },
		{ "roll", new Vector2(2.646f, 0.423f) },
		{ "dice", new Vector2(3.189f, 1.055f) },
		{ "plus", new Vector2(4.365f, 1.840f) },
		{ "minus", new Vector2(6.325f, 0.925f) },
		{ "photo", new Vector2(7.369f, 1.792f) },
		{ "goal", new Vector2(9.282f, 2.248f) },
		{ "lift", new Vector2(11.649f, 0.567f) },
		{ "card", new Vector2(12.336f, 0.845f) },
		{ "jet", new Vector2(13.301f, 1.760f) },
		{ "horn", new Vector2(15.181f, 1.316f) },
		{ "whistle", new Vector2(16.617f, 1.578f) },
		{ "flip", new Vector2(18.314f, 0.913f) },
		{ "deal", new Vector2(19.347f, 0.575f) },
		{ "count", new Vector2(20.042f, 1.014f) },
		{ "go", new Vector2(21.176f, 2.196f) },
		{ "intro", new Vector2(23.492f, 1.597f) },
		{ "good", new Vector2(25.209f, 1.102f) },
		{ "lose", new Vector2(26.432f, 1.545f) },
		{ "win", new Vector2(28.097f, 2.202f) },
		{ "v_intro", new Vector2(30.419f, 1.354f) },
		{ "v_round", new Vector2(31.893f, 0.767f) },
		{ "v_turn", new Vector2(32.780f, 0.631f) },
		{ "v_hot", new Vector2(33.530f, 1.534f) },
		{ "v_mini", new Vector2(35.185f, 1.010f) },
		{ "v_photo", new Vector2(36.314f, 0.840f) },
		{ "v_good", new Vector2(37.274f, 0.641f) },
		{ "v_bad", new Vector2(38.035f, 0.779f) },
		{ "v_last", new Vector2(38.934f, 1.151f) },
		{ "v_win", new Vector2(40.205f, 1.568f) },
		{ "s_hot", new Vector2(41.893f, 6.059f) },
		{ "s_result", new Vector2(48.071f, 3.286f) },
		{ "applause", new Vector2(51.478f, 3.106f) },
		{ "cheer", new Vector2(54.703f, 3.897f) },
		{ "c_soft", new Vector2(58.720f, 1.176f) },
		{ "c_bell", new Vector2(60.016f, 2.404f) },
		{ "c_turn", new Vector2(62.540f, 1.019f) },
		{ "c_good", new Vector2(63.679f, 1.230f) },
		{ "c_gold", new Vector2(65.029f, 2.188f) },
		{ "c_low", new Vector2(67.337f, 1.758f) },
	};
}
}
