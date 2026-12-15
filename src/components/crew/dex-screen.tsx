"use client";
// 도감 화면(기획서 7.1). 위: 머리 판(dex-summary, 팩 열기와 모은 현황). 아래: 도감 칸(dex-board). 시트: 크게 보기, 고르는 팩, 팩 열기.
// 상태는 서버가 준 첫 값에서 시작해 액션 결과로 바로 갈아 끼운다 — 새로고침 없이 칸이 채워지고 숫자가 바뀐다.
// 누른 순간 화면이 먼저 바뀐다(규약 6장): 팩 열기는 찢을 팩이, 프로필 정하기는 표시가 먼저 서고 실패하면 되돌린다.
// 팩 열기와 크게 보기는 fitin-app 카드팩 무대(components/crew/stage)를 시트 안에 꽉 채워 띄운다 — 시트가 스크롤하지 않는다.
import { useState, useTransition } from "react";
import { openPacksAction, setCrewProfileAction, upgradeGradeAction } from "@/app/(user)/me/dex/actions";
import { useSession } from "@/components/auth/session-provider";
import { DexBoard } from "@/components/crew/dex-board";
import { DexSummary } from "@/components/crew/dex-summary";
import { UpgradePanel } from "@/components/crew/upgrade-sheet";
import { CardViewer, PackStage } from "@/components/crew/stage";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { crewCard, type CrewCard as Card, type CrewCode } from "@/lib/crew/catalog";
import { CREW_OPEN_MAX } from "@/lib/crew/constants";
import { applyResult, type Book } from "@/lib/crew/draw";
import { gradeCounts } from "@/lib/crew/goals";
import { CREW_GRADES, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import type { DexDto, OpenedCardDto } from "@/server/services/crew/dto";

/** 연 결과를 가진 카드에 얹는다 — 서버와 같은 함수(lib/crew/draw 의 applyResult)라 등급이 한 번 바뀌었다 되돌아가지 않는다 */
const merge = (book: Book, cards: readonly OpenedCardDto[]): Book => cards.reduce(applyResult, book);

function bookOf(cards: DexDto["cards"]): Book {
  const orig = new Map<string, CrewGrade>(), shiny = new Map<string, CrewGrade>();
  for (const c of cards) (c.shiny ? shiny : orig).set(c.code, c.grade);
  return { orig, shiny };
}

/** 기한 날짜. 올해가 아니면 연도를 붙인다 — 첫 방문 팩은 1년 뒤라 "12월 11일까지" 만 적으면 오늘로 읽힌다 */
function dayLabel(iso: string, today: string): string {
  const md = fill(M.dayLabel, { 월: Number(iso.slice(5, 7)), 일: Number(iso.slice(8, 10)) });
  return iso.slice(0, 4) === today.slice(0, 4) ? md : fill(M.yearLabel, { 연: iso.slice(0, 4), 날짜: md });
}

export function DexScreen({ initial }: { initial: DexDto }) {
  const toast = useToast();
  // 머리띠의 팩 배지와 프로필 원은 /api/auth/me 값이라, 여기서 바뀌면 다시 물어 맞춘다(기다리지 않는다)
  const { refresh: refreshHeader } = useSession();
  const [book, setBook] = useState<Book>(() => bookOf(initial.cards));
  const [stars, setStars] = useState(initial.stars);
  const [packs, setPacks] = useState(initial.packs);
  const [daily, setDaily] = useState(initial.dailyLeft);
  const [profile, setProfile] = useState<{ code: CrewCode | null; shiny: boolean; preferCrew: boolean }>({
    code: initial.profileCode, shiny: initial.profileShiny, preferCrew: initial.preferCrew,
  });
  const [reveal, setReveal] = useState<{ id: number; pending: number; results: OpenedCardDto[] | null } | null>(null);
  // auto: 등급 올리기 시트에서 골라 열었을 때 — 열자마자 두구두구로 올린다(fitin 교환 뒤 바로 업그레이드 연출)
  const [viewing, setViewing] = useState<{ card: Card; shiny: boolean; auto?: boolean } | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, startBusy] = useTransition();

  const counts = gradeCounts(book);
  // 관리자는 팩이 떨어져도 연다(서버 openPacks 의 unlimited 와 같은 기준)
  const openable = initial.unlimited ? CREW_OPEN_MAX : packs;

  const open = (count: number) => {
    const n = Math.min(count, openable, CREW_OPEN_MAX);
    if (n < 1) return;
    const id = Date.now();
    setReveal({ id, pending: n, results: null });
    startBusy(async () => {
      const res = await openPacksAction(n);
      if (!res.ok || res.data.length === 0) {
        setReveal(null);
        toast(res.ok ? M.noPacks : res.error);
        return;
      }
      setReveal((r) => r && r.id === id ? { ...r, results: res.data } : r);
      setBook((b) => merge(b, res.data));
      setStars((s) => s + res.data.reduce((a, c) => a + c.stars, 0));
      setPacks((p) => Math.max(0, p - res.data.length));
      void refreshHeader();
      setDaily((d) => Math.max(0, d - res.data.filter((c) => c.pack === "daily").length));
    });
  };

  /** 크게 보기의 두구두구가 이 답을 기다린다. 성공하면 true */
  const upgrade = async (code: CrewCode, shiny: boolean): Promise<boolean> => {
    const res = await upgradeGradeAction({ code, shiny });
    if (!res.ok) {
      toast(res.error);
      return false;
    }
    const { to } = res.data;
    setStars((s) => s - CREW_GRADES[to].cost);
    setBook((b) => applyResult(b, { code, grade: to, from: res.data.from, shiny, outcome: "upgrade", stars: 0 }));
    // 프로필 원 고리도 새 등급으로(머리띠는 /api/auth/me 를 다시 읽는다)
    void refreshHeader();
    return true;
  };

  const makeProfile = (code: CrewCode, shiny = false) => {
    const before = profile;
    setProfile({ code, shiny, preferCrew: true });
    startBusy(async () => {
      const res = await setCrewProfileAction({ code, preferCrew: true, shiny });
      if (!res.ok) {
        setProfile(before);
        toast(res.error);
        return;
      }
      void refreshHeader();
    });
  };

  const viewingGrade = viewing ? (viewing.shiny ? book.shiny : book.orig).get(viewing.card.code) : undefined;
  const isProfile = (code: string, shiny: boolean) => profile.code === code && profile.shiny === shiny && profile.preferCrew;

  return (
    <div className="flex flex-col gap-6">
      <DexSummary
        owned={book.orig.size}
        rare={counts.rare}
        epic={counts.epic}
        shiny={book.shiny.size}
        stars={stars}
        packs={packs}
        unlimited={initial.unlimited}
        notes={[
          daily > 0 ? fill(M.dailyLeft, { 개수: daily }) : null,
          packs > daily && initial.soonest ? fill(M.packsSoon, { 날짜: dayLabel(initial.soonest.day, initial.today), 개수: initial.soonest.count }) : null,
        ].filter((n): n is string => n !== null)}
        busy={busy}
        onOpen={open}
        onUpgrade={() => setChoosing(true)}
      />

      <DexBoard book={book} profile={profile} onOpen={(card, shiny) => setViewing({ card, shiny })} />

      <Sheet stage title={viewing?.card.name ?? M.title} open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        {viewing && viewingGrade !== undefined && (
          <CardViewer
            key={`${viewing.card.code}-${viewing.shiny}`}
            card={viewing.card}
            grade={viewingGrade}
            shiny={viewing.shiny}
            stars={stars}
            isProfile={isProfile(viewing.card.code, viewing.shiny)}
            onUpgrade={() => upgrade(viewing.card.code, viewing.shiny)}
            onSetProfile={() => makeProfile(viewing.card.code, viewing.shiny)}
            autoUpgrade={viewing.auto}
          />
        )}
      </Sheet>

      <Sheet title={M.upgradeTitle} open={choosing} onOpenChange={setChoosing}>
        <UpgradePanel
          book={book}
          stars={stars}
          onChoose={(card, shiny) => {
            setChoosing(false);
            setViewing({ card, shiny, auto: true });
          }}
        />
      </Sheet>

      <Sheet stage title={M.open} open={reveal !== null} onOpenChange={(o) => !o && reveal?.results && setReveal(null)}>
        {reveal && (
          <PackStage
            key={reveal.id}
            pending={reveal.pending}
            results={reveal.results}
            packsLeft={openable}
            isProfile={isProfile}
            onSetProfile={makeProfile}
            onAgain={open}
            onClose={() => setReveal(null)}
            onCardTap={(c) => setViewing({ card: crewCard(c.code), shiny: c.shiny })}
          />
        )}
      </Sheet>
    </div>
  );
}
