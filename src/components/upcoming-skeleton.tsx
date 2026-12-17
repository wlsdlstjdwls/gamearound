// 출시예정 화면(app/(public)/upcoming/page)의 결과 자리 스켈레톤 — 달, 보기, 조건, 쪽을 바꿔 다시 조회하는 동안 PendingRegion 에 선다.
//
// 보기 둘의 모양이 달라 둘을 따로 그린다(page 의 AllGames, MonthGames).
// - 전체 보기: 마디 제목(전체 보기 + 건수) 아래 카드 격자.
// - 월별 보기: 달 제목 + 건수, 날짜 머리 하나 아래 줄(UpcomingRow 의 날짜 묶음 줄) 몇 개.
//   기대작 카드 줄은 그리지 않는다 — 첫 쪽에, 그것도 기대작이 있는 달에만 서서(page 의 MonthGames) 대부분의 이동에서는 없는 칸이 끼었다(2026-12-17 실측).
// 달 고르기 띠는 결과 자리 밖이라(page) 그리지 않는다 — 누른 달 칩이 켜진 채 남아야 한다(AGENTS 6장).
// 간격, 줄 상자 높이는 실물(SectionHead, 날짜 머리, 줄 껍데기)과 같은 값이다.
import { Bone, repeat } from "@/components/ui/skeleton";
import { BoneLine, GameGridSkeleton } from "@/components/game-card-skeleton";
import { TextBone } from "@/components/skeleton-parts";
import { UPCOMING_ROW_COMPACT_COVER, UPCOMING_ROW_COMPACT_SHELL } from "@/components/upcoming-row";
import { NavPickSkeleton } from "@/components/ui/nav-pending";
import { upcomingAllHref, upcomingHref, type UpcomingFilter } from "@/lib/games/upcoming";

/** 줄 제목 글자 — upcoming-row 의 compact 제목과 같은 크기, 같은 줄 간격 */
const ROW_TITLE_TEXT = "text-[14.5px] font-semibold leading-snug sm:text-[16px]";

/** 날짜 묶음 하나에 세울 줄 수 — 첫 화면에 닿는 만큼 */
const ROWS_COUNT = 6;

/** SectionHead 한 줄. section 은 21px(넓은 화면 25px), sub 는 17px(18px) 굵은 제목 + 13px 회색 건수 */
function HeadSkeleton({ size, note = true }: { size: "section" | "sub"; note?: boolean }) {
  return (
    <div aria-hidden className="flex items-center gap-x-2.5">
      {size === "section" ? (
        <BoneLine box="h-8 sm:h-[38px]" bone="h-[21px] w-28 sm:h-6 sm:w-32" />
      ) : (
        <BoneLine box="h-[26px] sm:h-[27px]" bone="h-[17px] w-24 sm:h-[18px]" />
      )}
      {note && <Bone className="h-3 w-12" />}
    </div>
  );
}

/** UpcomingRow 의 날짜 묶음 줄(showDate={false}): 그림 | 제목, 장르 | 출시 알림 단추 */
function RowSkeleton() {
  return (
    <div className={UPCOMING_ROW_COMPACT_SHELL}>
      <span className={UPCOMING_ROW_COMPACT_COVER}>
        <Bone className="absolute inset-0 rounded-none" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {/* 제목: 실물과 같은 글자(14.5px, 넓은 화면 16px, leading-snug)로 줄 상자를 세운다. 좁은 화면은 글자 칸이 좁아 실물 제목이 대개 두 줄로 꺾인다(2026-12-17 390 실측) */}
        <span className="flex flex-col">
          <TextBone text={ROW_TITLE_TEXT} bone="h-[14px] w-4/5 sm:h-4 sm:w-3/5" />
          <TextBone text={ROW_TITLE_TEXT} bone="h-[14px] w-1/2" className="sm:hidden" />
        </span>
        {/* 장르 | 기기: 12.5px */}
        <TextBone text="text-[12.5px]" bone="h-3 w-2/5" />
      </div>
      {/* 출시 알림 단추(wish-heart 의 release, sm: h-8 알약) */}
      <Bone className="h-8 w-[84px] shrink-0 rounded-full" />
    </div>
  );
}

export function UpcomingSkeleton({ all }: { all: boolean }) {
  if (all) {
    return (
      <div aria-hidden className="flex flex-col gap-5">
        <div className="flex flex-col gap-4">
          <HeadSkeleton size="section" />
          <GameGridSkeleton />
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden className="flex flex-col gap-5">
      <div className="flex flex-col gap-4">
        <HeadSkeleton size="section" />
        <div className="flex flex-col gap-2">
          {/* 날짜 머리(14px 굵은 글자, px-1) */}
          <BoneLine box="h-[21px]" bone="h-[14px] w-20" className="px-1" />
          <div className="flex flex-col gap-2">
            {repeat(ROWS_COUNT, (i) => (
              <RowSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 결과 자리에 넘기는 스켈레톤. "전체 보기 | 월별 보기" 를 누른 동안은 가는 보기의 모양을 세운다(ui/nav-pending 의 NavPickSkeleton).
 * 그 밖의 이동(달, 쪽, 조건)은 지금 보기의 모양이다
 */
export function UpcomingPendingSkeleton({ all, filter }: { all: boolean; filter: UpcomingFilter }) {
  return (
    <NavPickSkeleton
      group="upcoming-view"
      picks={[{ href: upcomingAllHref(1, filter), skeleton: <UpcomingSkeleton all /> }, { href: upcomingHref({ monthView: true }, filter), skeleton: <UpcomingSkeleton all={false} /> }]}
    >
      <UpcomingSkeleton all={all} />
    </NavPickSkeleton>
  );
}
