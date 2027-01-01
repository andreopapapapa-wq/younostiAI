#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "Yunosti.generated.h"

UCLASS()
class AYunostiGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AYunostiGameMode();
    virtual void InitGame(const FString& Map,const FString& Options,FString& Error) override;
};

UCLASS()
class AYunostiWalker : public ACharacter
{
    GENERATED_BODY()
public:
    AYunostiWalker();
    virtual void Tick(float DeltaSeconds) override;
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
private:
    UPROPERTY()
    TObjectPtr<class UCameraComponent> Eye;
    UPROPERTY()
    TObjectPtr<class UProceduralMeshComponent> Effects;
    UPROPERTY()
    TObjectPtr<class UProceduralMeshComponent> Marks;
    double EyeZ=0;
    bool EyeReady=false,Drawing=false,Flowing=false,Marker=false,Flying=false;
    float Sensitivity=1,FlightTime=0;
    int32 MarkIndex=0;
    FVector StonePosition=FVector::ZeroVector,VelocityStone=FVector::ZeroVector;
    FVector LastMark=FVector::ZeroVector;
    void Use();
    void Release();
    void ChangeTool();
    void StartFlow();
    void StopFlow();
    void Slower();
    void Faster();
    void Forward(float Value);
    void Right(float Value);
    void Turn(float Value);
    void Look(float Value);
    void YawRate(float Value);
    void PitchRate(float Value);
    void Sprint();
    void Walk();
    void Home();
    void Garage();
    void StopView();
    void Tower();
    void Split();
    void Visit(double X,double Y,double Yaw,double Pitch=0);
};
