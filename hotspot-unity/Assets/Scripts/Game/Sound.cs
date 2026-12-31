using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;

namespace HotSpot.Game
{
/** The same music and sounds as the live game, recorded from it (instruments CC0). They load after the first touch and never hold up the start. */
public sealed class Sound : MonoBehaviour
{
	static Sound me; readonly AudioSource[] band = new AudioSource[2]; readonly List<AudioSource> pool = new List<AudioSource>(); readonly List<float> ends = new List<float>(); readonly Dictionary<string, AudioClip> music = new Dictionary<string, AudioClip>(); readonly HashSet<string> asked = new HashSet<string>(); AudioClip all; string want = "", now = ""; int turn; float quiet; bool awake;
	public static bool On { get; private set; } = true; static float Level => On ? 0.8f : 0;
	public void Build() { me = this; On = PlayerPrefs.GetInt("sound", 1) == 1; AudioListener.volume = Level; for (int i = 0; i < 2; i++) band[i] = gameObject.AddComponent<AudioSource>(); for (int i = 0; i < 6; i++) { pool.Add(gameObject.AddComponent<AudioSource>()); ends.Add(0); } }
	public static void Toggle() { On = !On; PlayerPrefs.SetInt("sound", On ? 1 : 0); AudioListener.volume = Level; }
	/** Browsers allow sound only after a touch */
	public static void Wake() { if (me == null || me.awake) return; me.awake = true; me.StartCoroutine(me.Get("sfx", c => me.all = c)); }
	public static void Music(string slot) { if (me != null) me.want = slot; }
	IEnumerator Get(string name, System.Action<AudioClip> then) { using (UnityWebRequest q = UnityWebRequestMultimedia.GetAudioClip(Kit.Local("audio/" + name + ".mp3"), AudioType.MPEG)) { yield return q.SendWebRequest(); if (q.result == UnityWebRequest.Result.Success) then(DownloadHandlerAudioClip.GetContent(q)); else Debug.LogWarning("sound " + name + ": " + q.error); } }
	public static void Play(string name) { if (me == null || me.all == null || !On || !Cues.Sfx.TryGetValue(name, out Vector2 c)) return; int k = 0; for (int i = 0; i < me.pool.Count; i++) { if (!me.pool[i].isPlaying) { k = i; break; } if (me.ends[i] < me.ends[k]) k = i; } AudioSource s = me.pool[k]; s.Stop(); s.clip = me.all; s.time = c.x; s.pitch = Random.Range(0.97f, 1.03f); s.Play(); me.ends[k] = Time.unscaledTime + c.y / s.pitch; if (name.StartsWith("s_")) me.quiet = c.y - 0.4f; }
	void Update()
	{
		for (int i = 0; i < pool.Count; i++) if (pool[i].isPlaying && Time.unscaledTime > ends[i]) pool[i].Stop(); quiet -= Time.unscaledDeltaTime; if (!awake || want == "") return;
		if (!music.TryGetValue(want, out AudioClip c)) { if (asked.Add(want)) { string w = want; StartCoroutine(Get(w, x => music[w] = x)); } } else if (now != want) { now = want; turn = 1 - turn; band[turn].clip = c; band[turn].time = 0; band[turn].volume = 0; band[turn].Play(); }
		/* each recording has a tail longer than the piece: the next round starts on the beat while the tail rings out */
		AudioSource a = band[turn]; if (now != "" && a.clip != null && (a.time >= Cues.Loop[now] || !a.isPlaying)) { if (now == "intro" && want == "intro") { want = "board"; return; } turn = 1 - turn; band[turn].clip = a.clip; band[turn].time = 0; band[turn].volume = a.volume; band[turn].Play(); }
		float step = Time.unscaledDeltaTime * 1.4f; band[turn].volume = Mathf.MoveTowards(band[turn].volume, quiet > 0 ? 0.1f : 0.8f, step); AudioSource old = band[1 - turn]; if (old.isPlaying && old.clip != band[turn].clip) { old.volume = Mathf.MoveTowards(old.volume, 0, step); if (old.volume <= 0) old.Stop(); }
	}
}
}
