// 게시판 홈(S-10) 뼈대와, 라운지 홈 뼈대(lounge/home-skeleton)가 같이 쓰는 소식 블록 조각(블록 머리, 급상승 줄, 오른쪽 패널).
// 두 홈이 같은 소식 블록(news-blocks)을 쓰니 그 조각의 뼈대도 한 벌이다 — 줄 격자, 판 클래스는 실물(news-blocks)과 같은 값이다.
// 순서(게시판 홈, 2026-12-17 실물 재측): 머리(제목, 설명, 글쓰기) | 게시판 둘러보기 카드 셋 | 왼쪽 급상승 넷, 오른쪽 새 홍보 패널(360) | 각주.
// 걷은 것(같은 날): 댓글 기다리는 글 여섯 줄 — 실물은 기다리는 글이 없으면 블록째 접고(news-blocks 의 WaitingBlock), 있어도 오른쪽 패널이
//   화면 길이를 정해 첫 화면에 안 닿는다. 뼈대에만 여섯 줄이 서면 실물이 올 때 아래가 통째로 사라졌다.
// 글자 줄마다 긴 막대를 깔지 않는다(2026-12-17 사용자 "로딩바처럼 보인다") — 그림 칸, 순위, 짧은 제목, 알약처럼 덩어리를 본뜬다.
import { NEWS_BOX } from "@/components/community/news-blocks/parts";
import { cn } from "@/lib/cn";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";

/** 급상승 줄 수 — 실물 RISING_LIMIT 과 같다(lib/community/constants) */
const RISING_ROWS = 4;
/** 새 홍보 패널 줄 수 — 실물은 최대 다섯, 흔히 넷이 찬다(2026-12-17 실측) */
const PROMO_ROWS = 4;

const TITLE_WIDTHS = ["w-3/5", "w-1/2", "w-2/3", "w-2/5"];

/**
 * 블록 머리(news-blocks 의 NewsHead) — 제목 17px(줄 25.5), 한 줄 설명 13px(줄 19.5), 오른쪽 밑줄 링크.
 * narrowNote: 좁은 화면에서 설명이 꺾이는 줄 수(실물은 flex-wrap 으로 제목 옆에서 여러 줄이 된다). 0 이면 설명이 없다
 */
export function NewsHeadSkeleton({ title, narrowNote = 0, note = narrowNote > 0, link = false }: { title: string; narrowNote?: number; note?: boolean; link?: boolean }) {
  return (
    <div aria-hidden className="flex items-start gap-x-2.5">
      <Bone className={cn("my-1 h-[18px] shrink-0", title)} />
      {note && (
        <span className="flex min-w-0 flex-1 flex-col pt-[3px] sm:flex-none">
          <span className="flex h-[19.5px] items-center">
            <Bone className="h-3 w-full sm:w-52" />
          </span>
          {repeat(Math.max(narrowNote - 1, 0), (i) => (
            <span key={i} className="flex h-[19.5px] items-center sm:hidden">
              <Bone className="h-3 w-4/5" />
            </span>
          ))}
        </span>
      )}
      {link && <Bone className="ml-auto mt-[7px] h-3.5 w-20 shrink-0" />}
    </div>
  );
}

/**
 * 급상승 줄 판(news-blocks 의 RisingRows). 넓은 폭은 순위 | 그림(88) | 딱지 줄, 제목, 작성자 | 반응 기둥(실측 줄 104),
 * 좁은 폭은 순위 | 제목(첫 줄 말고는 두 줄로 잡는다) | 회색 두 줄이다.
 */
