// Everything solid: painted corners, one soft sun, a cool shadow side, a rim of sky and a gloss that comes from the alpha of the paint. No lights, no variants: small and quick on a phone.
Shader "HotSpot/Toy"
{
	Properties { _Color ("Tint", Color) = (1,1,1,1) _Glow ("Glow", Color) = (0,0,0,0) _Near ("Sun of the cards", Float) = 0 }
	SubShader
	{
		Tags { "RenderType" = "Opaque" "Queue" = "Geometry" }
		Pass
		{
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			fixed4 _Color, _Glow; float _Near; float4 _HsSun; float _HsClock;
			struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; fixed4 color : COLOR; };
			struct v2f { float4 pos : SV_POSITION; fixed4 col : COLOR; float3 n : TEXCOORD0; float3 w : TEXCOORD1; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.col = v.color; o.n = UnityObjectToWorldNormal(v.normal); o.w = mul(unity_ObjectToWorld, v.vertex).xyz; return o; }
			fixed4 frag (v2f i) : SV_Target
			{
				float3 n = normalize(i.n), e = normalize(_WorldSpaceCameraPos - i.w), l = normalize(lerp(_HsSun.xyz, float3(-0.45, 0.65, -0.62), _Near)); float d = dot(n, l), lit = smoothstep(-0.25, 0.55, d);
				float3 c = i.col.rgb * _Color.rgb, shade = c * lerp(float3(0.56, 0.63, 0.80), float3(1.08, 1.04, 0.97), lit); float rim = pow(1 - saturate(dot(n, e)), 3);
				float wave = 1 + 0.22 * (sin(dot(i.w, float3(6.1, 2.3, 8.7)) + _HsClock * 1.3) + sin(dot(i.w, float3(-9.2, 5.4, 3.1)) - _HsClock)), gloss = i.col.a; float spec = pow(saturate(dot(n, normalize(l + e))), lerp(12, 90, gloss)) * gloss * wave;
				return fixed4(shade + rim * float3(0.20, 0.27, 0.32) * (0.4 + 0.6 * lit) + spec * 0.55 + _Glow.rgb, 1);
			}
			ENDCG
		}
	}
}
