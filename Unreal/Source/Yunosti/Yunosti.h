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
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
private:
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
