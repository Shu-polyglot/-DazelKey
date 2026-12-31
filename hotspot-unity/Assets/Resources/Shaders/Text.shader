// Letters that lie on a card and tilt with it
Shader "HotSpot/Text"
{
	Properties { _MainTex ("Font", 2D) = "white" {} _Color ("Tint", Color) = (1,1,1,1) }
	SubShader
	{
		Tags { "RenderType" = "Transparent" "Queue" = "Transparent+10" "IgnoreProjector" = "True" }
		Pass
		{
			Blend SrcAlpha OneMinusSrcAlpha ZWrite Off Cull Back
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			sampler2D _MainTex; fixed4 _Color; struct appdata { float4 vertex : POSITION; fixed4 color : COLOR; float2 uv : TEXCOORD0; }; struct v2f { float4 pos : SV_POSITION; fixed4 col : COLOR; float2 uv : TEXCOORD0; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.col = v.color * _Color; o.uv = v.uv; return o; }
			fixed4 frag (v2f i) : SV_Target { return fixed4(i.col.rgb, i.col.a * tex2D(_MainTex, i.uv).a); }
			ENDCG
		}
	}
}
