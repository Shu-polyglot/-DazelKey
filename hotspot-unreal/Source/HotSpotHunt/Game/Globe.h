#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Globe.generated.h"

class UInstancedStaticMeshComponent;
class UProceduralMeshComponent;
class UStaticMeshComponent;

/** The world: sea, land, roads, spaces, towns and the pins of the hot spots. It knows no rules. */
UCLASS()
class AGlobe : public AActor
{
	GENERATED_BODY()
public:
	AGlobe(); virtual void Tick(float Delta) override;
	void Build(); void SetHot(const TArray<int32>& Places); /** Spaces a choice leads to: they glow */ void SetGoals(const TArray<int32>& Spaces);
private:
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> Ground; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Pins; UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Goals; TArray<int32> Hot; float Clock = 0.f;
	UInstancedStaticMeshComponent* Many(UStaticMesh* Mesh, const FLinearColor& Color, float Roughness = 0.6f); UStaticMeshComponent* One(UStaticMesh* Mesh, const FLinearColor& Color);
};
