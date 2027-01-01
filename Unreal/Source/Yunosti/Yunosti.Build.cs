using UnrealBuildTool;
public class Yunosti : ModuleRules
{
    public Yunosti(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PublicDependencyModuleNames.AddRange(new[] { "Core","CoreUObject","Engine","InputCore","ProceduralMeshComponent" });
    }
}
