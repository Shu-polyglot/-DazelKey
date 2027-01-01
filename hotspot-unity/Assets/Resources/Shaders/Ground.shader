// The globe: the real coast, colors and depths from Tools/earth.py, drawn for every dot, so the coast is sharp at any distance
Shader "HotSpot/Ground"
{
	Properties { _Coast ("Degrees to the coast", 2D) = "black" {} _Land ("Land color, depth in alpha", 2D) = "white" {} }
	SubShader
	{
		Tags { "RenderType" = "Opaque" "Queue" = "Geometry" }
		Pass
		{
			CGPROGRAM
			#pragma target 3.0
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			sampler2D _Coast, _Land; float4 _HsSun; float _HsClock;
			struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; };
			struct v2f { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 w : TEXCOORD1; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.n = UnityObjectToWorldNormal(v.normal); o.w = mul(unity_ObjectToWorld, v.vertex).xyz; return o; }
			float2 At (float3 d) { return float2(atan2(d.z, d.x) * 0.15915494 + 0.5, acos(clamp(d.y, -1, 1)) * 0.31830989); }
			float Coast (float2 u) { return (tex2D(_Coast, u).r * 255 - 128) * 0.011811; }
			fixed4 frag (v2f i) : SV_Target
			{
				float3 p = normalize(i.w), n = normalize(i.n), e = normalize(_WorldSpaceCameraPos - i.w), l = _HsSun.xyz; float2 u = At(p); float D = Coast(u), w = clamp(fwidth(D), 0.02, 0.4), land = smoothstep(-w, w, D); fixed4 k = tex2D(_Land, u);
				float ice = smoothstep(0.02, 0.1, k.b - k.r * 0.9) * smoothstep(0.8, 0.88, k.g), toSun = Coast(At(normalize(p + l * 0.011))), edge = clamp((D - toSun) * 1.6, -1, 1) * (1 - smoothstep(0.25, 0.9, abs(D)));
				float foam = smoothstep(-0.5, -0.1, D) * (1 - land) * (0.55 + 0.45 * sin(D * 26 - _HsClock * 1.6)), shelf = 1 - smoothstep(0.08, 0.62, k.a); shelf = max(shelf, smoothstep(-1.3, 0, D) * 0.85);
				float3 sea = lerp(lerp(float3(0.05, 0.40, 0.72), float3(0.03, 0.30, 0.62), smoothstep(0.6, 0.95, k.a)), float3(0.27, 0.74, 0.85), shelf) + foam * 0.22, earth = lerp(float3(0.96, 0.88, 0.66), k.rgb, max(smoothstep(0.02, 0.3, D), ice)), c = lerp(sea, earth, land); c *= 1 + edge * lerp(edge < 0 ? 0.22 : 0, 0.24, land);
				float d = dot(n, l), lit = smoothstep(-0.25, 0.55, d), relief = clamp((d - dot(p, l)) * 1.1, -0.35, 0.3) * land; float3 shade = c * (1 + relief) * lerp(float3(0.56, 0.63, 0.80), float3(1.08, 1.04, 0.97), lit); float rim = pow(1 - saturate(dot(p, e)), 3);
				float wave = 1 + 0.22 * (sin(dot(i.w, float3(6.1, 2.3, 8.7)) + _HsClock * 1.3) + sin(dot(i.w, float3(-9.2, 5.4, 3.1)) - _HsClock)), gloss = lerp(0.6, 0.03, land); float spec = pow(saturate(dot(p, normalize(l + e))), lerp(12, 90, gloss)) * gloss * wave;
				return fixed4(shade + rim * float3(0.20, 0.27, 0.32) * (0.4 + 0.6 * lit) + spec * 0.5, 1);
			}
			ENDCG
		}
	}
}
