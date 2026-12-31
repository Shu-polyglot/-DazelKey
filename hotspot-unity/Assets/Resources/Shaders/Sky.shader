// Behind everything: a poster sky that always has its bright part at the bottom of the picture
Shader "HotSpot/Sky"
{
	Properties { _Top ("Top", Color) = (0.16,0.55,0.86,1) _Low ("Low", Color) = (0.78,0.93,0.98,1) }
	SubShader
	{
		Tags { "Queue" = "Background" "RenderType" = "Background" "PreviewType" = "Skybox" }
		Pass
		{
			ZWrite Off Cull Off
			CGPROGRAM
			#pragma vertex vert
			#pragma fragment frag
			#include "UnityCG.cginc"
			fixed4 _Top, _Low; struct v2f { float4 pos : SV_POSITION; float4 at : TEXCOORD0; };
			v2f vert (float4 vertex : POSITION) { v2f o; o.pos = UnityObjectToClipPos(vertex); o.at = ComputeScreenPos(o.pos); return o; }
			fixed4 frag (v2f i) : SV_Target { return lerp(_Low, _Top, smoothstep(0.1, 1, i.at.y / i.at.w)); }
			ENDCG
		}
	}
}
