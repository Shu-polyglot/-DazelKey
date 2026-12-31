#include "Globe.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "TripKit.h"

AGlobe::AGlobe() { PrimaryActorTick.bCanEverTick = true; Ground = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Ground")); SetRootComponent(Ground); }
UInstancedStaticMeshComponent* AGlobe::Many(UStaticMesh* Mesh, const FLinearColor& Color, float Roughness) { UInstancedStaticMeshComponent* C = NewObject<UInstancedStaticMeshComponent>(this); C->SetStaticMesh(Mesh); C->SetMaterial(0, Kit::Paint(C, Color, Roughness)); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetupAttachment(Ground); C->RegisterComponent(); return C; }
UStaticMeshComponent* AGlobe::One(UStaticMesh* Mesh, const FLinearColor& Color) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this); C->SetStaticMesh(Mesh); C->SetMaterial(0, Kit::Paint(C, Color)); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetupAttachment(Ground); C->RegisterComponent(); return C; }

void AGlobe::Build()
{
	/* sea and land in one skin; the coast is a real step */
	constexpr int32 W = 360, H = 180; Kit::FSurface S; TArray<float> Up; Up.SetNum((W + 1) * (H + 1)); const FLinearColor Deep = Kit::Hex("#1f8fc4"), Shoal = Kit::Hex("#6fd0de"), Sand = Kit::Hex("#efd9a0"), Grass = Kit::Hex("#8fbf5a"), Wood = Kit::Hex("#5c9a4c"), Dry = Kit::Hex("#dcb56c"), Snow = Kit::Hex("#f4f7f5"); FRandomStream Rnd(7);
	for (int32 Y = 0; Y <= H; Y++) for (int32 X = 0; X <= W; X++)
	{
		const double Lon = X * 360.0 / W - 180, Lat = 90 - Y * 180.0 / H; const FVector D = Kit::Dir(Lon, Lat); const float L = Kit::Land(Lon, Lat); const float N = FMath::PerlinNoise3D(D * 6) * 0.5f + FMath::PerlinNoise3D(D * 17) * 0.25f, A = FMath::Abs(Lat); FLinearColor C;
		if (L < 0.5f) C = FMath::Lerp(Deep, Shoal, FMath::Clamp(L * 2 + N * 0.15f, 0.f, 1.f)); else { C = FMath::Lerp(Grass, Wood, FMath::Clamp(0.5f + N * 1.6f, 0.f, 1.f)); C = FMath::Lerp(C, Dry, FMath::Clamp(1 - FMath::Abs(A - 23) / 9 + N, 0.f, 1.f)); C = FMath::Lerp(C, Snow, FMath::SmoothStep(61.f, 70.f, A + N * 8)); C = FMath::Lerp(Sand, C, FMath::SmoothStep(0.6f, 0.95f, L)); }
		C *= 1 + Rnd.FRandRange(-0.03f, 0.03f); C.A = 1; Up[Y * (W + 1) + X] = L * 14 + FMath::Max(0.f, N) * 10 * FMath::SmoothStep(0.8f, 1.f, L); S.Add(D * (Kit::Radius + Up[Y * (W + 1) + X]), D, FVector2D(X / double(W), Y / double(H)), C);
	}
	for (int32 Y = 0; Y < H; Y++) for (int32 X = 0; X < W; X++) { const int32 I = Y * (W + 1) + X; if (Y) S.Tri(I, I + 1, I + W + 2); if (Y < H - 1) S.Tri(I, I + W + 2, I + W + 1); }
	for (int32 Y = 1; Y < H; Y++) for (int32 X = 0; X <= W; X++) { const int32 L = X ? X - 1 : W - 1, R = X < W ? X + 1 : 1, B = Y * (W + 1); const FVector T1 = S.V[B + R] - S.V[B + L], T2 = S.V[B + W + 1 + X] - S.V[B - W - 1 + X]; FVector N = FVector::CrossProduct(T1, T2).GetSafeNormal(); if (FVector::DotProduct(N, S.V[B + X]) < 0) N = -N; S.N[B + X] = N; }
	S.Put(Ground, 0); Ground->SetMaterial(0, Kit::Paint(Ground, FLinearColor::White, 0.55f));

	/* white dotted roads, one round space per stop, a rim under each */
	UStaticMesh* Disc = Kit::Shape(TEXT("Cylinder")); UStaticMesh* Ball = Kit::Shape(TEXT("Sphere")); UInstancedStaticMeshComponent* Dots = Many(Ball, FLinearColor::White); UInstancedStaticMeshComponent* Rims = Many(Disc, Kit::Hex("#fffdf4"), 0.4f);
	static const char* const Tint[9] = { "#C8553A", "#E3AC3C", "#C8372D", "#1E8890", "#B9713A", "#7257A6", "#548C43", "#1D3F47", "#A8324F" }; TArray<UInstancedStaticMeshComponent*> Tops; for (const char* C : Tint) Tops.Add(Many(Disc, Kit::Hex(C), 0.35f));
	for (const hsh::Path& P : hsh::board().paths) for (size_t I = 1; I < P.ids.size(); I++) { const FVector A = Kit::Dir(P.ids[I - 1]), B = Kit::Dir(P.ids[I]); for (int32 K = 2; K < 8; K++) { const FVector D = FMath::Lerp(A, B, K / 9.0).GetSafeNormal(); Dots->AddInstance(FTransform(FQuat::Identity, Kit::Ground(D) + D * 2, FVector(0.09))); } }
	for (const hsh::Space& Sp : hsh::board().spaces) { const FVector D = Kit::Dir(Sp.id), G = Kit::Ground(D); const FQuat Q = Kit::Upright(D, FVector::UpVector).Quaternion(); const float K = Sp.place >= 0 ? 0.92f : 0.7f; Rims->AddInstance(FTransform(Q, G + D * 2, FVector(K, K, 0.08))); Tops[static_cast<int32>(Sp.kind)]->AddInstance(FTransform(Q, G + D * 5, FVector(K * 0.84, K * 0.84, 0.08))); }

	/* one landmark per place, beside its space */
	for (const hsh::Place& P : hsh::PLACES) { const FVector D = (Kit::Dir(P.lon, P.lat + 5) + Kit::Dir(P.lon + 1.5, P.lat + 5)).GetSafeNormal(); UStaticMesh* Mesh = Kit::Toy(FString(TEXT("lm_")) + UTF8_TO_TCHAR(P.toy)); UStaticMeshComponent* C = One(Mesh ? Mesh : Kit::Shape(TEXT("Cone")), Mesh ? FLinearColor::White : Kit::Hex("#c97955")); C->SetWorldLocationAndRotation(Kit::Ground(D), Kit::Upright(D, FVector::DownVector)); C->SetWorldScale3D(FVector(Mesh ? 0.62 : 0.6)); if (!Mesh) C->AddWorldOffset(D * 30); }

	/* woods: groups of uneven trees, never on a road */
	TArray<UInstancedStaticMeshComponent*> Trees; for (const TCHAR* N : { TEXT("n_round0"), TEXT("n_round1"), TEXT("n_pine0"), TEXT("n_pine1"), TEXT("n_rock0") }) if (UStaticMesh* M = Kit::Toy(N)) Trees.Add(Many(M, FLinearColor::White));
	if (!Trees.IsEmpty()) for (int32 I = 0; I < 420; I++)
	{
		const double Lon = Rnd.FRandRange(-180.f, 180.f), Lat = Rnd.FRandRange(-50.f, 66.f); const FVector D = Kit::Dir(Lon, Lat); if (Kit::Land(Lon, Lat) < 0.95f) continue; bool bFree = true; for (const hsh::Space& Sp : hsh::board().spaces) if (FVector::DistSquared(Kit::Dir(Sp.id), D) < 0.0075) { bFree = false; break; } if (!bFree) continue; const int32 Kind = FMath::Abs(Lat) > 48 ? 2 : 0;
		for (int32 K = 0; K < 3; K++) { const FVector E = (D + Rnd.VRand() * 0.022).GetSafeNormal(); Trees[(Kind + (K == 2 && Rnd.FRand() < 0.4f ? Trees.Num() - 1 : Rnd.RandHelper(2))) % Trees.Num()]->AddInstance(FTransform(Kit::Upright(E, Rnd.VRand()).Quaternion(), Kit::Ground(E), FVector(Rnd.FRandRange(0.3f, 0.52f)))); }
	}
	for (int32 I = 0; I < 3; I++) { UStaticMesh* Pin = Kit::Toy(TEXT("x_pin")); UStaticMeshComponent* C = One(Pin ? Pin : Kit::Shape(TEXT("Cone")), Pin ? FLinearColor::White : Kit::Hex("#d9372b")); C->SetVisibility(false); Pins.Add(C); }
}
void AGlobe::SetHot(const TArray<int32>& Places) { Hot = Places; for (int32 I = 0; I < Pins.Num(); I++) Pins[I]->SetVisibility(Hot.IsValidIndex(I)); }
void AGlobe::SetGoals(const TArray<int32>& Spaces)
{
	while (Goals.Num() < Spaces.Num()) { UStaticMeshComponent* C = One(Kit::Shape(TEXT("Cylinder")), Kit::Hex("#ffd34a")); if (UMaterialInstanceDynamic* M = Cast<UMaterialInstanceDynamic>(C->GetMaterial(0))) M->SetVectorParameterValue(TEXT("Glow"), Kit::Hex("#ffd34a") * 0.8f); Goals.Add(C); }
	for (int32 I = 0; I < Goals.Num(); I++) { Goals[I]->SetVisibility(Spaces.IsValidIndex(I)); if (Spaces.IsValidIndex(I)) { const FVector D = Kit::Dir(Spaces[I]); Goals[I]->SetWorldLocationAndRotation(Kit::Ground(D) + D, Kit::Upright(D, FVector::UpVector)); } }
}
void AGlobe::Tick(float Delta)
{
	Super::Tick(Delta); if (!Kit::Calm()) Clock += Delta; const float K = 1.12f + 0.1f * FMath::Sin(Clock * 4); for (UStaticMeshComponent* G : Goals) G->SetWorldScale3D(FVector(K, K, 0.07));
	for (int32 I = 0; I < Hot.Num() && I < Pins.Num(); I++) { const FVector D = Kit::Dir(Hot[I]); Pins[I]->SetWorldLocationAndRotation(Kit::Ground(D) + D * (62 + 6 * FMath::Sin(Clock * 2.4f + I)), FRotationMatrix::MakeFromZX(-D, FVector::UpVector).Rotator()); Pins[I]->SetWorldScale3D(FVector(0.7)); }
}
