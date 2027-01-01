using System;

namespace HotSpot.Core
{
/** The real Earth from Assets/Resources/earth.bytes, made by Tools/earth.py */
public sealed class Earth
{
	public const int W = 2048, H = 1024, CW = 1024, CH = 512, HW = 361, HH = 181; const int Paint = W * H, High = Paint + CW * CH * 4, All = High + HW * HH; public readonly byte[] B;
	public Earth(byte[] b) { if (b == null || b.Length != All) throw new Exception("earth.bytes does not fit"); B = b; }
	static int Col(double lon, int w) { int x = (int)Math.Floor((lon + 180) / 360 * w) % w; return x < 0 ? x + w : x; } static int Row(double lat, int h) => Math.Max(0, Math.Min(h - 1, (int)((90 - lat) / 180 * h)));
	/** Degrees to the next coast, at most 1.5; more than 0 = land */
	public float Coast(double lon, double lat) => (B[Row(lat, H) * W + Col(lon, W)] - 128) / 127f * 1.5f;
	/** The color the land has here, 0 to 1 */
	public (float R, float G, float B) Land(double lon, double lat) { int i = Paint + (Row(lat, CH) * CW + Col(lon, CW)) * 4; return (B[i] / 255f, B[i + 1] / 255f, B[i + 2] / 255f); }
	/** How high the ground stands above the sea, in units of the globe. x, y: whole degrees from the west and from the north. */
	public float Corner(int x, int y) => B[High + Math.Max(0, Math.Min(180, y)) * HW + ((x % 360) + 360) % 360] / 255f;
	public float Height(double lon, double lat) { double x = lon + 180, y = Math.Max(0, Math.Min(180, 90 - lat)); int i = (int)Math.Floor(x), j = (int)Math.Floor(y); float u = (float)(x - i), v = (float)(y - j); return (Corner(i, j) * (1 - u) + Corner(i + 1, j) * u) * (1 - v) + (Corner(i, j + 1) * (1 - u) + Corner(i + 1, j + 1) * u) * v; }
	public byte[] CoastLayer() => Part(0, Paint); public byte[] PaintLayer() => Part(Paint, High - Paint); byte[] Part(int from, int n) { byte[] o = new byte[n]; Array.Copy(B, from, o, 0, n); return o; }
}
}
