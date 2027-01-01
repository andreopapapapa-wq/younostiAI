#include "Yunosti.h"
#include "StreetData.h"
#include "ProceduralMeshComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/CapsuleComponent.h"
#include "Components/InputComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/PointLightComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Engine/World.h"
#include "GameFramework/PlayerStart.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/FileHelper.h"
#include "Materials/MaterialInterface.h"
#include "Modules/ModuleManager.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Yunosti, "Yunosti");

namespace {
template<class T>
T* Place(UWorld* World,FVector Location=FVector::ZeroVector,FRotator Rotation=FRotator::ZeroRotator)
{
    AActor* Owner=World->SpawnActor<AActor>();
    T* Object=NewObject<T>(Owner);
    Owner->SetRootComponent(Object);
    Owner->AddInstanceComponent(Object);
    Object->SetMobility(EComponentMobility::Movable);
    Object->SetWorldLocationAndRotation(Location,Rotation);
    return Object;
}

void WinterLight(UWorld* World)
{
    Place<USkyAtmosphereComponent>(World)->RegisterComponent();
    auto* Sun=Place<UDirectionalLightComponent>(World,FVector::ZeroVector,FRotator(-7,134,0));
    Sun->SetIntensity(2.55f);
    Sun->SetLightColor(FLinearColor(.57f,.69f,1.f));
    Sun->SetAtmosphereSunLight(true);
    Sun->SetDynamicShadowDistanceMovableLight(16000);
    Sun->RegisterComponent();
    auto* Sky=Place<USkyLightComponent>(World);
    Sky->SetIntensity(1.1f);
    Sky->RegisterComponent();
    Sky->RecaptureSky();
    auto* Fog=Place<UExponentialHeightFogComponent>(World);
    Fog->SetFogDensity(.026f);
    Fog->SetFogHeightFalloff(.18f);
    Fog->SetFogInscatteringColor(FLinearColor(.21f,.31f,.49f));
    Fog->RegisterComponent();
    for(FVector Position : {FVector(761,-10944,243),FVector(2880,-11100,335),
                             FVector(1200,33200,310),FVector(1510,33930,310)}){
        auto* Lamp=Place<UPointLightComponent>(World,Position);
        Lamp->SetLightColor(FLinearColor(1.f,.51f,.21f));
        Lamp->SetIntensity(Position.X<800 ? 780.f : 1900.f);
        Lamp->SetAttenuationRadius(790);
        Lamp->SetCastShadows(false);
        Lamp->RegisterComponent();
    }
}

void BuildStreet(UWorld* World)
{
    TArray<uint8> Bytes;
    if(!FFileHelper::LoadFileToArray(Bytes,*(FPaths::ProjectContentDir()/TEXT("Street/Yunosti.bin"))))
        UE_LOG(LogTemp,Fatal,TEXT("Street data missing"));
    TMap<int32,UMaterialInterface*> Mats;
    const bool Ok=StreetData::Read(Bytes.GetData(),Bytes.Num(),[&](StreetData::Group G,const uint8* Data){
        // A single section per component avoids cooking the same road mesh
        // again every time another material is added to a block.
        const int32 Cell=G.cell;
        const int32 M=G.material;
        const bool Glass=M==10 || M==28;
        const bool Solid=M!=6 && M!=19 && M!=21 && M!=22;
        auto* Mesh=Place<UProceduralMeshComponent>(World,FVector(0,4000.*Cell,0));
        Mesh->bUseComplexAsSimpleCollision=true;
        if(Solid)Mesh->SetCollisionProfileName(TEXT("BlockAll"));
        else Mesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        if(M==19 || M==21 || M==22 || M==1)Mesh->SetCastShadow(false);
        if(M==1 || M==17)Mesh->SetCullDistance(14000);
        else if(M!=21 && M!=22 && M!=23 && M!=26 && M!=0)Mesh->SetCullDistance(28500);
        if(!Mats.Contains(M)){
            const FString Path=FString::Printf(TEXT("/Game/Generated/M%d.M%d"),M,M);
            Mats.Add(M,LoadObject<UMaterialInterface>(nullptr,*Path));
            if(!Mats[M]) UE_LOG(LogTemp,Error,TEXT("Missing material %s. Run Build.cmd"),*Path);
        }
        TArray<FVector> P,N;
        TArray<FVector2D> UV;
        TArray<FColor> Colors;
        TArray<FProcMeshTangent> T;
        TArray<int32> I;
        P.Reserve(G.count); N.Reserve(G.count); UV.Reserve(G.count);
        Colors.Reserve(G.count); I.Reserve(G.count); T.Reserve(G.count);
        bool Tiny=(M==4 || M==17);
        for(uint32 J=0;J<G.count;J+=3){
            for(uint32 K=J;K<J+3;++K){
                StreetData::Vertex V;
                FMemory::Memcpy(&V,Data+K*sizeof(V),sizeof(V));
                P.Emplace(.1*V.x,.1*V.y-4000.*Cell,.1*V.z);
                UV.Emplace(V.u,V.v);
                Colors.Emplace(V.r,V.g,V.b,255);
                I.Add(K);
            }
            const FVector A=P[J+1]-P[J],B=P[J+2]-P[J];
            if(Tiny && FMath::Max3(A.GetAbsMax(),B.GetAbsMax(),(A-B).GetAbsMax())>=29.) Tiny=false;
            const FVector Normal=(B^A).GetSafeNormal();
            const FVector2D U=UV[J+1]-UV[J],V=UV[J+2]-UV[J];
            const double Det=U.X*V.Y-U.Y*V.X;
            const FVector Tangent=FMath::Abs(Det)>1.e-12 ? ((A*V.Y-B*U.Y)/Det).GetSafeNormal() : A.GetSafeNormal();
            for(int32 K=0;K<3;++K){
                N.Add(Normal); T.Emplace(Tangent,Det>0);
            }
        }
        if(Tiny){Mesh->SetCullDistance(7700.f); Mesh->SetCastShadow(false);}
        Mesh->CreateMeshSection(0,P,I,N,UV,Colors,T,Solid);
        Mesh->SetMaterial(0,Mats[M]);
        if(Glass)Mesh->ComponentTags.Add(TEXT("Pane"));
        Mesh->RegisterComponent();
    });
    if(!Ok) UE_LOG(LogTemp,Fatal,TEXT("Invalid Yunosti.bin"));
}
}

