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
	[DllImport("__Internal")] static extern int HsCalm(); [DllImport("__Internal")] static extern void HsSharp(float dots); [DllImport("__Internal")] static extern void HsReady();
	public static bool Calm() => HsCalm() == 1; /** dots per CSS pixel */ public static void Sharp(float d) => HsSharp(d); public static void Ready() => HsReady();
#else
	public static bool Calm() => false; public static void Sharp(float d) { } public static void Ready() { }
#endif
}
}
