// 인디게임 허브, 성장 사다리 뼈대(2026-11-30). 각 폴더의 loading.tsx 가 경로를 보고 고른다 —
// 허브는 /indie 의 loading 경계 안이라, 고르지 않으면 모든 인디 게임 목록의 카드 격자가 대신 떴다(뼈대는 실물과 같게).
// 높이는 실물 마디의 줄 높이와 같은 상수(LADDER 의 조건, 혜택 줄 수, 허브 줄 수)를 따른다.
import { cn } from "@/lib/cn";
import { LADDER, LADDER_SCORE_ROWS } from "@/lib/indie/ladder";
import { LADDER_MESSAGES } from "@/lib/indie/ladder-messages";
import { NEWS_BOX } from "@/components/community/news-blocks/parts";
import { IndieCardSkeleton } from "@/components/indie/indie-card";
import { Bone, repeat, SkeletonPage } from "@/components/ui/skeleton";
import { NewsHeadSkeleton } from "@/components/community/home-skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";

/** 사다리 칸 수 — 입장, 인디 게임, 슈퍼루키, 명예의 전당(lib/indie/ladder 의 LADDER) */
const LADDER_CELLS = LADDER.length;

// 허브 마디 줄 수 — services/indie/hub 의 HUB_FAME_ROWS(5), HUB_ROOKIE_CARDS(3), HUB_CHALLENGER_ROWS(4), HUB_RECENT_ROWS(6).
// 이 파일은 클라이언트 loading 이 읽어 서버 서비스 모듈을 import 하지 못한다 — 값이 바뀌면 같이 바꾼다.
const HUB_STATS = 4;
/** 승급 흐름 칸 수(LADDER_MESSAGES.flow) */
const LADDER_FLOW_STEPS = LADDER_MESSAGES.flow.length;
const HUB_FAME = 5;
const HUB_ROOKIES = 3;
const HUB_CHALLENGERS = 4;
const HUB_RECENT = 6;

/** 허브 줄(hub-blocks 의 ROW): 그림(88, 460:215 비율) + 제목, 개발사 두 줄 */
const HUB_ROW = "flex min-w-0 items-center gap-3 px-4 py-3 sm:px-5";
function HubThumb() {
  return <Bone className="aspect-[460/215] w-[88px] shrink-0 rounded-[var(--radius-cover)]" />;
}
function HubTitleLines({ gap = "gap-1" }: { gap?: string }) {
  return (
    <span className={cn("flex min-w-0 flex-1 flex-col", gap)}>
      <Bone className="my-[3px] h-[15px] w-3/5" />
      <Bone className="my-[3px] h-3 w-2/5" />
    </span>
  );
}

/** 허브 흰 판(NEWS_BOX) 안 이름표 칸 — 이름표, 큰 숫자(26), 설명 한 줄 */
function HubStatTileSkeleton() {
  return (
    <li className="flex flex-col gap-1.5 px-4 py-4 sm:px-5">
      <Bone className="my-[3px] h-[13px] w-20" />
      <Bone className="h-[26px] w-14" />
      <Bone className="my-[3px] h-3 w-4/5" />
    </li>
  );
}

/**
 * 허브 뼈대 — 실물(indie/hub/page)의 순위가 찬 경우를 그린다: 머리, 숫자 칸 넷(흰 판 하나, 2열에서 4열),
 * 명예의 전당 TOP 5 줄 판, 슈퍼루키 카드 셋, 도전 중 | 최근 등록 두 판, 등록 권유 판. 2026-12-17 회색 덩어리에서 실물 조각으로 바꿨다
 */