AYunostiGameMode::AYunostiGameMode(){DefaultPawnClass=AYunostiWalker::StaticClass();}
void AYunostiGameMode::InitGame(const FString& Map,const FString& Options,FString& Error)
{
    Super::InitGame(Map,Options,Error);
    UWorld* World=GetWorld();
    BuildStreet(World);
    WinterLight(World);
    World->SpawnActor<APlayerStart>(FVector(-330,-11000,150),FRotator::ZeroRotator);
    World->SpawnActor<APlayerStart>(FVector(-330,-10870,150),FRotator::ZeroRotator);
}
AYunostiWalker::AYunostiWalker()
{
    GetCapsuleComponent()->InitCapsuleSize(32,88);
    PrimaryActorTick.bCanEverTick=true;
    Effects=CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Tool"));
    Marks=CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Drawing"));
    for(auto* Component : {Effects.Get(),Marks.Get()}){
        Component->SetupAttachment(GetCapsuleComponent());
        Component->SetAbsolute(true,true,true);
        Component->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Component->SetCastShadow(false);
    }
    Eye=CreateDefaultSubobject<UCameraComponent>(TEXT("Eye"));
    Eye->SetupAttachment(GetCapsuleComponent());
    Eye->SetRelativeLocation(FVector(0,0,81));
    Eye->FieldOfView=88;
    auto& Look=Eye->PostProcessSettings;
    Look.bOverride_BloomThreshold=true;
    Look.BloomThreshold=1.15f;
    Look.bOverride_BloomIntensity=true;
    Look.BloomIntensity=.42f;
    Look.bOverride_VignetteIntensity=true;
    Look.VignetteIntensity=.24f;
    Look.bOverride_AmbientOcclusionRadius=true;
    Look.AmbientOcclusionRadius=58.f;
    Look.bOverride_AmbientOcclusionIntensity=true;
    Look.AmbientOcclusionIntensity=.78f;
    GetCharacterMovement()->MaxAcceleration=1050;
    GetCharacterMovement()->BrakingDecelerationWalking=1500;
    Eye->bUsePawnControlRotation=true;
    GetCharacterMovement()->MaxWalkSpeed=185;
    GetCharacterMovement()->MaxStepHeight=32;
}
void AYunostiWalker::Forward(float V){AddMovementInput(GetActorForwardVector(),V);}
void AYunostiWalker::Right(float V){AddMovementInput(GetActorRightVector(),V);}
void AYunostiWalker::Turn(float V){if(FMath::Abs(V)<100) AddControllerYawInput(V*Sensitivity);}
void AYunostiWalker::Look(float V){if(FMath::Abs(V)<100) AddControllerPitchInput(V*Sensitivity);}
void AYunostiWalker::YawRate(float V){Turn(55*V*GetWorld()->GetDeltaSeconds());}
void AYunostiWalker::PitchRate(float V){Look(45*V*GetWorld()->GetDeltaSeconds());}
void AYunostiWalker::Sprint(){GetCharacterMovement()->MaxWalkSpeed=450;}
void AYunostiWalker::Walk(){GetCharacterMovement()->MaxWalkSpeed=185;}
void AYunostiWalker::Visit(double X,double Y,double Yaw,double Pitch)
{
    if(TeleportTo(FVector(X,Y,155),FRotator(0,Yaw,0))){
        EyeReady=false;
        GetCharacterMovement()->StopMovementImmediately();
        GetController()->SetControlRotation(FRotator(Pitch,Yaw,0));
    }
}
void AYunostiWalker::Home(){Visit(-330,-11000,0);}
void AYunostiWalker::Garage(){Visit(2636,-11617,57);}
void AYunostiWalker::StopView(){Visit(921,32933,81);}
void AYunostiWalker::Tower(){Visit(112,31180,91,25);}
void AYunostiWalker::Split()
{
    if(auto* Other=UGameplayStatics::GetPlayerController(this,1)) UGameplayStatics::RemovePlayer(Other,true);
    else UGameplayStatics::CreatePlayer(this,1,true);
}
void AYunostiWalker::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    Input->BindAxis("Forward",this,&AYunostiWalker::Forward);
    Input->BindAxis("Right",this,&AYunostiWalker::Right);
    Input->BindAxis("Turn",this,&AYunostiWalker::Turn);
    Input->BindAxis("Look",this,&AYunostiWalker::Look);
    Input->BindAxis("YawRate",this,&AYunostiWalker::YawRate);
    Input->BindAxis("PitchRate",this,&AYunostiWalker::PitchRate);
    Input->BindKey(EKeys::LeftShift,IE_Pressed,this,&AYunostiWalker::Sprint);
    Input->BindKey(EKeys::LeftShift,IE_Released,this,&AYunostiWalker::Walk);
    Input->BindKey(EKeys::SpaceBar,IE_Pressed,this,&AYunostiWalker::Jump);
    Input->BindKey(EKeys::One,IE_Pressed,this,&AYunostiWalker::Home);
    Input->BindKey(EKeys::Two,IE_Pressed,this,&AYunostiWalker::Garage);
    Input->BindKey(EKeys::Three,IE_Pressed,this,&AYunostiWalker::StopView);
    Input->BindKey(EKeys::Four,IE_Pressed,this,&AYunostiWalker::Tower);
    Input->BindKey(EKeys::LeftMouseButton,IE_Pressed,this,&AYunostiWalker::Use);
    Input->BindKey(EKeys::LeftMouseButton,IE_Released,this,&AYunostiWalker::Release);
    Input->BindKey(EKeys::M,IE_Pressed,this,&AYunostiWalker::ChangeTool);
    Input->BindKey(EKeys::U,IE_Pressed,this,&AYunostiWalker::StartFlow);
    Input->BindKey(EKeys::U,IE_Released,this,&AYunostiWalker::StopFlow);
    Input->BindKey(EKeys::LeftBracket,IE_Pressed,this,&AYunostiWalker::Slower);
    Input->BindKey(EKeys::RightBracket,IE_Pressed,this,&AYunostiWalker::Faster);
    Input->BindKey(EKeys::Gamepad_RightTrigger,IE_Pressed,this,&AYunostiWalker::Use);
    Input->BindKey(EKeys::Gamepad_RightTrigger,IE_Released,this,&AYunostiWalker::Release);
    Input->BindKey(EKeys::P,IE_Pressed,this,&AYunostiWalker::Split);
}

