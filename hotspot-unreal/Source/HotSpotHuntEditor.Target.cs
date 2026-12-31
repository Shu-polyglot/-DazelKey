using UnrealBuildTool;

public class HotSpotHuntEditorTarget : TargetRules
{
	public HotSpotHuntEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("HotSpotHunt");
	}
}
