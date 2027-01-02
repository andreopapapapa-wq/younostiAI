using UnrealBuildTool;
public class YunostiEditorTarget : TargetRules
{
    public YunostiEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_6;
        ExtraModuleNames.Add("Yunosti");
        if (Target.Platform == UnrealTargetPlatform.Win64)
        {
            PostBuildSteps.Add(@"call ""$(ProjectDir)\GenerateMaterials.cmd"" ""$(EngineDir)""");
        }
    }
}
