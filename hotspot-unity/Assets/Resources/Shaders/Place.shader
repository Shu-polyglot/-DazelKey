// A place one stands in, at true size (1 = 1 m). The paint comes from the corners, the fine structure from the formula its number (uv.x) stands for, the shadows from a depth picture seen from the sun (SunMap.cs).
Shader "HotSpot/Place"
{
	Properties { _Sun ("Depth from the sun", 2D) = "black" {} }
	SubShader
	{
		Tags { "RenderType" = "Opaque" "Queue" = "Geometry" }
		Pass
		{
			Cull Off // leaves and petals have two sides; the light uses the corners' own direction
			CGPROGRAM
			#pragma target 3.0
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			sampler2D _Sun; float4 _HsSun, _SunX, _SunY, _SunZ, _SunAt; float _HsClock;
			struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; fixed4 color : COLOR; float2 uv : TEXCOORD0; };
			struct v2f { float4 pos : SV_POSITION; float4 c : COLOR; float3 n : TEXCOORD0; float3 w : TEXCOORD1; float2 u : TEXCOORD2; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.c = v.color; o.n = UnityObjectToWorldNormal(v.normal); o.w = mul(unity_ObjectToWorld, v.vertex).xyz; o.u = v.uv; return o; }
			//< this part is also drawn by Tests/Standins/preview.cjs: whole numbers need a point
			float H (float2 p) { float3 q = frac(float3(p.x, p.y, p.x) * 0.1031); q += dot(q, q.yzx + 33.33); return frac((q.x + q.y) * q.z); }
			float N (float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3.0 - 2.0 * f); return lerp(lerp(H(i), H(i + float2(1.0, 0.0)), f.x), lerp(H(i + float2(0.0, 1.0)), H(i + float2(1.0, 1.0)), f.x), f.y); }
			float Is (float a, float b) { return 1.0 - step(0.5, abs(a - b)); }
			float Line (float x, float w, float f) { float d = abs(frac(x) - 0.5) * 2.0; return smoothstep(1.0 - w - f * 2.0, 1.0 - w + f * 0.5, d) * saturate(1.3 - f * 2.0); }
			float Deep (float2 p) { float4 k = tex2D(_Sun, (p + 0.5) / 2048.0); return (k.r * 65280.0 + k.g * 255.0) / 65535.0; }
			float Lit (float3 w, float3 n)
			{
				float3 q = w + n * 0.12 - _SunAt.xyz; float2 u = float2(dot(q, _SunX.xyz), dot(q, _SunY.xyz)) + 0.5, p = u * 2048.0 - 0.5, f = frac(p), b = floor(p); float d = dot(q, _SunZ.xyz) + 0.5 + 0.0005;
				float a = lerp(lerp(step(Deep(b), d), step(Deep(b + float2(1.0, 0.0)), d), f.x), lerp(step(Deep(b + float2(0.0, 1.0)), d), step(Deep(b + float2(1.0, 1.0)), d), f.x), f.y); float2 o = abs(u - 0.5); return lerp(a, 1.0, smoothstep(0.46, 0.49, max(o.x, o.y)));
			}
			float4 frag (v2f i) : SV_Target
			{
				float3 n = normalize(i.n), w = i.w, v = _WorldSpaceCameraPos - w, c = i.c.rgb, l = _HsSun.xyz; float far = length(v), k = floor(i.u.x + 0.5), m = i.u.y, gloss = i.c.a; v /= far; float2 g = w.xz; float across = abs(n.x) > abs(n.z) ? w.z : w.x;
				// 1 stone slabs, 2 windows, 3 roof tiles, 4 leaves, 5 lawn and gravel, 6 boards, 7 rafters, 8 city ground
				float2 y = abs(n.y) > 0.5 ? g : float2(across, w.y * 1.35), s = y / 1.1; s.x += 0.5 * floor(frac(floor(s.y) * 0.5) * 2.0 + 0.5); float2 fs = fwidth(y / 1.1); float joint = max(Line(s.x + 0.5, 0.03, fs.x), Line(s.y + 0.5, 0.03, fs.y)), slab = (H(floor(s)) - 0.5) * 0.15 + (N(y * 0.35) - 0.5) * 0.12 + (N(y * 14.0) - 0.5) * 0.07 * saturate(1.5 - far * 0.05);
				c *= 1.0 + Is(k, 1.0) * (slab - joint * 0.24);
				float2 a = float2(across / max(m, 0.5), w.y / 3.7); float2 fa = fwidth(a); float pane = (1.0 - Line(a.x + 0.5, 0.26, fa.x)) * (1.0 - Line(a.y + 0.5, 0.36, fa.y)) * (1.0 - step(0.5, n.y)), glass = Is(k, 2.0) * lerp(pane, 0.5 * (1.0 - step(0.5, n.y)), saturate(max(fa.x, fa.y) * 2.0 - 0.5)); c = lerp(c, lerp(float3(0.16, 0.25, 0.34), float3(0.50, 0.66, 0.78), H(floor(a)) * 0.5 + saturate(w.y / 220.0) * 0.5), glass); gloss = lerp(gloss, 0.8, glass);
				float t = m / 0.42, ft = fwidth(t), row = w.y / 0.17, tile = Is(k, 3.0), wave = sin(t * 6.2831853) * saturate(1.0 - ft * 1.6); float rows = Line(row, 0.10, fwidth(row)); c *= 1.0 + tile * (wave * 0.24 - rows * 0.25 + (N(float2(m * 0.5, w.y * 0.8)) - 0.5) * 0.22);
				float leaf = Is(k, 4.0); float3 z = w * 2.6 + m * 5.0; float big = N(z.xy * 0.9 + z.z * 0.7), fine = N(z.xz * 3.1 + z.y * 2.3) * 0.6 + N(z.yz * 6.0 - z.x * 4.0) * 0.4; fine = lerp(fine, 0.5, saturate(far * 0.006)); c *= 1.0 + leaf * ((big - 0.5) * 0.22 + (fine - 0.5) * 0.34); n = normalize(n + leaf * (float3(fine, big, 1.0 - fine) - 0.5) * 0.45);
				float turf = Is(k, 5.0); c *= 1.0 + turf * ((N(g * 0.22) - 0.5) * 0.35 + (N(g * 9.0) - 0.5) * 0.35 * saturate(1.3 - far * 0.02) + (N(g * 31.0) - 0.5) * 0.3 * saturate(1.3 - far * 0.07));
				float b = across / max(m, 0.1); c *= 1.0 - Is(k, 6.0) * Line(b, 0.08, fwidth(b)) * 0.5; float r = m / 0.62; c *= 1.0 - Is(k, 7.0) * 0.55 * (1.0 - Line(r, 0.42, fwidth(r))); c *= 1.0 + Is(k, 8.0) * (N(g * 0.03) - 0.5) * 0.25;
				float d = dot(n, l), sun = Lit(w, normalize(i.n)) * saturate(d * 1.15 + leaf * 0.4); float3 sky = lerp(float3(0.64, 0.58, 0.51), float3(0.58, 0.67, 0.82), n.y * 0.5 + 0.5); float3 o = c * (sky * 0.82 + float3(0.78, 0.71, 0.58) * sun);
				float3 h = normalize(l + v); float rim = pow(1.0 - saturate(dot(n, v)), 4.0); o += gloss * (pow(saturate(dot(n, h)), 70.0) * 0.8 * sun + rim * float3(0.30, 0.38, 0.45)); o = lerp(o, float3(0.78, 0.88, 0.95), 1.0 - exp(-max(far - 40.0, 0.0) * 0.00085)); return float4(o, 1.0);
			}
			//>
			ENDCG
		}
	}
}
