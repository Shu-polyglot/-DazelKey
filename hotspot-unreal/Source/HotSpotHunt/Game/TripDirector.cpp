#include "TripDirector.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "CardFan.h"
#include "Engine/World.h"
#include "GameFramework/PlayerController.h"
#include "Globe.h"
#include "HAL/FileManager.h"
#include "Kismet/GameplayStatics.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Pace.h"
#include "Traveler.h"
#include "TripKit.h"

namespace pace = hsh::pace;
static FString PlaceName(int32 P) { return Kit::Say(hsh::PLACES[P].name); }
static FString Plus(int32 N) { return FString::Printf(TEXT("%s%d"), N > 0 ? TEXT("+") : N < 0 ? TEXT("−") : TEXT(""), FMath::Abs(N)); }
static const FLinearColor Gold(0.95f, 0.68f, 0.12f), Navy(0.02f, 0.09f, 0.16f), Teal(0.02f, 0.2f, 0.24f), Plum(0.13f, 0.05f, 0.2f);

ATripDirector::ATripDirector() { PrimaryActorTick.bCanEverTick = true; for (int32 I = 0; I < 4; I++) Seats[I].Chara = I; }
void ATripDirector::BeginPlay()
{
	Super::BeginPlay(); UWorld* W = GetWorld(); Globe = W->SpawnActor<AGlobe>(); Globe->Build(); Fan = W->SpawnActor<ACardFan>(); Camera = W->SpawnActor<ACameraActor>(); Camera->GetCameraComponent()->bConstrainAspectRatio = false;
	if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0)) PC->SetViewTarget(Camera); Settle();
}

/* ---- setup ---- */
void ATripDirector::SetPeople(int32 N) { People = FMath::Clamp(N, 1, 4); SetCpus(Cpus); }
void ATripDirector::SetCpus(int32 N) { Cpus = FMath::Clamp(N, hsh::cpuMin(People), hsh::cpuMax(People)); Settle(); }
FString ATripDirector::NameOf(int32 P) const { const std::vector<hsh::Setup>& S = Trip.setup(); if (P < 0 || P >= static_cast<int32>(S.size())) return FString(); const FString N(UTF8_TO_TCHAR(S[P].name.c_str())); return N.IsEmpty() ? Kit::Say(hsh::FIGURES[S[P].chara]) : N; }
void ATripDirector::StartTrip()
{
	std::vector<hsh::Setup> S; for (int32 I = 0; I < People + Cpus; I++) { hsh::Setup P; P.cpu = I >= People; if (!P.cpu) { P.chara = Seats[I].Chara; P.name = std::string(TCHAR_TO_UTF8(*Seats[I].Name.Left(12))); } S.push_back(P); }
	for (int32 I = People; I < People + Cpus; I++) for (int32 C = 0; C < 4; C++) { bool bTaken = false; for (int32 K = 0; K < I; K++) bTaken |= S[K].chara == C; if (!bTaken) { S[I].chara = C; break; } }
	std::vector<int> Old; for (int32 I : Recent()) Old.push_back(I); const std::vector<hsh::Event> E = Trip.start(S, static_cast<uint32>(FMath::Rand()) * 65537u ^ static_cast<uint32>(FPlatformTime::Cycles()), Old); if (E.empty()) return;
	Scene = EScene::Trip; Settle(); FPage P; P.Over = TEXT("HOT SPOT HUNT"); P.Title = Kit::Say(TEXT("Turn cards, see the world, take photos!"), TEXT("カードをめくって世界を巡り、写真を集めろ！")); P.Seconds = pace::Mission; Show(P); Say(pace::Orbit, [this] { LookAt = Kit::Dir(hsh::PLACES[0].lon, 25); FarAt = 2300; }); Run(E);
}
FString ATripDirector::SaveFile() const { return FPaths::ProjectSavedDir() / TEXT("trip.txt"); }
void ATripDirector::Save(bool bKeep) { if (bKeep) FFileHelper::SaveStringToFile(FString(UTF8_TO_TCHAR(Trip.save().c_str())), *SaveFile(), FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM); else IFileManager::Get().Delete(*SaveFile(), false, false, true); }
bool ATripDirector::CanResume() const { return FPaths::FileExists(SaveFile()); }
void ATripDirector::Resume() { FString T; if (!FFileHelper::LoadFileToString(T, *SaveFile()) || !Trip.load(std::string(TCHAR_TO_UTF8(*T))) || Trip.state().phase == hsh::Phase::Over) { Save(false); return; } Scene = EScene::Trip; Settle(); }
void ATripDirector::ToTitle() { Beats.Reset(); bBeat = false; bPage = false; Mini.Reset(); Queue.Reset(); Lines.Reset(); Choices.Reset(); Prompt.Reset(); Fan->Clear(); Scene = EScene::Title; Settle(); }
TArray<int32> ATripDirector::Recent() const { TArray<int32> Out; FString T; FFileHelper::LoadFileToString(T, *(FPaths::ProjectSavedDir() / TEXT("recent.txt"))); TArray<FString> P; T.ParseIntoArrayWS(P); for (const FString& S : P) { const int32 I = FCString::Atoi(*S); if (I >= 0 && I < static_cast<int32>(hsh::MINIS.size())) Out.Add(I); } return Out; }
int32 ATripDirector::Active() const { return Trip.state().players.empty() ? -1 : Trip.state().turn; }
bool ATripDirector::CpuTurn() const { return Scene == EScene::Trip && LineSeat >= 0 && Trip.setup()[LineSeat].cpu; }

