#include "HotSpotGame.h"
#include "CardFan.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/InputComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "Engine/PostProcessVolume.h"
#include "Engine/SkyLight.h"
#include "Engine/StaticMeshActor.h"
#include "Engine/World.h"
#include "GameFramework/SpectatorPawn.h"
#include "Kismet/GameplayStatics.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "TripDirector.h"
#include "TripKit.h"
#include "TripScreen.h"

AHotSpotController::AHotSpotController() { bShowMouseCursor = true; bAutoManageActiveCameraTarget = false; }
void AHotSpotController::SetupInputComponent()
{
	Super::SetupInputComponent(); FInputModeGameAndUI Mode; Mode.SetHideCursorDuringCapture(false); SetInputMode(Mode); InputComponent->BindTouch(IE_Pressed, this, &AHotSpotController::Down); InputComponent->BindTouch(IE_Repeat, this, &AHotSpotController::Drag); InputComponent->BindTouch(IE_Released, this, &AHotSpotController::Up);
	InputComponent->BindKey(EKeys::Left, IE_Pressed, this, &AHotSpotController::Before); InputComponent->BindKey(EKeys::Right, IE_Pressed, this, &AHotSpotController::After); InputComponent->BindKey(EKeys::Enter, IE_Pressed, this, &AHotSpotController::Enter); InputComponent->BindKey(EKeys::SpaceBar, IE_Pressed, this, &AHotSpotController::Enter);
}
bool AHotSpotController::Ready() const { return Director && Director->Fan && Director->Scene == EScene::Trip && !Director->bPage; }
void AHotSpotController::Down(ETouchIndex::Type Finger, FVector At) { if (Finger == ETouchIndex::Touch1 && Ready()) Director->Fan->Down(FVector2D(At)); }
void AHotSpotController::Drag(ETouchIndex::Type Finger, FVector At) { if (Finger == ETouchIndex::Touch1 && Ready()) Director->Fan->Move(FVector2D(At)); }
void AHotSpotController::Up(ETouchIndex::Type Finger, FVector At) { if (Finger == ETouchIndex::Touch1 && Director && Director->Fan) Director->Fan->Up(FVector2D(At)); }
void AHotSpotController::Before() { if (Ready()) Director->Fan->Key(-1, false); }
void AHotSpotController::After() { if (Ready()) Director->Fan->Key(1, false); }
void AHotSpotController::Enter() { if (Ready()) Director->Fan->Key(0, true); else if (Director && Director->bPage) Director->NextPage(); }

AHotSpotGameMode::AHotSpotGameMode() { PlayerControllerClass = AHotSpotController::StaticClass(); DefaultPawnClass = ASpectatorPawn::StaticClass(); }
void AHotSpotGameMode::StartPlay()
{
	Super::StartPlay(); UWorld* W = GetWorld();
	/* warm sun from the upper left, blue light from the sky, a pale poster sky around everything */
	ADirectionalLight* Sun = W->SpawnActor<ADirectionalLight>(FVector::ZeroVector, FRotator(-42, 140, 0)); UDirectionalLightComponent* L = Cast<UDirectionalLightComponent>(Sun->GetLightComponent()); L->SetMobility(EComponentMobility::Movable); L->SetIntensity(4.2f); L->SetLightColor(Kit::Hex("#fff0d2")); L->SetCastShadows(true);
	AStaticMeshActor* Sky = W->SpawnActor<AStaticMeshActor>(); UStaticMeshComponent* Dome = Sky->GetStaticMeshComponent(); Dome->SetMobility(EComponentMobility::Movable); Dome->SetStaticMesh(Kit::Shape(TEXT("Sphere"))); Dome->SetWorldScale3D(FVector(-400)); Dome->SetCastShadow(false); Dome->SetCollisionEnabled(ECollisionEnabled::NoCollision); UMaterialInstanceDynamic* Blue = Kit::Paint(Dome, FLinearColor::Black, 1.f); Blue->SetVectorParameterValue(TEXT("Glow"), Kit::Hex("#7fcdf0") * 0.9f); Dome->SetMaterial(0, Blue);
	ASkyLight* Air = W->SpawnActor<ASkyLight>(); USkyLightComponent* A = Air->GetLightComponent(); A->SetMobility(EComponentMobility::Movable); A->SourceType = SLS_CapturedScene; A->SetIntensity(1.1f); A->bLowerHemisphereIsBlack = false; A->RecaptureSky();
	APostProcessVolume* Lens = W->SpawnActor<APostProcessVolume>(); Lens->bUnbound = true; FPostProcessSettings& S = Lens->Settings; S.bOverride_AutoExposureMethod = true; S.AutoExposureMethod = AEM_Manual; S.bOverride_AutoExposureApplyPhysicalCameraExposure = true; S.AutoExposureApplyPhysicalCameraExposure = false; S.bOverride_BloomIntensity = true; S.BloomIntensity = 0.f; S.bOverride_MotionBlurAmount = true; S.MotionBlurAmount = 0.f; S.bOverride_VignetteIntensity = true; S.VignetteIntensity = 0.15f; S.bOverride_ColorSaturation = true; S.ColorSaturation = FVector4(1.08, 1.08, 1.08, 1);
	Director = W->SpawnActor<ATripDirector>(); if (AHotSpotController* PC = Cast<AHotSpotController>(UGameplayStatics::GetPlayerController(this, 0))) PC->Use(Director); if (GEngine && GEngine->GameViewport) { Screen = SNew(STripScreen).Director(Director.Get()); GEngine->GameViewport->AddViewportWidgetContent(Screen.ToSharedRef(), 10); }
}
void AHotSpotGameMode::EndPlay(const EEndPlayReason::Type Reason) { if (Screen && GEngine && GEngine->GameViewport) GEngine->GameViewport->RemoveViewportWidgetContent(Screen.ToSharedRef()); Screen.Reset(); Super::EndPlay(Reason); }
