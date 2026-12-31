#pragma once
#include "CoreMinimal.h"
#include "Board.h"

class UMaterialInstanceDynamic;
class UProceduralMeshComponent;
class UStaticMesh;
class UTexture2D;

/** Small helpers shared by the actors and the screen */
namespace Kit
{
	/** Radius of the sea in cm */
	constexpr float Radius = 1000.f;
	bool Japanese(); void SetJapanese(bool bOn); bool Calm(); void SetCalm(bool bOn);
	FString Say(const hsh::Text& T); FString Say(const hsh::Pair& T); FString Say(const TCHAR* En, const TCHAR* Ja);
	FLinearColor Hex(const char* Code); FLinearColor Seat(int32 I);
	/** Points away from the middle of the globe; east is to the right when seen from outside */
	FVector Dir(double Lon, double Lat); FVector Dir(int32 Space);
	/** 0 = open sea, 1 = inland, soft at the coast */
	float Land(double Lon, double Lat); /** Where feet stand */ FVector Ground(const FVector& D);
	/** Standing upright on the globe, looking along Ahead */ FRotator Upright(const FVector& D, const FVector& Ahead);
	/** Content/Photos/<Key>.jpg, loaded once; null if it is missing */ UTexture2D* Photo(const FString& Key);
	FString PlaceKey(int32 Place); FString CardKey(hsh::Card C, bool bOpen);
	/** M_Paint and M_Photo of Tools/make_assets.py; plain engine material if they have not been made */
	UMaterialInstanceDynamic* Paint(UObject* Owner, const FLinearColor& Color, float Roughness = 0.62f); UMaterialInstanceDynamic* PhotoSkin(UObject* Owner, UTexture2D* Photo);
	UStaticMesh* Toy(const FString& Name); UStaticMesh* Shape(const TCHAR* Name);
	/** One surface; Out tells which side of every triangle is seen */
	struct FSurface { TArray<FVector> V, N; TArray<FVector2D> UV; TArray<FLinearColor> C; TArray<int32> T; int32 Add(const FVector& P, const FVector& Normal, const FVector2D& Uv, const FLinearColor& Color); void Tri(int32 A, int32 B, int32 D); void Put(UProceduralMeshComponent* M, int32 Section, bool bCollide = false) const; };
}
