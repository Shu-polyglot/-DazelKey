using System.IO;
using UnrealBuildTool;

public class HotSpotHunt : ModuleRules
{
	public HotSpotHunt(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		// Core/ is plain C++ with its own small file-local helpers, so the files are not merged
		bUseUnity = false;
		PrivateIncludePaths.Add(Path.Combine(ModuleDirectory, "Core"));
		PrivateIncludePaths.Add(Path.Combine(ModuleDirectory, "Game"));
		PublicDependencyModuleNames.AddRange(new string[] { "Core", "CoreUObject", "Engine", "InputCore", "Slate", "SlateCore", "ProceduralMeshComponent" });
	}
}
