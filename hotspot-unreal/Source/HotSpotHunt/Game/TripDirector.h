#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Play.h"
#include "Trip.h"
#include "TripDirector.generated.h"

class ACameraActor;
class ACardFan;
class AGlobe;
class ATraveler;

/** One full-screen page: closes over the world, says one thing, opens again */
struct FPage { FString Over, Title, Sub; TArray<FString> Lines, Photos; float Seconds = 3.f; bool bHold = false; FLinearColor Tone = FLinearColor(0.02f, 0.09f, 0.16f); };
struct FChoice { FString Text; TFunction<void()> Do; bool bMain = false; };
struct FSeat { FString Name; int32 Chara = 0; };
enum class EScene : uint8 { Title, Trip, Rule, Count, Mini, Results };

/** Replays what the rules report, asks people for their choice, and moves the camera. The only owner of the game. */
UCLASS()
class ATripDirector : public AActor
{
	GENERATED_BODY()
public:
	ATripDirector(); virtual void BeginPlay() override; virtual void Tick(float Delta) override;
	/* read by the screen */
	EScene Scene = EScene::Title; hsh::Trip Trip; struct FShown { int32 Coins = 0, Photos = 0; }; TArray<FShown> Shown; TArray<FChoice> Choices; FString Prompt, Big; FLinearColor BigColor = FLinearColor::White; float BigLeft = 0.f; int32 Left = 0;
	FPage Page; bool bPage = false; float PageTime = 0.f; float Cover() const; bool PageReady() const; void NextPage(); TUniquePtr<hsh::Play> Mini; int32 MiniId = -1, MiniSeat = -1; float CountLeft = 0.f; bool bFast = false;
	int32 People = 1, Cpus = 1; FSeat Seats[4]; void SetPeople(int32 N); void SetCpus(int32 N); void StartTrip(); bool CanResume() const; void Resume(); void ToTitle(); FString NameOf(int32 P) const; bool CpuTurn() const; void PlayMini(); void SkipMini(); int32 Active() const;
	UPROPERTY() TObjectPtr<ACardFan> Fan;
private:
	struct FBeat { float Seconds = 0.f; TFunction<void()> Begin; TFunction<bool()> Done; }; TArray<FBeat> Beats; bool bBeat = false; float BeatLeft = 0.f; TFunction<bool()> BeatDone; TArray<FString> Lines; int32 LineSeat = -1; std::vector<int> Scores; TArray<int32> Queue; int32 LastSteps = 1;
	UPROPERTY() TObjectPtr<AGlobe> Globe; UPROPERTY() TArray<TObjectPtr<ATraveler>> Figures; UPROPERTY() TObjectPtr<ACameraActor> Camera; FVector Look = FVector(1, 0, 0), LookAt = FVector(1, 0, 0); float Far = 2600.f, FarAt = 2600.f, Clock = 0.f;
	void Say(float Seconds, TFunction<void()> Begin, TFunction<bool()> Done = nullptr); void Show(FPage P, TFunction<void()> Covered = nullptr); void Run(const std::vector<hsh::Event>& Events); void One(const hsh::Event& E); void Flush(); void Send(const hsh::Action& A); void Ask(); void AskHand(); void AskGoal(int32 Card); void AskMini(); void NextMini(); void Settle(); void Float(const FString& Text, const FLinearColor& Color); void Frame(int32 Space, float Distance); void Save(bool bKeep); FString SaveFile() const; TArray<int32> Recent() const; TFunction<void()> PageCovered;
};
