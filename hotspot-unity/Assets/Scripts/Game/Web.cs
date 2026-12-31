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
	[DllImport("__Internal")] static extern int HsCalm(); [DllImport("__Internal")] static extern int HsJapanese(); [DllImport("__Internal")] static extern void HsSay(string text); [DllImport("__Internal")] static extern void HsSharp(float dots); [DllImport("__Internal")] static extern string HsAsk(string text, string now); [DllImport("__Internal")] static extern void HsReady();
	public static bool Calm() => HsCalm() == 1; public static bool Japanese() => HsJapanese() == 1; /** for screen readers */ public static void Say(string t) => HsSay(t); /** dots per CSS pixel */ public static void Sharp(float d) => HsSharp(d); public static string Ask(string text, string now) => HsAsk(text, now); public static void Ready() => HsReady();
#else
	public static bool Calm() => false; public static bool Japanese() => Application.systemLanguage == SystemLanguage.Japanese; public static void Say(string t) { } public static void Sharp(float d) { } public static string Ask(string text, string now) => now; public static void Ready() { }
#endif
}
}
