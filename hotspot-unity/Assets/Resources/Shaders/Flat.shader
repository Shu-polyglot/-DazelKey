// Soft shadows (alpha in the corners) and the colored curtain behind the pages
Shader "HotSpot/Flat"
{
	Properties { _Color ("Color", Color) = (0,0,0,1) }
	SubShader
	{
		Tags { "RenderType" = "Transparent" "Queue" = "Transparent" "IgnoreProjector" = "True" }
		Pass
		{
			Blend SrcAlpha OneMinusSrcAlpha ZWrite Off Cull Off
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			fixed4 _Color; struct appdata { float4 vertex : POSITION; fixed4 color : COLOR; }; struct v2f { float4 pos : SV_POSITION; fixed4 col : COLOR; };
			v2f vert (appdata v) { v2f o; o.pos = UnityObjectToClipPos(v.vertex); o.col = v.color * _Color; return o; }
			fixed4 frag (v2f i) : SV_Target { return i.col; }
			ENDCG
		}
	}
}
