#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "Tactile.h"
#include "CardFan.generated.h"

class UMaterialInstanceDynamic;
class UProceduralMeshComponent;

/** What one card shows. Photo = a file in Content/Photos; it fills the whole face. */
struct FCardFace { FString Photo, Big, Small; bool bUsable = true, bGold = false; };
/** Where the screen writes on a card, in viewport pixels */
struct FCardLabel { FVector2D At; float Width = 0.f, Angle = 0.f, Alpha = 1.f; FCardFace Face; bool bChosen = false; };

/** Cards held in front of the camera: hand, destinations, shop and album. Real slabs on a pile, moved by hsh::Tactile. */
UCLASS()
class ACardFan : public AActor
{
	GENERATED_BODY()
public:
	ACardFan(); virtual void Tick(float Delta) override;
	/** bConfirm: the first tap lifts a card, the second one plays it. A flick upwards is both at once. */
	void Deal(const TArray<FCardFace>& Faces, bool bConfirm, TFunction<void(int32)> OnPlay, TFunction<void(int32)> OnLift = nullptr); void Clear();
	bool Down(const FVector2D& Px); void Move(const FVector2D& Px); void Up(const FVector2D& Px); void Key(int32 Step, bool bPlay);
	const TArray<FCardLabel>& Labels() const { return Out; } int32 Lifted() const { return Chosen; } bool Empty() const { return Cards.IsEmpty(); }
private:
	struct FOne { FCardFace Face; hsh::Tactile Hold; float Raise = 0.f, Enter = 0.f; FVector2D Middle = FVector2D::ZeroVector; float W = 0.f; };
	UPROPERTY() TArray<TObjectPtr<UProceduralMeshComponent>> Slabs; UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Edges; TArray<FOne> Cards; TArray<FCardLabel> Out; TFunction<void(int32)> Play, Lift; int32 Chosen = -1, Held = -1, Flying = -1; bool bAsk = true; double Now = 0; FVector2D View = FVector2D(1, 1);
	void Slab(UProceduralMeshComponent* M, const FCardFace& F); void Tap(int32 I); void Fire(int32 I); FVector2D Rest(int32 I, float& Width, float& Tilt) const;
};