export function IndieHubSkeleton() {
  return (
    <SkeletonPage gap={26}>
      <ScreenIntroSkeleton />
      <ul aria-hidden className={cn(NEWS_BOX, "grid grid-cols-2 overflow-hidden lg:grid-cols-4 lg:divide-x lg:divide-line-soft max-lg:[&>li:nth-child(n+3)]:border-t max-lg:[&>li:nth-child(n+3)]:border-line-soft [&>li:nth-child(even)]:border-l [&>li:nth-child(even)]:border-line-soft")}>
        {repeat(HUB_STATS, (i) => <HubStatTileSkeleton key={i} />)}
      </ul>
      <section className="flex flex-col gap-2.5">
        <NewsHeadSkeleton title="w-44" narrowNote={2} link />
        <ol aria-hidden className={cn(NEWS_BOX, "divide-y divide-line-soft")}>
          {repeat(HUB_FAME, (i) => (
            <li key={i} className={HUB_ROW}>
              <Bone className="mx-1 h-5 w-4 shrink-0" />
              <HubThumb />
              <HubTitleLines gap="gap-0.5" />
              <Bone className="h-3.5 w-12 shrink-0" />
              <Bone className="ml-auto h-3 w-6 shrink-0" />
            </li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-2.5">
        <NewsHeadSkeleton title="w-24" narrowNote={2} link />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {repeat(HUB_ROOKIES, (i) => <IndieCardSkeleton key={i} />)}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex min-w-0 flex-col gap-2.5">
          <NewsHeadSkeleton title="w-40" narrowNote={2} />
          <ul aria-hidden className={cn(NEWS_BOX, "flex-1 divide-y divide-line-soft")}>
            {repeat(HUB_CHALLENGERS, (i) => (
              <li key={i} className={HUB_ROW}>
                <HubThumb />
                <HubTitleLines />
                {/* 오른쪽 기둥(92): 백분율 + 짧은 진행 막대(실물 progressbar 와 같은 폭) */}
                <span className="flex w-[92px] shrink-0 flex-col items-end gap-1.5">
                  <Bone className="my-[3px] h-3 w-10" />
                  <Bone className="h-1.5 w-full rounded-full" />
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="flex min-w-0 flex-col gap-2.5">
          <NewsHeadSkeleton title="w-40" link />
          <ul aria-hidden className={cn(NEWS_BOX, "flex-1 divide-y divide-line-soft")}>
            {repeat(HUB_RECENT, (i) => (
              <li key={i} className={HUB_ROW}>
                <HubThumb />
                <HubTitleLines />
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <Bone className="h-5 w-12 rounded-full" />
                  <Bone className="my-[3px] h-3 w-10" />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <InvitePanelSkeleton />
    </SkeletonPage>
  );
}

/**
 * 등록 권유 판(ui/invite-panel): 옅은 판 안 흰 그림 칸, 제목과 설명, 오른쪽 단추 하나.
 * 사다리 화면의 채운 파랑 판(solid)도 기다리는 동안은 옅은 판으로 둔다 — 진한 파랑 덩어리가 먼저 뜨면 내용보다 눈에 띈다
 */
function InvitePanelSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4 rounded-[var(--radius-panel)] bg-acc-soft px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-7 sm:py-6">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
        <span className="size-11 shrink-0 rounded-xl bg-surface shadow-[var(--elev-card)] sm:size-14 sm:rounded-2xl" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <Bone className="my-[3px] h-[18px] w-48" />
          <Bone className="my-[3px] h-3.5 w-4/5" />
        </span>
      </div>
      <Bone className="h-11 w-full shrink-0 rounded-[var(--radius-sm)] sm:w-32" />
    </div>
  );
}

/** 사다리 단계 판 안 조건, 혜택 흰 칸(lounge/ladder 의 Box): 이름표 + 줄마다 표식과 글 */
function LadderBoxSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-[var(--radius-md)] bg-surface/75 px-3.5 py-3">
      <Bone className="my-[3px] h-3 w-16" />
      <span className="flex flex-col gap-1.5">
        {repeat(rows, (i) => (
          <span key={i} className="flex h-[18.5px] items-center gap-2">
            <Bone className="size-3.5 shrink-0 rounded-full" />
            <Bone className={cn("h-3", i % 2 ? "w-3/5" : "w-4/5")} />
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * 성장 사다리 뼈대 — 실물(lounge/ladder/page)과 같은 순서: 머리(단추 없음), 단계 판 넷(그림 칸, STEP, 이름, 설명 | 조건 칸 | 혜택 칸),
 * 승급 흐름 세 칸 | 점수 표 두 판, 채운 권유 판. 조건, 혜택 줄 수는 LADDER 의 값 그대로라 판 높이가 실물과 같다.
 * 2026-12-17 회색 덩어리 넷에서 실물 조각으로 바꿨다
 */
export function LadderSkeleton() {
  return (
    <SkeletonPage gap={24}>
      <ScreenIntroSkeleton action={false} />
      <ol aria-hidden className="flex flex-col gap-3">
        {LADDER.map((s) => (
          <li key={s.key} className="grid gap-4 rounded-[var(--radius-md)] bg-[var(--ladder-face)] px-4 py-4 shadow-hair sm:px-6 sm:py-5 lg:grid-cols-[260px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-5">
            <div className="flex items-center gap-3.5 lg:self-center">
              <span className="size-12 shrink-0 rounded-full bg-surface shadow-[0_0_0_1px_var(--ladder-line)]" />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Bone className="my-[3px] h-3 w-12" />
                <Bone className="my-[3px] h-[20px] w-24" />
                <Bone className="my-[2.5px] h-3 w-4/5" />
              </span>
            </div>
            <LadderBoxSkeleton rows={s.conditions.length} />
            <LadderBoxSkeleton rows={s.benefits.length} />
          </li>
        ))}
      </ol>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-2.5">
          <Bone className="my-1 h-[18px] w-32" />
          <ol aria-hidden className={cn(NEWS_BOX, "grid flex-1 divide-y divide-line-soft sm:grid-cols-3 sm:divide-x sm:divide-y-0")}>
            {repeat(LADDER_FLOW_STEPS, (i) => (
              <li key={i} className="flex flex-col items-start gap-2 px-4 py-4">
                <Bone className="h-3 w-14" />
                <span className="flex w-full flex-col gap-1">
                  <Bone className="my-[3px] h-4 w-20" />
                  <Bone className="my-[3px] h-3 w-full" />
                  <Bone className="my-[3px] h-3 w-3/5" />
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section className="flex flex-col gap-2.5">
          <Bone className="my-1 h-[18px] w-36" />
          <div aria-hidden className={cn(NEWS_BOX, "flex flex-1 flex-col justify-between gap-3 px-4 py-4 sm:px-5")}>
            <div className="divide-y divide-line-soft">
              {repeat(LADDER_SCORE_ROWS.length, (i) => (
                <div key={i} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-2 first:pt-0 last:pb-0">
                  <Bone className="my-[3px] h-3 w-12" />
                  <Bone className="my-[3px] h-3 w-4/5" />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 rounded-[var(--radius-sm)] bg-surface-2/70 px-3 py-2.5">
              <Bone className="h-3 w-full" />
              <Bone className="h-3 w-2/3" />
            </div>
          </div>
        </section>
      </div>
      <InvitePanelSkeleton />
    </SkeletonPage>
  );
}

/**
 * 성장 사다리 한 줄(strip) 자리 — 실물과 같은 맞물린 칸(.ladder-chev, 칸 면 --ladder-face)에 같은 순서의 조각:
 * 흰 동그라미 그림 칸(40) + STEP 글자 | 단계 이름(17px) + 한 줄 조건 | 큰 숫자(30px) + 이름표. 2026-12-17 회색 덩어리 넷에서 바꿨다(로딩바처럼 보였다)
 */
export function LadderStripSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <NewsHeadSkeleton title="w-32" narrowNote={4} link />
      <ol aria-hidden className="ladder-chev grid gap-2.5 sm:grid-cols-2 lg:flex lg:gap-0">
        {repeat(LADDER_CELLS, (i) => (
          <li key={i} className="relative flex min-w-0 flex-1 flex-col gap-2.5 rounded-[var(--radius-md)] bg-[var(--ladder-face)] px-4 py-4 shadow-hair">
            <span className="flex items-center justify-between gap-2">
              <span className="size-10 rounded-full bg-surface shadow-[0_0_0_1px_var(--ladder-line)]" />
              <Bone className="h-3 w-11" />
            </span>
            <span className="flex flex-col gap-0.5">
              <Bone className="my-1 h-[17px] w-24" />
              <Bone className="my-[2.5px] h-3 w-3/5" />
            </span>
            <span className="mt-auto flex flex-col pt-1">
              <Bone className="my-[3px] h-[27px] w-12" />
              <Bone className="my-[3px] h-3 w-16" />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
