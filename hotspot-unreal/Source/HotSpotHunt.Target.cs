using UnrealBuildTool;

public class HotSpotHuntTarget : TargetRules
{
	public HotSpotHuntTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Game;
		DefaultBuildSettings = BuildSettingsVersion.Latest;
		IncludeOrderVersion = EngineIncludeOrderVersion.Latest;
		ExtraModuleNames.Add("HotSpotHunt");
	}
}
