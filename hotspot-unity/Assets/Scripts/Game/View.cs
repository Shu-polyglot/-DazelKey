using UnityEngine;

namespace HotSpot.Game
{
/** The camera: the whole globe in the middle of any screen. It goes slowly around, so every place comes by; with reduced motion it stands still in front of Japan and China. */
public sealed class View : MonoBehaviour
{
	const float Wide = 35, Turn = 90, First = 122, North = 8; float clock; Camera eye; // degrees, seconds for one round, where it starts
	public void Build() { foreach (Camera c in Camera.allCameras) Destroy(c.gameObject); eye = gameObject.AddComponent<Camera>(); eye.clearFlags = CameraClearFlags.Skybox; eye.fieldOfView = Wide; eye.nearClipPlane = 5; eye.allowHDR = false; RenderSettings.skybox = Kit.Paint("Sky"); LateUpdate(); }
	void LateUpdate()
	{
		if (!Kit.Calm) clock += Mathf.Min(Time.unscaledDeltaTime, 0.1f); float half = Wide / 2 * Mathf.Deg2Rad, side = Mathf.Atan(Mathf.Tan(half) * Screen.width / Mathf.Max(1, Screen.height)), far = Mathf.Max((Kit.R + 1.6f) / Mathf.Sin(half), (Kit.R + 0.9f) / Mathf.Sin(side)); // landmarks fit at the top, spaces at the sides
		Vector3 look = Kit.Dir(First + clock * 360 / Turn, North), up = Vector3.ProjectOnPlane(Vector3.up, look).normalized; transform.SetPositionAndRotation(look * far, Quaternion.LookRotation(-look, up)); eye.farClipPlane = far + 15; Shader.SetGlobalVector("_HsSun", (look * 0.62f + up * 0.55f - transform.right * 0.55f).normalized);
	}
}
}