export function RisingRowsSkeleton() {
  return (
    <div aria-hidden className={cn(NEWS_BOX, "divide-y divide-line-soft")}>
      {repeat(RISING_ROWS, (i) => (
        <div key={i} className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-x-3 px-4 py-4 sm:grid-cols-[40px_88px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-3.5 sm:px-5 sm:py-3.5">
          <Bone className="my-0.5 h-6 w-4 justify-self-center sm:w-5" />
          <Bone className="hidden aspect-[460/215] w-[88px] rounded-[var(--radius-xs)] sm:block" />
          <div className="flex min-w-0 flex-col gap-1">
            <Bone className={cn("my-[3px] h-4 max-sm:mb-[5px]", TITLE_WIDTHS[i % TITLE_WIDTHS.length])} />
            {i % 2 === 0 && <Bone className="mb-[5px] mt-[3px] h-4 w-2/5 sm:hidden" />}
            <Bone className="my-[3px] h-3 w-44 sm:-order-1" />
            <Bone className="my-[3px] h-3 w-28" />
          </div>
          <div className="hidden flex-col items-end gap-0.5 sm:flex">
            <Bone className="my-[3.5px] h-3 w-8" />
            <Bone className="my-[3.5px] h-3 w-10" />
            <Bone className="my-[3.5px] h-3 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** 오른쪽 패널 한 줄(news-blocks 의 SideRow) — 글자 칸(48/52), 제목과 딱지, 작성자 줄, 오른쪽 "보기" 알약 */
export function SideRowSkeleton() {
  return (
    <div aria-hidden className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 rounded-[var(--radius-inset)] bg-surface-4 p-3 sm:grid-cols-[52px_minmax(0,1fr)_auto]">
      <Bone className="size-12 rounded-[10px] sm:size-[52px]" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <Bone className="my-[3px] h-4 w-4/5" />
        <Bone className="h-[18px] w-20 rounded-[var(--radius-xs)]" />
        <Bone className="my-[3px] h-3 w-3/5" />
      </div>
      <Bone className="h-[26px] w-12 rounded-full" />
    </div>
  );
}

/** 게시판 둘러보기(board-picker) — 머리 줄(이름 + 오늘 글 수, 오른쪽 "전체 글 보기") + 가로 카드(그림 칸 44, 이름과 최근 글, 꺾쇠 동그라미) */
function BoardPickerSkeleton({ boards }: { boards: number }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <Bone className="my-1 h-4 w-24" />
          <Bone className="h-3 w-14" />
        </span>
        <Bone className="h-3.5 w-20" />
      </div>
      <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-2.5", boards === 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}>
        {repeat(boards, (i) => (
          <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] bg-surface py-3 pl-3 pr-3.5 shadow-[var(--elev-card)]">
            <Bone className="size-11 shrink-0 rounded-xl" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-center gap-1.5">
                <Bone className="my-[3.5px] h-4 w-10" />
                <Bone className="h-3 w-10" />
              </span>
              <Bone className="my-[3px] h-3.5 w-4/5" />
            </div>
            <span className="size-8 shrink-0 rounded-full bg-surface-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** boards: 둘러보기 카드 수. side: 오른쪽 패널 폭 클래스 */
export function CommunityHomeSkeleton({ boards, side }: { boards: number; side: string }) {
  return (
    <SkeletonPage gap={24}>
      {/* 머리(PageHead): 제목 + 글쓰기 단추(md, 44) | 설명 한 줄 */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-4">
          <Bone className="h-[30px] w-36 sm:h-[37px]" />
          <Bone className="h-11 w-[90px] rounded-[var(--radius-sm)]" />
        </div>
        <span className="flex h-[21px] items-center">
          <Bone className="h-3.5 w-[340px] max-w-full" />
        </span>
      </div>

      <BoardPickerSkeleton boards={boards} />

      <div className={cn("grid items-start gap-6", side)}>
        <div className="flex min-w-0 flex-col gap-2.5">
          <NewsHeadSkeleton title="w-24" narrowNote={2} link />
          <RisingRowsSkeleton />
        </div>

        {/* 새 홍보(SidePanel): 줄 넷 + 판 아래 안내(제목, 두 줄, 링크) */}
        <div className="flex flex-col gap-2.5">
          <NewsHeadSkeleton title="w-28" link />
          <div className={cn(NEWS_BOX, "flex flex-col gap-2.5 p-3.5")}>
            {repeat(PROMO_ROWS, (i) => (
              <SideRowSkeleton key={i} />
            ))}
            <div className="mt-1 flex flex-col gap-1.5 border-t border-line-soft px-1.5 pb-1 pt-4">
              <Bone className="my-1 h-3.5 w-40" />
              <Bone className="my-[5px] h-3 w-full" />
              <Bone className="my-[5px] h-3 w-1/3" />
              <Bone className="my-1 h-3.5 w-16" />
            </div>
          </div>
        </div>
      </div>
      {/* 각주(12px) — 좁은 화면은 두 줄로 꺾인다 */}
      <div className="flex flex-col">
        <span className="flex h-[18px] items-center">
          <Bone className="h-3 w-full sm:w-96" />
        </span>
        <span className="flex h-[18px] items-center sm:hidden">
          <Bone className="h-3 w-1/4" />
        </span>
      </div>
    </SkeletonPage>
  );
}
