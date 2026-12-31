#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/PlayerController.h"
#include "HotSpotGame.generated.h"

class ATripDirector;
class SWidget;

/** Touch, mouse and keys for the cards. The screen gets every touch first. */
UCLASS()
class AHotSpotController : public APlayerController
{
	GENERATED_BODY()
public:
	AHotSpotController(); virtual void SetupInputComponent() override; void Use(ATripDirector* D) { Director = D; }
private:
	UPROPERTY() TObjectPtr<ATripDirector> Director; void Down(ETouchIndex::Type Finger, FVector At); void Drag(ETouchIndex::Type Finger, FVector At); void Up(ETouchIndex::Type Finger, FVector At); void Before(); void After(); void Enter(); bool Ready() const;
};

/** Builds everything in code: light, sky, globe, travelers and screen. No map has to be made by hand. */
UCLASS()
class AHotSpotGameMode : public AGameModeBase
{
	GENERATED_BODY()
public:
	AHotSpotGameMode(); virtual void StartPlay() override; virtual void EndPlay(const EEndPlayReason::Type Reason) override;
private:
	UPROPERTY() TObjectPtr<ATripDirector> Director; TSharedPtr<SWidget> Screen;
};