/** Puts everybody and the pins where the rules say */
void ATripDirector::Settle()
{
	const bool bTitle = Scene == EScene::Title; const int32 N = bTitle ? People + Cpus : static_cast<int32>(Trip.state().players.size()); for (ATraveler* T : Figures) T->Destroy(); Figures.Reset(); Shown.Reset(); TArray<int32> Hot;
	for (int32 I = 0; I < N; I++) { ATraveler* T = GetWorld()->SpawnActor<ATraveler>(); T->Dress(bTitle ? (I < People ? Seats[I].Chara : I) : Trip.setup()[I].chara); T->Stand(bTitle ? 0 : Trip.state().players[I].pos, I, N); Figures.Add(T); if (!bTitle) Shown.Add({ Trip.state().players[I].coins, static_cast<int32>(Trip.state().players[I].photos.size()) }); }
	if (!bTitle) for (int K : Trip.state().hot) Hot.Add(K); Globe->SetHot(Hot); Globe->SetGoals({}); if (bTitle) { Look = LookAt = Kit::Dir(100, 24); Far = FarAt = 2700; }
}

/* ---- time: one beat after the other ---- */
void ATripDirector::Say(float Seconds, TFunction<void()> Begin, TFunction<bool()> Done) { Beats.Add({ Seconds, MoveTemp(Begin), MoveTemp(Done) }); }
void ATripDirector::Show(FPage P, TFunction<void()> Covered) { Say(0.f, [this, P, Covered] { Page = P; bPage = true; PageTime = 0.f; PageCovered = Covered; Prompt.Reset(); }, [this] { return !bPage; }); }
float ATripDirector::Cover() const { if (!bPage) return 0.f; const float C = Kit::Calm() ? pace::Still : pace::Close, End = FMath::Max(Page.Seconds, static_cast<float>(pace::Least)); return FMath::Clamp(FMath::Min(PageTime / C, (End - PageTime) / C), 0.f, 1.f); }
/** Everything on the page has appeared */
bool ATripDirector::PageReady() const { return bPage && PageTime >= FMath::Max(1.6f, Page.Seconds * 0.62f); }
void ATripDirector::NextPage() { if (PageReady() && Page.bHold) { Page.bHold = false; PageTime = FMath::Max(PageTime, Page.Seconds - static_cast<float>(pace::Open)); } }
void ATripDirector::Float(const FString& Text, const FLinearColor& Color) { Big = Text; BigColor = Color; BigLeft = pace::Coins; }
void ATripDirector::Frame(int32 Space, float Distance) { LookAt = Kit::Dir(Space); FarAt = Distance; }
void ATripDirector::Tick(float Delta)
{
	Super::Tick(Delta); const float Real = Delta; if (bFast && CpuTurn()) Delta *= 3; else if (!CpuTurn()) bFast = false; Clock += Real; BigLeft = FMath::Max(0.f, BigLeft - Real);
	if (bPage) { const bool bWas = Cover() >= 1.f; const float Hold = Page.Seconds - static_cast<float>(pace::Open); PageTime += Page.Seconds > 0 ? FMath::Min(Delta, Page.Seconds * Real / static_cast<float>(pace::Least)) : Delta; if (Page.bHold) PageTime = FMath::Min(PageTime, Hold); if (!bWas && PageTime >= (Kit::Calm() ? pace::Still : pace::Close) && PageCovered) { const TFunction<void()> F = MoveTemp(PageCovered); PageCovered = nullptr; F(); } if (PageTime >= Page.Seconds) bPage = false; }
	if (Scene == EScene::Count) { CountLeft -= Real; if (CountLeft <= 0) { Scene = EScene::Mini; Mini = TUniquePtr<hsh::Play>(hsh::Play::make(MiniId, [] { return FMath::Min<double>(FMath::FRand(), 0.9999999); }, Kit::Japanese()).release()); } }
	else if (Scene == EScene::Mini && Mini) { Mini->tick(FMath::Min(Real, 0.1f) * 1000.0); if (Mini->done()) { Scores[MiniSeat] = Mini->score(); Mini.Reset(); NextMini(); } }
	else if (Scene == EScene::Trip)
	{
		if (bBeat) { BeatLeft -= Delta; if (BeatLeft <= 0 && (!BeatDone || BeatDone())) bBeat = false; }
		if (!bBeat && !Beats.IsEmpty()) { FBeat B = MoveTemp(Beats[0]); Beats.RemoveAt(0); bBeat = true; BeatLeft = B.Seconds; BeatDone = MoveTemp(B.Done); if (B.Begin) B.Begin(); } else if (!bBeat && Fan->Empty() && Choices.IsEmpty() && !Trip.state().players.empty()) Ask();
	}
	/* camera: vertical angle 35 degrees, looking down on the traveler from behind the south; the world stays above the cards */
	const float T = Kit::Calm() ? 1.f : 1 - FMath::Exp(-Real * 2.6f); if (Scene == EScene::Title && !Kit::Calm()) LookAt = Kit::Dir(100 + 14 * FMath::Sin(Clock * 0.12f), 24); if (Figures.IsValidIndex(LineSeat) && Figures[LineSeat]->Moving()) LookAt = Figures[LineSeat]->Up();
	Look = FQuat::Slerp(FQuat::Identity, FQuat::FindBetweenNormals(Look, LookAt), T).RotateVector(Look).GetSafeNormal(); Far = FMath::Lerp(Far, FarAt, T); int32 VX = 9, VY = 16; if (const APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0)) PC->GetViewportSize(VX, VY);
	const float Aspect = static_cast<float>(FMath::Max(1, VX)) / FMath::Max(1, VY), Half = FMath::Tan(FMath::DegreesToRadians(17.5f)); const FVector North = FVector::VectorPlaneProject(FVector::UpVector, Look).GetSafeNormal(UE_SMALL_NUMBER, FVector::ForwardVector); const float Pitch = Scene == EScene::Title ? 0.f : FMath::DegreesToRadians(34.f), D = Far * FMath::Max(1.f, 0.9f / Aspect * 0.62f); const FVector Aim = Look * Kit::Radius * (Scene == EScene::Title ? 0.1f : 0.98f), Eye = Aim + (Look * FMath::Cos(Pitch) - North * FMath::Sin(Pitch)) * D; const FVector Ahead = (Aim - Eye).GetSafeNormal(); const FVector Down = FVector::VectorPlaneProject(-North, Ahead).GetSafeNormal() * D * Half * 0.24f;
	Camera->SetActorLocationAndRotation(Eye + Down, FRotationMatrix::MakeFromXZ(Ahead, North).Rotator()); Camera->GetCameraComponent()->SetFieldOfView(FMath::RadiansToDegrees(2 * FMath::Atan(Half * Aspect)));
}

