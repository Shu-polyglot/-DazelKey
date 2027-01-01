using System.Collections.Generic;
using UnityEngine;

namespace HotSpot.Game
{
/** The shadows of a place that never changes: one depth picture from the sun, drawn once in code when the place is built. 16 bits in two channels. */
public static class SunMap
{
	public const int Size = 2048; const float Depth = 500;
	/** mid, half: the square part of the place that has shadows */
	public static void Cast(Material on, IEnumerable<Clay> all, Vector3 sun, Vector3 mid, float half)
	{
		Vector3 x = Vector3.Cross(Vector3.up, sun).normalized, y = Vector3.Cross(sun, x); float k = Size / (2 * half); float[] z = new float[Size * Size]; for (int i = 0; i < z.Length; i++) z[i] = -1e9f;
		foreach (Clay c in all)
		{
			List<Vector3> v = c.Points; List<int> t = c.Sides; Vector3[] p = new Vector3[v.Count]; for (int i = 0; i < p.Length; i++) { Vector3 q = v[i] - mid; p[i] = new Vector3(Vector3.Dot(q, x) * k + Size / 2f - 0.5f, Vector3.Dot(q, y) * k + Size / 2f - 0.5f, Vector3.Dot(q, sun)); }
			for (int i = 0; i < t.Count; i += 3)
			{
				Vector3 a = p[t[i]], b = p[t[i + 1]], d = p[t[i + 2]]; float area = (b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y); if (area > -1e-6f && area < 1e-6f) continue;
				int x0 = Mathf.Max(0, (int)Mathf.Min(a.x, Mathf.Min(b.x, d.x))), x1 = Mathf.Min(Size - 1, (int)Mathf.Max(a.x, Mathf.Max(b.x, d.x)) + 1), y0 = Mathf.Max(0, (int)Mathf.Min(a.y, Mathf.Min(b.y, d.y))), y1 = Mathf.Min(Size - 1, (int)Mathf.Max(a.y, Mathf.Max(b.y, d.y)) + 1); float r = 1 / area;
				for (int j = y0; j <= y1; j++) for (int e = x0; e <= x1; e++) { float u = ((b.x - e) * (d.y - j) - (d.x - e) * (b.y - j)) * r, w = ((d.x - e) * (a.y - j) - (a.x - e) * (d.y - j)) * r, o = 1 - u - w; if (u < 0 || w < 0 || o < 0) continue; float h = u * a.z + w * b.z + o * d.z; int at = j * Size + e; if (h > z[at]) z[at] = h; }
			}
		}
		byte[] m = new byte[Size * Size * 2]; for (int i = 0; i < z.Length; i++) { int q = (int)(Mathf.Clamp01(z[i] / Depth + 0.5f) * 65535); m[i * 2] = (byte)(q >> 8); m[i * 2 + 1] = (byte)q; }
		on.SetTexture("_Sun", Kit.Sheet(Size, Size, TextureFormat.RG16, m)); Shader.SetGlobalVector("_SunX", x / (2 * half)); Shader.SetGlobalVector("_SunY", y / (2 * half)); Shader.SetGlobalVector("_SunZ", sun / Depth); Shader.SetGlobalVector("_SunAt", mid);
	}
}
}
