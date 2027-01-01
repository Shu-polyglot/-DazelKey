// The flat map: the real coast, colors and depths from Tools/earth.py, drawn for every dot, so the coast is sharp at any distance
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
			//< this part is also drawn by Tests/Standins/preview.cjs: whole numbers need a point
			float2 At (float3 w) { return float2((w.x / 0.14120010 + 335.0) / 360.0, 0.5 - w.z / 31.4159265); }
			float Coast (float2 u) { return (tex2D(_Coast, u).r * 255.0 - 128.0) * 0.011811; }
			float4 frag (v2f i) : SV_Target
			{
				float3 n = normalize(i.n), e = normalize(_WorldSpaceCameraPos - i.w), l = _HsSun.xyz; float2 u = At(i.w); float D = Coast(u), w = clamp(fwidth(D), 0.02, 0.4), land = smoothstep(-w, w, D); float4 k = tex2D(_Land, u);
				float ice = smoothstep(0.02, 0.1, k.b - k.r * 0.9) * smoothstep(0.8, 0.88, k.g), toSun = Coast(At(i.w + l * 0.12)), edge = clamp((D - toSun) * 1.6, -1.0, 1.0) * (1.0 - smoothstep(0.25, 0.9, abs(D)));
				float foam = smoothstep(-0.5, -0.1, D) * (1.0 - land) * (0.55 + 0.45 * sin(D * 26.0 - _HsClock * 1.6)), shelf = 1.0 - smoothstep(0.08, 0.62, k.a); shelf = max(shelf, smoothstep(-1.3, 0.0, D) * 0.85);
				float3 sea = lerp(lerp(float3(0.05, 0.40, 0.72), float3(0.03, 0.30, 0.62), smoothstep(0.6, 0.95, k.a)), float3(0.27, 0.74, 0.85), shelf) + foam * 0.22, earth = lerp(float3(0.96, 0.88, 0.66), k.rgb, max(smoothstep(0.02, 0.3, D), ice)), c = lerp(sea, earth, land); c *= 1.0 + edge * lerp(edge < 0.0 ? 0.22 : 0.0, 0.24, land);
				float relief = clamp((dot(n, l) - l.y) * 1.25, -0.38, 0.32) * land; float3 shade = c * (1.0 + relief) * float3(1.05, 1.02, 0.97);
				float2 q = i.w.xz; float2 wave = float2(sin(q.x * 3.1 + q.y * 1.7 + _HsClock * 0.9) + sin(q.x * 7.3 - q.y * 5.1 - _HsClock * 1.4), sin(q.y * 3.7 - q.x * 1.3 + _HsClock * 1.1) + sin(q.y * 8.1 + q.x * 4.7 + _HsClock * 1.2)) * 0.022;
				float spec = pow(saturate(dot(normalize(float3(wave.x, 1.0, wave.y)), normalize(l + e))), 60.0) * (1.0 - land); return float4(shade + spec * 0.16, 1.0);
			}
			//>
			ENDCG
		}
	}
}
