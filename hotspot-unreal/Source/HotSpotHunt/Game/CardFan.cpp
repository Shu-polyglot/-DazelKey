#include "CardFan.h"
#include "Camera/PlayerCameraManager.h"
#include "GameFramework/PlayerController.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "TripKit.h"

namespace { constexpr float CardW = 10.f, CardH = 14.f, Depth = 60.f; }
ACardFan::ACardFan() { PrimaryActorTick.bCanEverTick = true; PrimaryActorTick.TickGroup = TG_PostUpdateWork; SetRootComponent(CreateDefaultSubobject<USceneComponent>(TEXT("Root"))); }

/* A slab with round corners: photograph in front, bevelled gold or ivory edge, and two loose sheets below. X points to the player. */
void ACardFan::Slab(UProceduralMeshComponent* M, const FCardFace& F)
{
	const auto Outline = [](float W, float H, float R) { TArray<FVector2D> P; for (int32 Q = 0; Q < 4; Q++) for (int32 K = 0; K <= 6; K++) { const float T = (Q + K / 6.f) * HALF_PI, X = (Q == 0 || Q == 3 ? 1 : -1) * (W / 2 - R), Y = (Q < 2 ? 1 : -1) * (H / 2 - R); P.Add(FVector2D(X + FMath::Cos(T) * R, Y + FMath::Sin(T) * R)); } return P; };
	const FLinearColor Rim = F.bGold ? Kit::Hex("#e2a93a") : Kit::Hex("#fffaf0"), Paper = Kit::Hex("#e6d5ab"); const TArray<FVector2D> Big = Outline(CardW, CardH, 1.f), Low = Outline(CardW - 0.7f, CardH - 0.7f, 0.75f); const int32 N = Big.Num(); Kit::FSurface Front, Edge; const FVector X = FVector::ForwardVector;
	const auto Lid = [X](Kit::FSurface& S, const TArray<FVector2D>& P, float Z, const FLinearColor& C, const FTransform& At) { const FVector Up = At.TransformVector(X); const int32 Mid = S.Add(At.TransformPosition(FVector(Z, 0, 0)), Up, FVector2D(0.5, 0.5), C); for (const FVector2D& Q : P) S.Add(At.TransformPosition(FVector(Z, -Q.X, Q.Y)), Up, FVector2D(0.5 + Q.X / (CardW - 0.7), 0.5 - Q.Y / (CardH - 0.7)), C); for (int32 I = 0; I < P.Num(); I++) S.Tri(Mid, Mid + 1 + I, Mid + 1 + (I + 1) % P.Num()); };
	const auto Wall = [](Kit::FSurface& S, const TArray<FVector2D>& P, float Z0, const TArray<FVector2D>& Q, float Z1, const FLinearColor& C, const FTransform& At) { for (int32 I = 0; I < P.Num(); I++) { const int32 J = (I + 1) % P.Num(); const FVector A(Z0, -P[I].X, P[I].Y), B(Z0, -P[J].X, P[J].Y), D(Z1, -Q[I].X, Q[I].Y), E(Z1, -Q[J].X, Q[J].Y), Nm = At.TransformVector(FVector(FMath::IsNearlyEqual(P[I].X, Q[I].X) ? 0 : 6, -P[I].X, P[I].Y).GetSafeNormal()); const int32 K = S.Add(At.TransformPosition(A), Nm, FVector2D::ZeroVector, C); S.Add(At.TransformPosition(B), Nm, FVector2D::ZeroVector, C); S.Add(At.TransformPosition(D), Nm, FVector2D::ZeroVector, C); S.Add(At.TransformPosition(E), Nm, FVector2D::ZeroVector, C); S.Tri(K, K + 1, K + 3); S.Tri(K, K + 3, K + 2); } };
	const FTransform Here = FTransform::Identity; Lid(Front, Low, 0.31f, FLinearColor::White, Here); Wall(Edge, Big, 0.f, Big, 0.2f, Rim, Here); Wall(Edge, Big, 0.2f, Low, 0.31f, Rim, Here);
	for (int32 K = 0; K < 2; K++) { const FTransform At(FRotator(0, 0, K ? 4.2f : -3.f), FVector(-0.35f - 0.35f * K, K ? -0.35f : 0.3f, -0.3f)); Lid(Edge, Big, 0.2f, Paper * (1 - 0.12f * K), At); Wall(Edge, Big, 0.f, Big, 0.2f, Paper * 0.8f, At); }
	(void)N; Front.Put(M, 0); Edge.Put(M, 1); UMaterialInstanceDynamic* Skin = Kit::PhotoSkin(M, Kit::Photo(F.Photo)); if (!F.bUsable) Skin->SetVectorParameterValue(TEXT("Color"), FLinearColor(0.35f, 0.36f, 0.4f)); M->SetMaterial(0, Skin);
}
void ACardFan::Clear() { for (UProceduralMeshComponent* S : Slabs) S->DestroyComponent(); Slabs.Reset(); Edges.Reset(); Cards.Reset(); Out.Reset(); Chosen = Held = Flying = -1; Play = nullptr; Lift = nullptr; }
void ACardFan::Deal(const TArray<FCardFace>& Faces, bool bConfirm, TFunction<void(int32)> OnPlay, TFunction<void(int32)> OnLift)
{
	Clear(); Play = MoveTemp(OnPlay); Lift = MoveTemp(OnLift); bAsk = bConfirm;
	for (int32 I = 0; I < Faces.Num(); I++) { FOne C; C.Face = Faces[I]; C.Enter = Kit::Calm() ? 1.f : -0.12f * I; C.Hold.calm = Kit::Calm(); Cards.Add(MoveTemp(C)); UProceduralMeshComponent* M = NewObject<UProceduralMeshComponent>(this); M->SetupAttachment(GetRootComponent()); M->SetCollisionEnabled(ECollisionEnabled::NoCollision); M->RegisterComponent(); Slab(M, Faces[I]); UMaterialInstanceDynamic* E = Kit::Paint(M, FLinearColor::White, Faces[I].bGold ? 0.28f : 0.6f); M->SetMaterial(1, E); Slabs.Add(M); Edges.Add(E); }
}
FVector2D ACardFan::Rest(int32 I, float& Width, float& Tilt) const
{
	const int32 N = Cards.Num(); const bool bTall = View.Y > View.X; const float Room = FMath::Min<float>(View.X * 0.94f, View.Y * (bTall ? 1.f : 0.95f)); Width = FMath::Min<float>(View.Y * (bTall ? 0.115f : 0.15f), Room / (N * 0.86f + 0.2f)); const float K = I - (N - 1) / 2.f; Tilt = K * (N > 1 ? 3.2f : 0.f); return FVector2D(View.X / 2 + K * Width * 0.9f, View.Y * (bTall ? 0.8f : 0.77f) + K * K * Width * 0.03f);
}
void ACardFan::Tick(float Delta)
{
	Super::Tick(Delta); Now = FPlatformTime::Seconds(); APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0); if (!PC || !PC->PlayerCameraManager) return; int32 VX = 0, VY = 0; PC->GetViewportSize(VX, VY); if (VX < 1 || VY < 1) return; View = FVector2D(VX, VY); Out.Reset(); int32 Gone = -1;
	const FMinimalViewInfo& Cam = PC->PlayerCameraManager->GetCameraCacheView(); SetActorLocationAndRotation(Cam.Location, Cam.Rotation); const float Unit = 2 * Depth * FMath::Tan(FMath::DegreesToRadians(Cam.FOV / 2)) / VX;
	for (int32 I = 0; I < Cards.Num(); I++)
	{
		FOne& C = Cards[I]; if (C.Hold.tick(Delta, Now)) Gone = I; C.Enter = FMath::Min(1.f, C.Enter + Delta * 2.6f); C.Raise = FMath::FInterpTo(C.Raise, I == Chosen ? 1.f : 0.f, Delta, 11.f); float W, Tilt; FVector2D P = Rest(I, W, Tilt); const float In = FMath::Clamp(C.Enter, 0.f, 1.f), Ease = 1 - FMath::Pow(1 - In, 3.f), Grip = C.Hold.held() ? 1.f : 0.f; const FVector2D Home = P;
		C.Middle = Home - FVector2D(0, W * 0.28f * C.Raise); C.W = W; P = C.Middle + FVector2D(C.Hold.X.x, C.Hold.Y.x) + FVector2D(0, (1 - Ease) * W * 2.4f); const float Zoom = 1 + 0.1f * C.Raise + 0.1f * Grip, Alpha = C.Hold.alpha();
		const float Turn = Tilt * (1 - C.Raise) + C.Hold.Turn.x; const FRotator R(C.Hold.TiltX.x + 6 - 6 * C.Raise, 180 + C.Hold.TiltY.x, -Turn); UProceduralMeshComponent* M = Slabs[I]; const float Out3 = Depth - 0.35f * I - 3 * Grip - 1.4f * C.Raise, Fit = Out3 / Depth; M->SetRelativeLocationAndRotation(FVector(Out3, (P.X - VX / 2.f) * Unit * Fit, (VY / 2.f - P.Y) * Unit * Fit), R); M->SetRelativeScale3D(FVector(W * Unit * Fit / CardW * Zoom * FMath::Max(0.05f, Alpha)));
		Edges[I]->SetVectorParameterValue(TEXT("Glow"), I == Chosen ? Kit::Hex("#ffd34a") * 0.7f : FLinearColor::Black); FCardLabel L; L.At = P; L.Width = W * Zoom; L.Angle = Turn; L.Alpha = Alpha * Ease; L.Face = C.Face; L.bChosen = I == Chosen; Out.Add(L);
	}
	if (Gone >= 0) { Flying = -1; Fire(Gone); }
}
bool ACardFan::Down(const FVector2D& Px) { if (Flying >= 0) return true; Held = -1; for (int32 I = Cards.Num() - 1; I >= 0; I--) { const FOne& C = Cards[I]; const float H = C.W * CardH / CardW; if (FMath::Abs(Px.X - C.Middle.X) < C.W / 2 && FMath::Abs(Px.Y - C.Middle.Y) < H / 2) { Held = I; Cards[I].Hold.down(Px.X, Px.Y, FPlatformTime::Seconds(), C.Middle.X, C.Middle.Y, C.W, H); return true; } } return false; }
void ACardFan::Move(const FVector2D& Px) { if (Cards.IsValidIndex(Held)) Cards[Held].Hold.move(Px.X, Px.Y, FPlatformTime::Seconds()); }
void ACardFan::Up(const FVector2D& Px)
{
	const int32 I = Held; Held = -1; if (!Cards.IsValidIndex(I)) return; const hsh::Tactile::End E = Cards[I].Hold.up(FPlatformTime::Seconds()); if (E == hsh::Tactile::End::Tap) Tap(I); else if (E == hsh::Tactile::End::Flick && Cards[I].Face.bUsable) { if (Chosen != I) { Chosen = I; if (Lift) Lift(I); } if (Kit::Calm()) Fire(I); else { Flying = I; Cards[I].Hold.fly(); } }
}
void ACardFan::Tap(int32 I) { if (!Cards.IsValidIndex(I) || !Cards[I].Face.bUsable) return; if (!bAsk || Chosen == I) { Fire(I); return; } Chosen = I; if (Lift) Lift(I); }
void ACardFan::Fire(int32 I) { if (!Play) return; const TFunction<void(int32)> F = Play; F(I); }
void ACardFan::Key(int32 Step, bool bPlay) { if (Cards.IsEmpty() || Flying >= 0) return; if (bPlay) { if (Chosen >= 0) Fire(Chosen); return; } const int32 N = Cards.Num(), I = Chosen < 0 ? (Step > 0 ? 0 : N - 1) : (Chosen + Step + N) % N; Chosen = I; if (Lift) Lift(I); }