/* ---- what happened ---- */
void ATripDirector::Run(const std::vector<hsh::Event>& Events) { Fan->Clear(); Choices.Reset(); Prompt.Reset(); for (const hsh::Event& E : Events) One(E); Say(0.f, [this] { Save(Trip.state().phase != hsh::Phase::Over); }); }
void ATripDirector::Send(const hsh::Action& A) { int32 By = Active(); if (Trip.setup()[By].cpu) for (size_t I = 0; I < Trip.setup().size(); I++) if (!Trip.setup()[I].cpu) { By = static_cast<int32>(I); break; } const std::vector<hsh::Event> E = Trip.send(By, A); if (!E.empty()) Run(E); }
/** Everything a turn has brought, on one page */
void ATripDirector::Flush() { if (Lines.IsEmpty()) return; FPage P; P.Over = Kit::Say(TEXT("RESULT"), TEXT("結果")); P.Lines = Lines; P.Seconds = pace::resultTime(Lines.Num()); P.Title = NameOf(LineSeat); P.bHold = LineSeat >= 0 && !Trip.setup()[LineSeat].cpu; Lines.Reset(); Show(P); }
void ATripDirector::One(const hsh::Event& E)
{
	using hsh::Ev; const int32 P = E.p; const FString Who = NameOf(P); FPage Pg;
	switch (E.t)
	{
	case Ev::Round: Flush(); Pg.Over = E.b ? Kit::Say(TEXT("OVERTIME"), TEXT("延長")) : FString(TEXT("ROUND")); Pg.Title = FString::Printf(TEXT("%02d"), E.a); Pg.Sub = E.b ? Kit::Say(TEXT("The first photo wins ×2"), TEXT("最初の写真は2枚ぶん")) : Kit::Say(TEXT("Mini-game!"), TEXT("ミニゲーム！")); Pg.Seconds = pace::Round; Show(Pg, [this, E] { Left = 0; LineSeat = -1; (void)E; }); break;
	case Ev::Pick: Pg.Over = Who; Pg.Title = Kit::Say(hsh::MINIS[E.a].name); Pg.Seconds = pace::Pick; Pg.Tone = Teal; Show(Pg); break;
	case Ev::MiniGame: { Pg.Over = Kit::Say(hsh::MINIS[E.a].name); Pg.Title = Kit::Say(TEXT("Coins and turn order"), TEXT("コインと順番")); for (int I : E.order) Pg.Lines.Add(FString::Printf(TEXT("%d   %s   %d   ●+%d"), E.ranks[I], *NameOf(I), E.scores[I], E.pay[I])); Pg.Seconds = pace::RoundEnd; Pg.bHold = true; Pg.Tone = Gold * 0.35f; const std::vector<int> Pay = E.pay; { TArray<int32> Old = Recent(); Old.Remove(E.a); Old.Add(E.a); FString T; for (int32 I = FMath::Max(0, Old.Num() - 30); I < Old.Num(); I++) T += FString::FromInt(Old[I]) + TEXT(" "); FFileHelper::SaveStringToFile(T, *(FPaths::ProjectSavedDir() / TEXT("recent.txt"))); } Show(Pg, [this, Pay] { for (size_t I = 0; I < Pay.size(); I++) Shown[I].Coins += Pay[I]; }); break; }
	case Ev::Turn: { Flush(); const bool bCpu = Trip.setup()[P].cpu; Pg.Over = bCpu ? TEXT("CPU") : TEXT("YOUR TURN"); Pg.Title = Who; Pg.Sub = bCpu ? FString() : Kit::Say(TEXT("Your turn"), TEXT("あなたの番")); Pg.Tone = Kit::Seat(Trip.setup()[P].chara) * 0.4f; Pg.Seconds = pace::Turn; const int32 Pos = P; Show(Pg, [this, Pos] { LineSeat = Pos; Left = 0; if (Figures.IsValidIndex(Pos)) { LookAt = Look = Figures[Pos]->Up(); FarAt = 1050; } }); break; }
	case Ev::Card: { const FString Name = hsh::isVehicle(E.b) ? Kit::Say(hsh::VEHICLE[hsh::vehicleOf(E.b)].name) : Kit::Say(TEXT("Card"), TEXT("カード")); const bool bLot = hsh::isVehicle(E.b) && hsh::VEHICLE[hsh::vehicleOf(E.b)].lotTo > 0; const int32 N = E.c, To = E.d; LastSteps = N; const FString Photo = Kit::CardKey(E.b, true); Pg.Over = Name; Pg.Title = To >= 0 ? PlaceName(To) : FString::FromInt(N); Pg.Photos = { Photo }; Pg.Seconds = bLot ? pace::Wind : pace::Card; Show(Pg, [this, N] { Left = N; FarAt = 900; }); break; }
	case Ev::Step: { const int32 A = E.a, B = E.b, L = E.c; const float T = pace::stepTime(LastSteps); Say(T, [this, P, A, B, L, T] { Left = L + 1; if (Figures.IsValidIndex(P)) Figures[P]->Go(A, B, T * 0.86f, 0.f); }, [this, P] { return !Figures.IsValidIndex(P) || !Figures[P]->Moving(); }); break; }
	case Ev::Fork: Say(0.5f, [this, A = E.a, L = E.b] { Left = L; Frame(A, 1250); }); break;
	case Ev::Land: { const hsh::Space& S = hsh::board().spaces[E.a]; Say(0.2f, [this, A = E.a] { Left = 0; Frame(A, 780); }); if (S.place < 0) break; bool bHot = false; for (int K : Trip.state().hot) bHot |= K == S.place; Pg.Over = bHot ? TEXT("HOT SPOT") : Kit::Say(TEXT("ARRIVAL"), TEXT("到着")); Pg.Title = PlaceName(S.place); Pg.Photos = { Kit::PlaceKey(S.place) }; Pg.Seconds = pace::Town; if (bHot) Pg.Tone = Gold * 0.35f; Show(Pg); break; }
	case Ev::Coins: { const int32 D = E.a; Say(0.6f, [this, P, D] { if (Shown.IsValidIndex(P)) Shown[P].Coins += D; Float(FString::Printf(TEXT("● %s"), *Plus(D)), D > 0 ? Gold : FLinearColor(0.85f, 0.15f, 0.1f)); }); Lines.Add(FString::Printf(TEXT("%s   ● %s"), *Who, *Plus(D))); break; }
	case Ev::Photo: { const int32 Pl = E.b / 3; Pg.Over = E.d ? Kit::Say(TEXT("BONUS PHOTO"), TEXT("ボーナス写真")) : Kit::Say(TEXT("PHOTO!"), TEXT("記念写真！")); Pg.Title = Kit::Say(hsh::SOUVENIRS[Pl - 1][E.b % 3]); Pg.Sub = PlaceName(Pl); Pg.Photos = { Kit::PlaceKey(Pl) }; Pg.Seconds = pace::Reveal; Pg.Tone = Gold * 0.35f; Show(Pg, [this, P] { if (Shown.IsValidIndex(P)) Shown[P].Photos++; if (Figures.IsValidIndex(P)) Figures[P]->Cheer(); }); break; }
	case Ev::Job: Lines.Add(Kit::Say(hsh::JOBS[E.a].title)); break;
	case Ev::Surprise: { const hsh::SurpriseDef& S = hsh::SURPRISES[E.a]; Pg.Over = Kit::Say(TEXT("SURPRISE"), TEXT("ハプニング")); Pg.Title = Kit::Say(S.title); Pg.Sub = Kit::Say(S.text).Replace(TEXT("{n}"), *FString::FromInt(hsh::giftOf(static_cast<int>(Trip.setup().size())))); Pg.Seconds = pace::Event; Pg.Tone = Plum; Show(Pg); Lines.Add(Pg.Title); break; }
	case Ev::DuelStart: Pg.Over = Kit::Say(TEXT("ONE AGAINST ALL"), TEXT("1対全員")); Pg.Title = Who; Pg.Sub = Kit::Say(hsh::MINIS[E.a].name); Pg.Seconds = pace::Event; Pg.Tone = Plum; Show(Pg); break;
	case Ev::Duel: { Pg.Over = Kit::Say(TEXT("ONE AGAINST ALL"), TEXT("1対全員")); Pg.Title = E.d ? Who + Kit::Say(TEXT(" wins!"), TEXT("の勝ち！")) : Kit::Say(TEXT("The others win!"), TEXT("ほかの人の勝ち！")); for (size_t I = 0; I < E.scores.size(); I++) Pg.Lines.Add(FString::Printf(TEXT("%s   %d   ●+%d"), *NameOf(I), E.scores[I], E.pay[I])); Pg.Seconds = pace::RoundEnd; Pg.bHold = true; const std::vector<int> Pay = E.pay; Show(Pg, [this, Pay] { for (size_t I = 0; I < Pay.size(); I++) Shown[I].Coins += Pay[I]; }); break; }
	case Ev::Poor: Lines.Add(Kit::Say(TEXT("Not enough coins for a photo"), TEXT("写真のコインが足りない"))); break;
	case Ev::HotSpots: { TArray<int32> K; for (int I : E.list) K.Add(I); if (E.b == static_cast<int>(hsh::Why::Taken)) { Say(0.f, [this, K] { Globe->SetHot(K); }); break; } Pg.Over = TEXT("HOT SPOTS"); Pg.Title = Kit::Say(hsh::THEMES[E.a]); for (int32 I : K) { Pg.Photos.Add(Kit::PlaceKey(I)); Pg.Lines.Add(PlaceName(I)); } Pg.Seconds = pace::Reveal; Pg.Tone = Gold * 0.35f; Show(Pg, [this, K] { Globe->SetHot(K); if (!K.IsEmpty()) Frame(K[0], 2300); }); break; }
	case Ev::Gain: Lines.Add(TEXT("＋ ") + Kit::Say(hsh::VEHICLE[hsh::vehicleOf(E.a)].name)); break;
	case Ev::Hand: Lines.Add(E.a ? Kit::Say(TEXT("Walking cards → 3"), TEXT("徒歩カード → 3")) : Kit::Say(TEXT("Walking cards → 1"), TEXT("徒歩カード → 1"))); break;
	case Ev::Ticket: Lines.Add(Kit::Say(TEXT("Next photo: free"), TEXT("次の写真は無料"))); break;
	case Ev::Swap: { const int32 Q = E.a, A = E.b, B = E.c; Say(1.8f, [this, P, Q, A, B] { if (Figures.IsValidIndex(P)) Figures[P]->Go(A, B, 1.6f, 160); if (Figures.IsValidIndex(Q)) Figures[Q]->Go(B, A, 1.6f, 220); FarAt = 2000; }); break; }
	case Ev::Ride: { const int32 A = E.b, B = E.c; Say(2.4f, [this, P, A, B] { if (Figures.IsValidIndex(P)) Figures[P]->Go(A, B, 2.2f, 180); FarAt = 1700; }); break; }
	case Ev::Win: Flush(); Pg.Over = Kit::Say(TEXT("WINNER"), TEXT("優勝")); Pg.Title = NameOf(E.list[0]); Pg.Seconds = pace::Goal; Pg.Tone = Gold * 0.4f; Show(Pg, [this, W = E.list[0]] { if (Figures.IsValidIndex(W)) { Figures[W]->Cheer(); LookAt = Look = Figures[W]->Up(); FarAt = 700; } }); Say(0.f, [this] { Scene = EScene::Results; }); break;
	case Ev::Draw: break;
	}
}

