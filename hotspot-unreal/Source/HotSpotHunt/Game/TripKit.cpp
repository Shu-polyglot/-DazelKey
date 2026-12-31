#include "TripKit.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "ImageUtils.h"
#include "Internationalization/Culture.h"
#include "Internationalization/Internationalization.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/ConfigCacheIni.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "ProceduralMeshComponent.h"
#include "UObject/StrongObjectPtr.h"

namespace Kit
{
static int32 GLang = -1, GCalm = -1;
static const TCHAR* Section = TEXT("HotSpotHunt");
bool Japanese() { if (GLang < 0) { bool b = FInternationalization::Get().GetCurrentCulture()->GetTwoLetterISOLanguageName() == TEXT("ja"); GConfig->GetBool(Section, TEXT("Japanese"), b, GGameUserSettingsIni); GLang = b ? 1 : 0; } return GLang == 1; }
void SetJapanese(bool bOn) { GLang = bOn ? 1 : 0; GConfig->SetBool(Section, TEXT("Japanese"), bOn, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); }
bool Calm() { if (GCalm < 0) { bool b = false; GConfig->GetBool(Section, TEXT("Calm"), b, GGameUserSettingsIni); GCalm = b ? 1 : 0; } return GCalm == 1; }
void SetCalm(bool bOn) { GCalm = bOn ? 1 : 0; GConfig->SetBool(Section, TEXT("Calm"), bOn, GGameUserSettingsIni); GConfig->Flush(false, GGameUserSettingsIni); }
FString Say(const hsh::Text& T) { return FString(UTF8_TO_TCHAR(Japanese() ? T.ja.c_str() : T.en.c_str())); }
FString Say(const hsh::Pair& T) { return FString(UTF8_TO_TCHAR(Japanese() ? T.ja : T.en)); }
FString Say(const TCHAR* En, const TCHAR* Ja) { return FString(Japanese() ? Ja : En); }
FLinearColor Hex(const char* Code) { FString S(UTF8_TO_TCHAR(Code)); if (S.Len() == 4) S = FString::Printf(TEXT("#%c%c%c%c%c%c"), S[1], S[1], S[2], S[2], S[3], S[3]); return FLinearColor::FromSRGBColor(FColor::FromHex(S)); }
FLinearColor Seat(int32 I) { static const char* const C[4] = { "#c9604f", "#4f9c98", "#8674a6", "#e5a34d" }; return Hex(C[FMath::Clamp(I, 0, 3)]); }
FVector Dir(double Lon, double Lat) { const double A = FMath::DegreesToRadians(Lon), B = FMath::DegreesToRadians(Lat); return FVector(FMath::Cos(B) * FMath::Cos(A), -FMath::Cos(B) * FMath::Sin(A), FMath::Sin(B)); }
FVector Dir(int32 Space) { const hsh::Space& S = hsh::board().spaces[Space]; return Dir(S.lon, S.lat); }
float Land(double Lon, double Lat)
{
	static TArray<uint8> Mask; static bool bTried = false; constexpr int32 W = 720, H = 360; if (!bTried) { bTried = true; FFileHelper::LoadFileToArray(Mask, *(FPaths::ProjectContentDir() / TEXT("Data/land.bin"))); }
	float Best = 0.f; for (const hsh::Place& P : hsh::PLACES) { const float D = FMath::Acos(FMath::Clamp(FVector::DotProduct(Dir(Lon, Lat), Dir(P.lon, P.lat)), -1.0, 1.0)); Best = FMath::Max(Best, 1.f - FMath::SmoothStep(0.045f, 0.075f, D)); } // every town has solid ground
	if (Mask.Num() != W * H) return Best; const int32 X = FMath::FloorToInt((Lon + 180) * 2), Y = FMath::FloorToInt((90 - Lat) * 2); float Sum = 0.f, All = 0.f;
	for (int32 J = -3; J <= 3; J++) for (int32 I = -3; I <= 3; I++) { const float K = 1.f / (1 + I * I + J * J); All += K; Sum += K * Mask[FMath::Clamp(Y + J, 0, H - 1) * W + ((X + I) % W + W) % W] / 255.f; } return FMath::Max(Best, FMath::SmoothStep(0.35f, 0.75f, Sum / All));
}
static void LonLat(const FVector& D, double& Lon, double& Lat) { Lat = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0))); Lon = FMath::RadiansToDegrees(FMath::Atan2(-D.Y, D.X)); }
FVector Ground(const FVector& D) { double Lon, Lat; LonLat(D, Lon, Lat); return D * (Radius + Land(Lon, Lat) * 14.f); }
FRotator Upright(const FVector& D, const FVector& Ahead) { return FRotationMatrix::MakeFromZX(D, Ahead).Rotator(); }
UTexture2D* Photo(const FString& Key)
{
	static TMap<FString, TStrongObjectPtr<UTexture2D>> Got; if (const TStrongObjectPtr<UTexture2D>* P = Got.Find(Key)) return P->Get(); const FString File = FPaths::ProjectContentDir() / TEXT("Photos") / (Key + TEXT(".jpg"));
	UTexture2D* T = FPaths::FileExists(File) ? FImageUtils::ImportFileAsTexture2D(File) : nullptr; Got.Add(Key, TStrongObjectPtr<UTexture2D>(T)); return T;
}
FString PlaceKey(int32 Place) { return FString(UTF8_TO_TCHAR(hsh::PLACES[Place].key)); }
FString CardKey(hsh::Card C, bool bOpen) { return !bOpen ? TEXT("c-back") : hsh::isVehicle(C) ? FString(TEXT("c-")) + UTF8_TO_TCHAR(hsh::VEHICLE[hsh::vehicleOf(C)].key) : FString::Printf(TEXT("c-%d"), C); }
static UMaterialInterface* Base(const TCHAR* Path) { UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, Path, nullptr, LOAD_NoWarn | LOAD_Quiet); return M ? M : LoadObject<UMaterialInterface>(nullptr, TEXT("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial")); }
UMaterialInstanceDynamic* Paint(UObject* Owner, const FLinearColor& Color, float Roughness) { UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Base(TEXT("/Game/Gen/M_Paint.M_Paint")), Owner); M->SetVectorParameterValue(TEXT("Color"), Color); M->SetScalarParameterValue(TEXT("Roughness"), Roughness); return M; }
UMaterialInstanceDynamic* PhotoSkin(UObject* Owner, UTexture2D* P) { UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Base(TEXT("/Game/Gen/M_Photo.M_Photo")), Owner); if (P) M->SetTextureParameterValue(TEXT("Photo"), P); else M->SetVectorParameterValue(TEXT("Color"), Hex("#3C9EAA")); return M; }
UStaticMesh* Toy(const FString& Name) { const FString P = FString::Printf(TEXT("/Game/Toys/SM_%s.SM_%s"), *Name, *Name); return LoadObject<UStaticMesh>(nullptr, *P, nullptr, LOAD_NoWarn | LOAD_Quiet); }
UStaticMesh* Shape(const TCHAR* Name) { return LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Engine/BasicShapes/%s.%s"), Name, Name)); }
int32 FSurface::Add(const FVector& P, const FVector& Normal, const FVector2D& Uv, const FLinearColor& Color) { V.Add(P); N.Add(Normal.GetSafeNormal()); UV.Add(Uv); C.Add(Color); return V.Num() - 1; }
void FSurface::Tri(int32 A, int32 B, int32 D) { const FVector Face = FVector::CrossProduct(V[B] - V[A], V[D] - V[A]); T.Add(A); if (FVector::DotProduct(Face, N[A] + N[B] + N[D]) < 0) { T.Add(B); T.Add(D); } else { T.Add(D); T.Add(B); } }
void FSurface::Put(UProceduralMeshComponent* M, int32 Index, bool bCollide) const { M->CreateMeshSection_LinearColor(Index, V, T, N, UV, C, TArray<FProcMeshTangent>(), bCollide, false); }
}
