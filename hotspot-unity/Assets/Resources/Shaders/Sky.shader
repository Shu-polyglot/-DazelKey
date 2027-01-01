// Behind everything. On the map: a poster sky, bright at the bottom of the picture. In a place: the real sky around the visitor, with its sun and clouds.
Shader "HotSpot/Sky"
{
	Properties { _Top ("Top", Color) = (0.16,0.55,0.86,1) _Low ("Low", Color) = (0.78,0.93,0.98,1) _Real ("In a place", Float) = 0 }
	SubShader
	{
		Tags { "Queue" = "Background" "RenderType" = "Background" "PreviewType" = "Skybox" }
		Pass
		{
			ZWrite Off Cull Off
			CGPROGRAM
			#pragma target 3.0
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			float4 _Top, _Low; float _Real; float4 _HsSun; float _HsClock; struct v2f { float4 pos : SV_POSITION; float4 at : TEXCOORD0; float3 dir : TEXCOORD1; };
			v2f vert (float4 vertex : POSITION) { v2f o; o.pos = UnityObjectToClipPos(vertex); o.at = ComputeScreenPos(o.pos); o.dir = vertex.xyz; return o; }
			//< this part is also drawn by Tests/Standins/preview.cjs: whole numbers need a point
			float H (float2 p) { float3 q = frac(float3(p.x, p.y, p.x) * 0.1031); q += dot(q, q.yzx + 33.33); return frac((q.x + q.y) * q.z); }
			float N (float2 p) { float2 i = floor(p), f = frac(p); f = f * f * (3.0 - 2.0 * f); return lerp(lerp(H(i), H(i + float2(1.0, 0.0)), f.x), lerp(H(i + float2(0.0, 1.0)), H(i + float2(1.0, 1.0)), f.x), f.y); }
			float Cloud (float2 p) { return N(p) * 0.5 + N(p * 2.1 + 7.3) * 0.27 + N(p * 4.3 + 1.7) * 0.14 + N(p * 9.1 + 4.1) * 0.07; }
			float4 frag (v2f i) : SV_Target
			{
				float3 poster = lerp(_Low.rgb, _Top.rgb, smoothstep(0.1, 1.0, i.at.y / i.at.w)), d = normalize(i.dir); float up = max(d.y, 0.0), sun = saturate(dot(d, _HsSun.xyz));
				float3 c = lerp(float3(0.80, 0.90, 0.96), float3(0.20, 0.50, 0.84), 1.0 - exp(-up * 3.4)); float2 p = d.xz / (up + 0.16) * 1.5 + float2(_HsClock * 0.006, 3.0); float a = Cloud(p), b = Cloud(p + _HsSun.xz * 0.16), m = smoothstep(0.47, 0.66, a) * smoothstep(0.01, 0.2, up);
				c = lerp(c, lerp(float3(1.0, 0.99, 0.97), float3(0.72, 0.79, 0.87), saturate((b - 0.44) * 2.6)), m * 0.92); c += float3(1.0, 0.9, 0.7) * (pow(sun, 900.0) * 1.2 + pow(sun, 24.0) * 0.16) * (1.0 - m * 0.6);
				return float4(lerp(poster, c, _Real), 1.0);
			}
			//>
			ENDCG
		}
	}
}
