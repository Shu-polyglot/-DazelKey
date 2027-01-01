#if UNITY_WEBGL && !UNITY_EDITOR
using System.Runtime.InteropServices;
#endif
using UnityEngine;

namespace HotSpot.Game
{
/** The few things only the web page knows, see Plugins/WebGL/Trip.jslib */
public static class Web
{
#if UNITY_WEBGL && !UNITY_EDITOR
	[DllImport("__Internal")] static extern int HsCalm(); [DllImport("__Internal")] static extern void HsSharp(float dots); [DllImport("__Internal")] static extern void HsReady(); [DllImport("__Internal")] static extern void HsPlace(int inside);
	public static bool Calm() => HsCalm() == 1; /** dots per CSS pixel */ public static void Sharp(float d) => HsSharp(d); public static void Ready() => HsReady(); /** shows the way back while one is in a place */ public static void Place(bool inside) => HsPlace(inside ? 1 : 0);
#else
	public static bool Calm() => false; public static void Sharp(float d) { } public static void Ready() { } public static bool Inside; public static void Place(bool inside) => Inside = inside;
#endif
}
}