namespace {
void Shatter(const FHitResult& Hit)
{
    auto* Mesh=Cast<UProceduralMeshComponent>(Hit.GetComponent());
    if(!Mesh || !Mesh->ComponentHasTag(TEXT("Pane")) || Hit.FaceIndex<0) return;
    auto* Section=Mesh->GetProcMeshSection(0);
    const int32 Base=(Hit.FaceIndex/2)*6;
    if(!Section || !Section->ProcIndexBuffer.IsValidIndex(Base+5)) return;
    FProcMeshSection Cut=*Section;
    Cut.ProcIndexBuffer.RemoveAt(Base,6);
    Mesh->SetProcMeshSection(0,Cut);
}

struct FToolGeometry
{
    TArray<FVector> P,N;
    TArray<int32> I;
    TArray<FColor> C;
    void Triangle(FVector A,FVector B,FVector D,FColor Color){
        const FVector Normal=((D-A)^(B-A)).GetSafeNormal();
        for(const auto& Point:{A,B,D}){
            I.Add(P.Num()); P.Add(Point); N.Add(Normal); C.Add(Color);
        }
    }
    void Draw(UProceduralMeshComponent* Target,int32 Section){
        if(!P.Num()){Target->ClearMeshSection(Section);return;}
        Target->CreateMeshSection(Section,P,I,N,TArray<FVector2D>(),C,TArray<FProcMeshTangent>(),false);
        if(!Target->GetMaterial(Section))
            Target->SetMaterial(Section,LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M4.M4")));
    }
};
}

void AYunostiWalker::Slower(){Sensitivity=FMath::Max(.3f,Sensitivity-.1f);}
void AYunostiWalker::Faster(){Sensitivity=FMath::Min(2.f,Sensitivity+.1f);}
void AYunostiWalker::ChangeTool(){Marker=!Marker;Drawing=false;}
void AYunostiWalker::StartFlow(){Flowing=true;}
void AYunostiWalker::StopFlow(){Flowing=false;}
void AYunostiWalker::Release(){Drawing=false;}
void AYunostiWalker::Use()
{
    if(Marker){Drawing=true;return;}
    if(Flying)return;
    const auto Direction=Eye->GetForwardVector();
    StonePosition=Eye->GetComponentLocation()+Direction*24;
    VelocityStone=Direction*2100+FVector(0,0,120);
    Flying=true;
    FlightTime=0;
}

void AYunostiWalker::Tick(float Dt)
{
    Super::Tick(Dt);
    const double Goal=GetActorLocation().Z+81;
    if(!EyeReady || !GetCharacterMovement()->IsMovingOnGround() || FMath::Abs(Goal-EyeZ)>40)
        EyeZ=Goal;
    else EyeZ+=(Goal-EyeZ)*(1.-FMath::Exp(-14.*Dt));
    EyeReady=true;
    Eye->SetRelativeLocation(FVector(0,0,EyeZ-GetActorLocation().Z));
    if(!Flying && !Drawing && !Flowing){
        if(Effects->GetNumSections()) Effects->ClearAllMeshSections();
        return;
    }
    FCollisionQueryParams Params(SCENE_QUERY_STAT(YunostiTools),true,this);
    Params.bReturnFaceIndex=true;
    FToolGeometry Visual;
    const FVector Origin=Eye->GetComponentLocation(),Forward=Eye->GetForwardVector();
    const FVector Side=Eye->GetRightVector();
    FHitResult Hit;
    if(Flying){
        const FVector Next=StonePosition+VelocityStone*Dt-FVector(0,0,490.*Dt*Dt);
        VelocityStone.Z-=980.*Dt;
        FlightTime+=Dt;
        if(GetWorld()->LineTraceSingleByChannel(Hit,StonePosition,Next,ECC_Visibility,Params)){
            Shatter(Hit); Flying=false;
        }else if(FlightTime>3) Flying=false;
        else{
            StonePosition=Next;
            const FVector Corners[]={FVector(3,0,0),FVector(0,2.4,0),FVector(-3,0,0),FVector(0,-2.4,0)};
            for(int32 J=0;J<4;++J)for(int32 S:{1,-1})
                Visual.Triangle(Next+Corners[J],Next+Corners[(J+1)%4],Next+FVector(0,0,2*S),FColor(83,68,57));
        }
    }
    if(Flowing || Drawing){
        FVector A=Flowing?GetActorLocation()+GetActorForwardVector()*21:Origin;
        const FVector Start=A;
        const FVector Speed=Forward*435+FVector(0,0,93);
        const FColor Ink=Flowing?FColor(245,174,11):FColor(12,6,9);
        for(int32 J=1;J<=(Flowing?22:1);++J){
            const double T=J*.04;
            FVector B=Flowing?Start+Speed*T-FVector(0,0,490*T*T):Origin+Forward*205;
            const bool Contact=GetWorld()->LineTraceSingleByChannel(Hit,A,B,ECC_Visibility,Params);
            if(Contact) B=Hit.ImpactPoint;
            if(Flowing){
                Visual.Triangle(A-Side,A+Side,B+Side,Ink);
                Visual.Triangle(A-Side,B+Side,B-Side,Ink);
            }
            if(Contact){
                if(FVector::DistSquared(B,LastMark)>1.){
                    const FVector Center=B+Hit.ImpactNormal*.34;
                    FVector X,Y;
                    Hit.ImpactNormal.FindBestAxisVectors(X,Y);
                    FToolGeometry Spot;
                    auto Edge=[&](double Angle){
                        return Center+(X*FMath::Cos(Angle)+Y*FMath::Sin(Angle))*(Flowing?5.:2.);
                    };
                    for(int32 K=0;K<12;++K)
                        Spot.Triangle(Center,Edge((K+1)*UE_PI/6.),Edge(K*UE_PI/6.),Ink);
                    Spot.Draw(Marks.Get(),MarkIndex);
                    MarkIndex=(MarkIndex+1)%192;
                    LastMark=B;
                }
                break;
            }
            A=B;
        }
    }
    Visual.Draw(Effects.Get(),0);
}
