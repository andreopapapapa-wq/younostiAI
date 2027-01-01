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
    Sun->SetIntensity(3.2f);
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
    for(FVector Position : {FVector(870,-11000,275),FVector(2880,-11100,335),
                             FVector(1200,33200,310),FVector(1510,33930,310)}){
        auto* Lamp=Place<UPointLightComponent>(World,Position);
        Lamp->SetLightColor(FLinearColor(1.f,.51f,.21f));
        Lamp->SetIntensity(1900);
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
    UProceduralMeshComponent* Mesh=nullptr;
    int32 Cell=MIN_int32;
    const bool Ok=StreetData::Read(Bytes.GetData(),Bytes.Num(),[&](StreetData::Group G,const uint8* Data){
        if(Cell!=G.cell){
            Cell=G.cell;
            Mesh=Place<UProceduralMeshComponent>(World,FVector(0,4000.*Cell,0));
            Mesh->bUseComplexAsSimpleCollision=true;
            Mesh->SetCollisionProfileName(TEXT("BlockAll"));
            Mesh->RegisterComponent();
        }
        const int32 M=G.material;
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
            const FVector Normal=(B^A).GetSafeNormal();
            const FVector2D U=UV[J+1]-UV[J],V=UV[J+2]-UV[J];
            const double Det=U.X*V.Y-U.Y*V.X;
            const FVector Tangent=FMath::Abs(Det)>1.e-12 ? ((A*V.Y-B*U.Y)/Det).GetSafeNormal() : A.GetSafeNormal();
            for(int32 K=0;K<3;++K){
                N.Add(Normal); T.Emplace(Tangent,Det>0);
            }
        }
        const int32 Id=Mesh->GetNumSections();
        const bool Solid=M!=6 && M!=19 && M!=21 && M!=22;
        Mesh->CreateMeshSection(Id,P,I,N,UV,Colors,T,Solid);
        Mesh->SetMaterial(Id,Mats[M]);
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
    auto* Eye=CreateDefaultSubobject<UCameraComponent>(TEXT("Eye"));
    Eye->SetupAttachment(GetCapsuleComponent());
    Eye->SetRelativeLocation(FVector(0,0,81));
    Eye->FieldOfView=86;
    Eye->bUsePawnControlRotation=true;
    GetCharacterMovement()->MaxWalkSpeed=185;
    GetCharacterMovement()->MaxStepHeight=32;
}
void AYunostiWalker::Forward(float V){AddMovementInput(GetActorForwardVector(),V);}
void AYunostiWalker::Right(float V){AddMovementInput(GetActorRightVector(),V);}
void AYunostiWalker::Turn(float V){AddControllerYawInput(V);}
void AYunostiWalker::Look(float V){AddControllerPitchInput(V);}
void AYunostiWalker::YawRate(float V){Turn(55*V*GetWorld()->GetDeltaSeconds());}
void AYunostiWalker::PitchRate(float V){Look(45*V*GetWorld()->GetDeltaSeconds());}
void AYunostiWalker::Sprint(){GetCharacterMovement()->MaxWalkSpeed=450;}
void AYunostiWalker::Walk(){GetCharacterMovement()->MaxWalkSpeed=185;}
void AYunostiWalker::Visit(double X,double Y,double Yaw,double Pitch)
{
    if(TeleportTo(FVector(X,Y,155),FRotator(0,Yaw,0))){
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
    Input->BindKey(EKeys::P,IE_Pressed,this,&AYunostiWalker::Split);
}
