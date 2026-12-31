// A photograph on thick coated paper: a band of light runs over it when the card tilts
Shader "HotSpot/Photo"
{
	Properties { _MainTex ("Photo", 2D) = "white" {} _Color ("Tint", Color) = (1,1,1,1) _Ready ("Photo is there", Float) = 0 }
	SubShader
	{
		Tags { "RenderType" = "Opaque" "Queue" = "Geometry" }
		Pass
		{
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			sampler2D _MainTex; fixed4 _Color; float _Ready;
			struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; float2 uv : TEXCOORD0; };
			struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float3 n : TEXCOORD1; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.uv; o.n = UnityObjectToWorldNormal(v.normal); return o; }
			fixed4 frag (v2f i) : SV_Target
			{
				float3 n = normalize(i.n), blank = lerp(float3(0.10, 0.45, 0.62), float3(0.36, 0.76, 0.84), i.uv.y), c = lerp(blank, tex2D(_MainTex, i.uv).rgb, _Ready) * _Color.rgb;
				float light = 0.86 + 0.2 * saturate(dot(n, float3(-0.35, 0.5, -0.79))), at = i.uv.x + i.uv.y * 0.55 - 0.75 + n.x * 2.4 + n.y * 1.6, sheen = exp(-at * at * 26) * 0.2; c *= lerp(0.72, 1, smoothstep(0, 0.42, i.uv.y));
				return fixed4(c * light + sheen, 1);
			}
			ENDCG
		}
	}
}
