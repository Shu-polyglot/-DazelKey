#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Traveler.generated.h"

class UStaticMeshComponent;

/** One of the four small figures: a big round head, short limbs, moved by code */
UCLASS()
class ATraveler : public AActor
{
	GENERATED_BODY()
public:
	ATraveler(); virtual void Tick(float Delta) override; void Dress(int32 Chara); /** Stand on a space; Slot keeps several travelers apart */ void Stand(int32 Space, int32 Slot, int32 Of);
	/** Along the surface; Height > 0 = a flight */ void Go(int32 From, int32 To, float Seconds, float Height); bool Moving() const { return Left > 0.f; } void Cheer() { Joy = 2.2f; } FVector Up() const; FVector Ahead() const { return Heading; }
private:
	UPROPERTY() TObjectPtr<USceneComponent> Body; UPROPERTY() TObjectPtr<UStaticMeshComponent> Head; UPROPERTY() TObjectPtr<USceneComponent> Arm[2]; UPROPERTY() TObjectPtr<USceneComponent> Leg[2]; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Eyes; UPROPERTY() TObjectPtr<UStaticMeshComponent> Ride;
	FVector A = FVector::ForwardVector, B = FVector::ForwardVector, Heading = FVector::UpVector; float Span = 1.f, Left = 0.f, Lift = 0.f, Clock = 0.f, Joy = 0.f, Seed = 0.f;
	UStaticMeshComponent* Part(USceneComponent* On, const TCHAR* Shape, const FVector& At, const FVector& Size, const FLinearColor& Color, float Roughness = 0.75f); void Place(const FVector& D, float Height);
};
