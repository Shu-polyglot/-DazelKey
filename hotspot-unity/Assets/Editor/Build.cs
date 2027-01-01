using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace HotSpot.EditorTools
{
/** Menu "Hot Spot Hunt > Build for the web", or from the command line: -executeMethod HotSpot.EditorTools.Build.Web */
public static class Build
{
	const string ScenePath = "Assets/Trip.unity", Out = "Build/web";
	/** All project settings live here, so they are the same on every machine */
	[MenuItem("Hot Spot Hunt/Apply settings")]
	public static void Settings()
	{
		PlayerSettings.companyName = "HOT SPOT HUNT"; PlayerSettings.productName = "HOT SPOT HUNT"; PlayerSettings.colorSpace = ColorSpace.Gamma; PlayerSettings.runInBackground = false; PlayerSettings.stripEngineCode = true; PlayerSettings.gcIncremental = true; PlayerSettings.SplashScreen.show = false;
		NamedBuildTarget web = NamedBuildTarget.WebGL; PlayerSettings.SetManagedStrippingLevel(web, ManagedStrippingLevel.High); PlayerSettings.SetIl2CppCodeGeneration(web, Il2CppCodeGeneration.OptimizeSize);
		PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.WebGL, false); PlayerSettings.SetGraphicsAPIs(BuildTarget.WebGL, new[] { UnityEngine.Rendering.GraphicsDeviceType.OpenGLES3 });
		PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Brotli; PlayerSettings.WebGL.decompressionFallback = false; PlayerSettings.WebGL.nameFilesAsHashes = true; PlayerSettings.WebGL.dataCaching = true; PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly; PlayerSettings.WebGL.template = "PROJECT:Trip"; PlayerSettings.WebGL.debugSymbolMode = WebGLDebugSymbolMode.Off;
		// Boot has to be in the scene: with an empty one, the engine code for scripts (MonoScript, class 115) can be stripped from the build
		var s = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single); new GameObject("Hot Spot Hunt").AddComponent<HotSpot.Game.Boot>(); EditorSceneManager.SaveScene(s, ScenePath); EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) }; 
		// there is no public call for "Active Input Handling": 0 = the classic Input class, which this game uses
		UnityEngine.Object[] all = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset"); if (all.Length > 0) { SerializedObject o = new SerializedObject(all[0]); SerializedProperty p = o.FindProperty("activeInputHandler"); if (p != null) { p.intValue = 0; o.ApplyModifiedPropertiesWithoutUndo(); } } AssetDatabase.SaveAssets();
	}
	[MenuItem("Hot Spot Hunt/Build for the web")]
	public static void Web()
	{
		Settings(); if (Directory.Exists(Out)) Directory.Delete(Out, true); BuildReport r = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { ScenePath }, locationPathName = Out, target = BuildTarget.WebGL, options = BuildOptions.None }); bool ok = r.summary.result == BuildResult.Succeeded;
		if (ok) { File.Copy("vercel.json", Out + "/vercel.json", true); long first = 0; foreach (string f in Directory.GetFiles(Out + "/Build")) { long n = new FileInfo(f).Length; first += n; Debug.Log("[size] " + Path.GetFileName(f) + " " + n); } Debug.Log("[size] first download " + first + " bytes (photos and sound come later)"); } if (Application.isBatchMode) EditorApplication.Exit(ok ? 0 : 1); else if (!ok) throw new Exception("The build failed, see the log above");
	}
}
}
