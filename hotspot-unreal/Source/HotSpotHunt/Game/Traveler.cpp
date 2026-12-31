#include "Traveler.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "TripKit.h"

ATraveler::ATraveler() { PrimaryActorTick.bCanEverTick = true; Body = CreateDefaultSubobject<USceneComponent>(TEXT("Body")); SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Feet"))); Body->SetupAttachment(GetRootComponent()); }
UStaticMeshComponent* ATraveler::Part(USceneComponent* On, const TCHAR* Shape, const FVector& At, const FVector& Size, const FLinearColor& Color, float Roughness) { UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this); C->SetStaticMesh(Kit::Shape(Shape)); C->SetMaterial(0, Kit::Paint(C, Color, Roughness)); C->SetCollisionEnabled(ECollisionEnabled::NoCollision); C->SetupAttachment(On); C->SetRelativeLocation(At); C->SetRelativeScale3D(Size / 100); C->RegisterComponent(); return C; }
void ATraveler::Dress(int32 Chara)
{
	static const char* const Skin[4] = { "#f3c9a5", "#e6b088", "#8a5538", "#fbe0cc" }; static const char* const Hair[4] = { "#5a3a22", "#b5522b", "#1f1a22", "#dcb765" }; const int32 I = FMath::Clamp(Chara, 0, 3); const FLinearColor S = Kit::Hex(Skin[I]), H = Kit::Hex(Hair[I]), C = Kit::Seat(I), Dark = C * 0.55f; Seed = I * 1.7f;
	Part(Body, TEXT("Sphere"), FVector(0, 0, 25), FVector(25, 29, 32), C); Part(Body, TEXT("Cylinder"), FVector(0, 0, 14), FVector(25, 28, 8), Dark); Head = Part(Body, TEXT("Sphere"), FVector(0, 0, 56), FVector(38, 40, 37), S, 0.7f);
	Part(Head, TEXT("Sphere"), FVector(-13, 0, 14), FVector(98, 108, 98), H, 0.55f); Part(Head, TEXT("Sphere"), FVector(18, 14, 38), FVector(52, 66, 34), H, 0.55f); Part(Head, TEXT("Sphere"), FVector(50, 0, -8), FVector(10, 11, 10), S * 0.9f);
	for (int32 K = -1; K <= 1; K += 2) { Eyes.Add(Part(Head, TEXT("Sphere"), FVector(43, 17 * K, 2), FVector(8, 11, 19), Kit::Hex("#241a1a"), 0.2f)); Part(Head, TEXT("Sphere"), FVector(39, 27 * K, -13), FVector(8, 14, 9), FMath::Lerp(S, Kit::Hex("#e0705f"), 0.45f)); Part(Head, TEXT("Sphere"), FVector(0, 50 * K, -3), FVector(16, 10, 20), S); }
	Part(Head, TEXT("Sphere"), FVector(45, 0, -20), FVector(6, 17, 5), Kit::Hex("#8f3f38"));
	if (I == 0 || I == 2) for (int32 K = -1; K <= 1; K += 2) Part(Head, TEXT("Sphere"), FVector(-22, 46 * K, I ? 34 : -12), FVector(40, 38, 44), H, 0.55f);
	for (int32 K = 0; K < 2; K++) { const float Side = K ? 1.f : -1.f; Arm[K] = NewObject<USceneComponent>(this); Arm[K]->SetupAttachment(Body); Arm[K]->SetRelativeLocation(FVector(0, 14 * Side, 35)); Arm[K]->RegisterComponent(); Part(Arm[K], TEXT("Sphere"), FVector(0, 2 * Side, -7), FVector(9, 9, 18), C); Part(Arm[K], TEXT("Sphere"), FVector(0, 3 * Side, -16), FVector(8, 8, 8), S); Leg[K] = NewObject<USceneComponent>(this); Leg[K]->SetupAttachment(Body); Leg[K]->SetRelativeLocation(FVector(0, 6.5 * Side, 14)); Leg[K]->RegisterComponent(); Part(Leg[K], TEXT("Cylinder"), FVector(0, 0, -6), FVector(9, 9, 13), Kit::Hex("#3b4a56")); Part(Leg[K], TEXT("Sphere"), FVector(3, 0, -11), FVector(16, 10, 8), Kit::Hex("#6b4423")); }
	UStaticMesh* Balloon = Kit::Toy(TEXT("v_balloon")); Ride = NewObject<UStaticMeshComponent>(this); Ride->SetStaticMesh(Balloon ? Balloon : Kit::Shape(TEXT("Cylinder"))); Ride->SetCollisionEnabled(ECollisionEnabled::NoCollision); Ride->SetupAttachment(GetRootComponent()); Ride->SetRelativeLocation(FVector(0, 0, Balloon ? 0 : 4)); Ride->SetRelativeScale3D(Balloon ? FVector(0.8) : FVector(0.7, 0.7, 0.08)); Ride->SetVisibility(false); Ride->RegisterComponent();
}
FVector ATraveler::Up() const { return GetActorLocation().GetSafeNormal(); }
void ATraveler::Place(const FVector& D, float Height) { SetActorLocationAndRotation(Kit::Ground(D) + D * (9 + Height), Kit::Upright(D, Heading)); }
void ATraveler::Stand(int32 Space, int32 Slot, int32 Of) { FVector D = Kit::Dir(Space); if (Of > 1) { FVector X, Y; D.FindBestAxisVectors(X, Y); const float T = 2 * PI * Slot / Of; D = (D + (X * FMath::Cos(T) + Y * FMath::Sin(T)) * 0.026).GetSafeNormal(); } A = B = D; Left = 0; Heading = FVector::VectorPlaneProject(FVector::DownVector, D).GetSafeNormal(); if (Ride) Ride->SetVisibility(false); Place(D, 0); }
void ATraveler::Go(int32 From, int32 To, float Seconds, float Height) { A = Kit::Dir(From); B = Kit::Dir(To); Span = Left = FMath::Max(0.05f, Seconds); Lift = Height; Heading = FVector::VectorPlaneProject(B - A, A).GetSafeNormal(); if (Ride) Ride->SetVisibility(Height > 0); }
void ATraveler::Tick(float Delta)
{
	Super::Tick(Delta); if (!Head) return; Clock += Delta; Joy = FMath::Max(0.f, Joy - Delta); const bool bWalk = Left > 0.f; float Swing = 0.f, Hop = 0.f;
	if (bWalk) { Left = FMath::Max(0.f, Left - Delta); const float U = 1 - Left / Span, E = Lift > 0 ? U * U * (3 - 2 * U) : U; const FVector D = FQuat::Slerp(FQuat::Identity, FQuat::FindBetweenNormals(A, B), E).RotateVector(A); Heading = FVector::VectorPlaneProject(B - A, D).GetSafeNormal(UE_SMALL_NUMBER, Heading); Place(D, Lift * FMath::Sin(PI * E)); if (Lift <= 0) { Swing = FMath::Sin(Clock * 11) * 32; Hop = FMath::Abs(FMath::Sin(Clock * 11)) * 3; } if (Left <= 0 && Ride) Ride->SetVisibility(false); }
	if (Joy > 0) Hop = FMath::Abs(FMath::Sin(Clock * 7)) * 14; const float Breath = 1 + 0.012f * FMath::Sin(Clock * 1.6f + Seed); Body->SetRelativeLocation(FVector(0, 0, Hop)); Body->SetRelativeScale3D(FVector(1, 1, Breath)); Body->SetRelativeRotation(FRotator(0, 0, bWalk ? Swing * 0.08f : 1.5f * FMath::Sin(Clock * 0.7f + Seed)));
	for (int32 K = 0; K < 2; K++) { const float S = K ? 1.f : -1.f; Arm[K]->SetRelativeRotation(Joy > 0 ? FRotator(0, 0, S * 150) : FRotator(-Swing * S, 0, -S * 12)); Leg[K]->SetRelativeRotation(FRotator(Swing * S, 0, 0)); }
	const bool bBlink = FMath::Fmod(Clock + Seed, 3.9f) < 0.12f; for (UStaticMeshComponent* E : Eyes) E->SetRelativeScale3D(FVector(0.08, 0.11, bBlink ? 0.02 : 0.19));
}
