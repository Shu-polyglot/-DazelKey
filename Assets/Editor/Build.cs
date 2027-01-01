using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class Build
{
    const string Scene = "Assets/Empty.unity";
    const string Output = "Build/web";

    public static void Web()
    {
        PlayerSettings.productName = "New Project";
        PlayerSettings.SplashScreen.show = false;
        // An empty scene uses so little of the engine that stripping can remove classes the player still needs.
        PlayerSettings.stripEngineCode = false;
        PlayerSettings.WebGL.template = "PROJECT:Plain";
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Brotli;
        PlayerSettings.WebGL.nameFilesAsHashes = true;

        if (!File.Exists(Scene)) CreateScene();
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(Scene, true) };
        AssetDatabase.SaveAssets();

        if (Directory.Exists(Output)) Directory.Delete(Output, true);
        BuildReport report = BuildPipeline.BuildPlayer(new[] { Scene }, Output, BuildTarget.WebGL, BuildOptions.None);
        EditorApplication.Exit(report.summary.result == BuildResult.Succeeded ? 0 : 1);
    }

    static void CreateScene()
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var camera = new GameObject("Main Camera").AddComponent<Camera>();
        camera.tag = "MainCamera";
        camera.clearFlags = CameraClearFlags.SolidColor;
        camera.backgroundColor = new Color32(226, 232, 238, 255);
        EditorSceneManager.SaveScene(scene, Scene);
    }
}