/* ---- what to do ---- */
void ATripDirector::Ask()
{
	const hsh::GameState& S = Trip.state(); if (S.phase == hsh::Phase::Over) { Scene = EScene::Results; return; } LineSeat = S.phase == hsh::Phase::Mini ? -1 : S.turn; if (S.phase == hsh::Phase::Mini || S.phase == hsh::Phase::Duel) { AskMini(); return; }
	if (Trip.cpuTurn()) { Run(Trip.cpuStep()); return; } const hsh::Player& P = S.players[S.turn]; TArray<FCardFace> F;
	switch (S.phase)
	{
	case hsh::Phase::Pick: { Prompt = Kit::Say(TEXT("Pick the mini-game"), TEXT("ミニゲームをえらぼう")); for (int32 I = 0; I < static_cast<int32>(S.offer.size()); I++) Choices.Add({ Kit::Say(hsh::MINIS[S.offer[I]].name), [this, I] { Send(hsh::Action::pick(I)); } }); break; }
	case hsh::Phase::Fork:
	{
		const std::vector<int> E = hsh::exits(S); TArray<int32> Goals; for (int K : E) { const hsh::Leads L = hsh::leadsTo(P.pos, K); const int32 Pl = hsh::board().spaces[L.id].place; Goals.Add(K); FCardFace C; C.Photo = Kit::PlaceKey(Pl); C.Small = PlaceName(Pl); C.Big = FString::FromInt(L.steps); F.Add(C); }
		Globe->SetGoals(Goals); Prompt = Kit::Say(TEXT("Which way?"), TEXT("どっちへ？")); Fan->Deal(F, true, [this, E](int32 I) { Globe->SetGoals({}); Send(hsh::Action::go(E[I])); }, [this, E](int32 I) { Globe->SetGoals({ E[I] }); }); break;
	}
	case hsh::Phase::Photo: Prompt = P.ticket ? Kit::Say(TEXT("Photo? Free"), TEXT("写真をとる？ 無料")) : Kit::Say(TEXT("Photo? ●10"), TEXT("写真をとる？ ●10")); Choices.Add({ Kit::Say(TEXT("Not now"), TEXT("やめる")), [this] { Send(hsh::Action::photo(false)); } }); Choices.Add({ Kit::Say(TEXT("Take it!"), TEXT("とる！")), [this] { Send(hsh::Action::photo(true)); }, true }); break;
	case hsh::Phase::Port:
	{
		const std::vector<int> L = hsh::linksAt(P.pos); for (int K : L) { FCardFace C; C.Photo = Kit::PlaceKey(K); C.Small = PlaceName(K); C.Big = TEXT("●5"); F.Add(C); } Prompt = Kit::Say(TEXT("Jump?"), TEXT("ジャンプする？")); Fan->Deal(F, true, [this, L](int32 I) { Send(hsh::Action::jump(L[I])); }, [this, L](int32 I) { Frame(L[I], 1600); }); Choices.Add({ Kit::Say(TEXT("Stay"), TEXT("とどまる")), [this] { Send(hsh::Action::jump(hsh::NONE)); } }); break;
	}
	case hsh::Phase::Shop: for (hsh::Vehicle V : S.goods) { FCardFace C; C.Photo = Kit::CardKey(4 + V, true); C.Big = FString::Printf(TEXT("●%d"), hsh::VEHICLE[V].price); C.Small = Kit::Say(hsh::VEHICLE[V].name); C.bGold = true; C.bUsable = hsh::VEHICLE[V].price <= P.coins; F.Add(C); } Prompt = Kit::Say(TEXT("Shop"), TEXT("お店")); Fan->Deal(F, true, [this](int32 I) { Send(hsh::Action::buy(I)); }); Choices.Add({ Kit::Say(TEXT("Leave"), TEXT("出る")), [this] { Send(hsh::Action::buy(hsh::NONE)); } }); break;
	default: AskHand(); break;
	}
}
void ATripDirector::AskHand()
{
	const hsh::GameState& S = Trip.state(); const hsh::Player& P = S.players[S.turn]; Choices.Reset(); Globe->SetGoals({}); Frame(P.pos, 1250); TArray<FCardFace> F; for (hsh::Card C : P.hand) { const bool bV = hsh::isVehicle(C); FCardFace A; A.Photo = Kit::CardKey(C, bV); A.Big = bV ? FString(UTF8_TO_TCHAR(hsh::VEHICLE[hsh::vehicleOf(C)].reach)) : FString(TEXT("1·2·3")); A.bGold = bV; A.bUsable = !(C == 4 + hsh::VPlane || C == 4 + hsh::VCoach) || !hsh::targets(S, C).empty(); F.Add(A); }
	Prompt = Kit::Say(TEXT("Play a card"), TEXT("カードをえらぼう")); if (hsh::canPhoto(S)) Choices.Add({ Kit::Say(TEXT("Photo!"), TEXT("写真！")), [this] { Send(hsh::Action::photo(true)); }, true });
	Fan->Deal(F, true, [this](int32 I) { const hsh::Card C = Trip.state().players[Trip.state().turn].hand[I]; if (C == 4 + hsh::VTaxi || C == 4 + hsh::VPlane || C == 4 + hsh::VCoach) AskGoal(I); else Send(hsh::Action::card(I)); },
		[this](int32 I) { const hsh::GameState& G = Trip.state(); const hsh::Card C = G.players[G.turn].hand[I]; TArray<int32> Goals; const auto Add = [&](int N) { for (int K : hsh::reachable(G, N)) Goals.AddUnique(K); }; if (!hsh::isVehicle(C)) { for (int N = 1; N <= 3; N++) Add(N); } else { const hsh::VehicleDef& V = hsh::VEHICLE[hsh::vehicleOf(C)]; for (int N = V.lotFrom; N && N <= V.lotTo; N++) Add(N); for (int K = 0; K < V.stepCount; K++) Add(V.steps[K]); for (int K : hsh::targets(G, C)) Goals.AddUnique(K); } Globe->SetGoals(Goals); FarAt = hsh::isVehicle(C) ? 1900 : 1250; });
}
/** Taxi, plane and coach: where to? */
void ATripDirector::AskGoal(int32 Card)
{
	const hsh::GameState& S = Trip.state(); const hsh::Card C = S.players[S.turn].hand[Card]; TArray<FCardFace> F; Choices.Reset(); Choices.Add({ Kit::Say(TEXT("Back"), TEXT("もどる")), [this] { AskHand(); } });
	if (C == 4 + hsh::VTaxi) { for (int32 N = 1; N <= 3; N++) { FCardFace A; A.Photo = FString::Printf(TEXT("c-%d"), N); A.Big = FString::FromInt(N); F.Add(A); } Prompt = Kit::Say(TEXT("How far?"), TEXT("何マス？")); Fan->Deal(F, true, [this, Card](int32 I) { Send(hsh::Action::card(Card, I + 1)); }, [this](int32 I) { TArray<int32> G; for (int K : hsh::reachable(Trip.state(), I + 1)) G.Add(K); Globe->SetGoals(G); }); return; }
	const std::vector<int> T = hsh::targets(S, C); for (int K : T) { FCardFace A; A.Photo = Kit::PlaceKey(K); A.Small = PlaceName(K); A.bGold = C == 4 + hsh::VCoach; F.Add(A); } Prompt = Kit::Say(TEXT("Where to?"), TEXT("どこへ？")); Fan->Deal(F, true, [this, Card, T](int32 I) { Send(hsh::Action::card(Card, hsh::NONE, T[I])); }, [this, T](int32 I) { Globe->SetGoals({ T[I] }); Frame(T[I], 1700); });
}
/* one device: people play one after the other, the computer's score comes from the rules */
void ATripDirector::AskMini() { MiniId = Trip.state().mini; Scores.assign(Trip.setup().size(), hsh::NONE); Queue.Reset(); for (size_t I = 0; I < Trip.setup().size(); I++) if (!Trip.setup()[I].cpu) Queue.Add(static_cast<int32>(I)); NextMini(); }
void ATripDirector::NextMini() { if (Queue.IsEmpty()) { Scene = EScene::Trip; Send(hsh::Action::mini(Scores)); return; } MiniSeat = Queue[0]; Queue.RemoveAt(0); Scene = EScene::Rule; }
void ATripDirector::PlayMini() { if (Scene == EScene::Rule) { Scene = EScene::Count; CountLeft = 3.f; } }
void ATripDirector::SkipMini() { if (Scene == EScene::Rule) { Scores[MiniSeat] = hsh::NONE; NextMini(); } }
