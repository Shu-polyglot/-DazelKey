using UnityEngine;

namespace HotSpot.Game
{
/** Starts the game in any scene, also an empty one: everything else is made in code */
public sealed class Boot : MonoBehaviour
{
	float slow, good, wait = 2; int tier; static readonly float[] Dots = { 2, 1.5f, 1.1f, 0.85f };
	[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
	static void Go() { if (Kit.Runner == null) new GameObject("Hot Spot Hunt").AddComponent<Boot>(); }
	void Awake()
	{
		Kit.Runner = this; QualitySettings.vSyncCount = 1; QualitySettings.shadows = ShadowQuality.Disable; foreach (Camera c in Camera.allCameras) Destroy(c.gameObject); Camera eye = new GameObject("Camera").AddComponent<Camera>(); eye.gameObject.AddComponent<AudioListener>(); eye.clearFlags = CameraClearFlags.Skybox; eye.cullingMask = ~(1 << 8); eye.nearClipPlane = 0.5f; eye.farClipPlane = 90; eye.fieldOfView = 35; eye.allowHDR = false; RenderSettings.skybox = Kit.Paint("Sky"); RenderSettings.fog = false;
		Globe g = new GameObject("Globe").AddComponent<Globe>(); g.Build(); CardFan f = new GameObject("Cards").AddComponent<CardFan>(); f.Build(); gameObject.AddComponent<Sound>().Build(); Director d = gameObject.AddComponent<Director>(); d.Globe = g; d.Fan = f; d.Cam = eye; d.Build(); gameObject.AddComponent<Screen2D>().Build(d);
	}
	void Start() => Web.Ready();
	/* fewer dots when the pictures come too slowly, more again only after a long quiet time */
	void Update() { float dt = Time.unscaledDeltaTime; if ((wait -= dt) > 0 || dt > 0.5f) return; slow = Mathf.Lerp(slow, dt, 0.04f); if (slow > 0.026f && tier < 3) { tier++; good = 0; slow = 0.016f; wait = 3; Web.Sharp(Dots[tier]); } else if (slow < 0.0185f && tier > 0) { good += dt; if (good > 25) { tier--; good = 0; wait = 3; Web.Sharp(Dots[tier]); } } else good = 0; }
}
}
