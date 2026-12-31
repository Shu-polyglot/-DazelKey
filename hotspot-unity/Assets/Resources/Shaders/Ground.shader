// The globe. The alpha of each corner says how much land there is; beach, foam and depth of the water follow from it, so the coast is sharp at any distance.
Shader "HotSpot/Ground"
{
		SubShader
	{
		Tags { "RenderType" = "Opaque" "Queue" = "Geometry" }
		Pass
		{
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			float4 _HsSun; float _HsClock;
			struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; fixed4 color : COLOR; };
			struct v2f { float4 pos : SV_POSITION; fixed4 col : COLOR; float3 n : TEXCOORD0; float3 w : TEXCOORD1; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.col = v.color; o.n = UnityObjectToWorldNormal(v.normal); o.w = mul(unity_ObjectToWorld, v.vertex).xyz; return o; }
			fixed4 frag (v2f i) : SV_Target
			{
				float3 n = normalize(i.n), e = normalize(_WorldSpaceCameraPos - i.w), l = _HsSun.xyz; float d = dot(n, l), lit = smoothstep(-0.25, 0.55, d);
				float L = i.col.a, land = smoothstep(0.48, 0.53, L), foam = smoothstep(0.36, 0.44, L) * (1 - land) * (0.6 + 0.4 * sin(L * 60 - _HsClock * 1.6));
				float3 sea = lerp(float3(0.06, 0.49, 0.78), float3(0.42, 0.85, 0.89), saturate(L * 2.1)) + foam * 0.3, earth = lerp(float3(0.97, 0.88, 0.64), i.col.rgb, smoothstep(0.62, 0.8, L)), c = lerp(sea, earth, land), shade = c * lerp(float3(0.56, 0.63, 0.80), float3(1.08, 1.04, 0.97), lit); float rim = pow(1 - saturate(dot(n, e)), 3);
				float wave = 1 + 0.22 * (sin(dot(i.w, float3(6.1, 2.3, 8.7)) + _HsClock * 1.3) + sin(dot(i.w, float3(-9.2, 5.4, 3.1)) - _HsClock)), gloss = lerp(0.75, 0.05, land); float spec = pow(saturate(dot(n, normalize(l + e))), lerp(12, 90, gloss)) * gloss * wave;
				return fixed4(shade + rim * float3(0.20, 0.27, 0.32) * (0.4 + 0.6 * lit) + spec * 0.55, 1);
			}
			ENDCG
		}
	}
}
