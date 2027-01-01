using UnityEngine;

namespace HotSpot.Game
{
/** Shows the world in any scene, also an empty one: everything is made in code. No text, no sound. */
public sealed class Boot : MonoBehaviour
{
	static bool on; float slow, good, wait = 2; int tier; static readonly float[] Dots = { 2, 1.5f, 1.1f, 0.85f };
	[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
	static void Go() { if (!on) new GameObject("Hot Spot Hunt").AddComponent<Boot>(); }
	void Awake() { on = true; QualitySettings.vSyncCount = 1; QualitySettings.shadows = ShadowQuality.Disable; RenderSettings.fog = false; Map map = new GameObject("Map").AddComponent<Map>(); map.Build(); new GameObject("Camera").AddComponent<View>().Build(map.gameObject); }
	void Start() => Web.Ready();
	/* fewer dots when the pictures come too slowly, more again only after a long quiet time */
	void Update() { float dt = Time.unscaledDeltaTime; if ((wait -= dt) > 0 || dt > 0.5f || Input.GetMouseButton(0)) return; slow = Mathf.Lerp(slow, dt, 0.04f); if (slow > 0.026f && tier < 3) { tier++; good = 0; slow = 0.016f; wait = 3; Web.Sharp(Dots[tier]); } else if (slow < 0.0185f && tier > 0) { good += dt; if (good > 25) { tier--; good = 0; wait = 3; Web.Sharp(Dots[tier]); } } else good = 0; }
}
}
