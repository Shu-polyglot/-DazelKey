#pragma once
#include "CoreMinimal.h"
#include "Fonts/SlateFontInfo.h"
#include "Play.h"
#include "Styling/SlateBrush.h"
#include "Widgets/SLeafWidget.h"

class ATripDirector;

/** Everything flat, painted in one place: a few numbers, one prompt, big buttons, full pages and the mini-games. What is not touched here goes to the cards behind it. */
class STripScreen : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(STripScreen) {} SLATE_ARGUMENT(ATripDirector*, Director) SLATE_END_ARGS()
	void Construct(const FArguments& Args); virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(390, 844); }
	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& Geo, const FSlateRect& Cull, FSlateWindowElementList& Out, int32 Layer, const FWidgetStyle& Style, bool bEnabled) const override;
	virtual FReply OnMouseButtonDown(const FGeometry& Geo, const FPointerEvent& E) override; virtual FReply OnMouseMove(const FGeometry& Geo, const FPointerEvent& E) override; virtual FReply OnMouseButtonUp(const FGeometry& Geo, const FPointerEvent& E) override;
private:
	struct FHit { FSlateRect Box; TFunction<void()> Do; }; struct FCtx { const FGeometry* Geo; FSlateWindowElementList* Out; int32 Layer; float W, H, S; };
	TWeakObjectPtr<ATripDirector> Director; mutable TArray<FHit> Hits; mutable FSlateRect Arena, Rail; mutable TMap<int32, TSharedPtr<FSlateBrush>> Rounds; mutable TMap<FString, TSharedPtr<FSlateBrush>> Pictures; int32 Pressed = -1; bool bArena = false, bRail = false, bHold = false;
	void Box(FCtx& C, float X, float Y, float W, float H, const FLinearColor& Color, float R = 0.f) const; void Picture(FCtx& C, const FString& Key, float X, float Y, float W, float H, float Alpha = 1.f) const; FVector2D Measure(const FString& T, float Size) const; /** Align 0 left, 0.5 middle, 1 right */ void Write(FCtx& C, const FString& T, float X, float Y, float Size, const FLinearColor& Color, float Align = 0.5f) const; float Wrap(FCtx& C, const FString& T, float Y, float Width, float Size, const FLinearColor& Color) const; void Button(FCtx& C, const FString& T, float X, float Y, float W, float H, const FLinearColor& Color, TFunction<void()> Do, bool bUsable = true, float Size = 17.f) const; void Line(FCtx& C, const TArray<FVector2D>& P, const FLinearColor& Color, float Width) const;
	void PaintTitle(FCtx& C, ATripDirector& D) const; void PaintTrip(FCtx& C, ATripDirector& D) const; void PaintPage(FCtx& C, ATripDirector& D) const; void PaintRule(FCtx& C, ATripDirector& D) const; void PaintMini(FCtx& C, ATripDirector& D) const; void PaintResults(FCtx& C, ATripDirector& D) const; void Flag(FCtx& C, int32 I, float X, float Y, float W, float H) const;
	bool Touch(const FGeometry& Geo, const FVector2D& Screen, hsh::Play::Touch T);
};
