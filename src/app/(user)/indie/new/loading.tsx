// 내 게임 등록 뼈대 — 실물(page.tsx, indie/register/register-flow)과 같은 차례:
// 화면 소개(작은 이름표, 큰 제목, 설명), 단계 알약 셋(1 게임 찾기, 2 내 게임 확인, 3 소개 보완하고 제출) 아래 헤어라인,
// 넓은 화면 2열 — 왼쪽: 스토어 주소 판(제목, 도움말, 주소 칸 + 불러오기, 선 아래 개발 단계 칩, 직접 입력 줄), 내 게임 확인 판(제목, 설명, 회색 안내 칸, 단추),
// 오른쪽(340): 승인 후 미리보기 판(제목, 표지, 이름과 딱지, 정보 두 줄), 등록하면 받는 것 판(제목, 체크 줄 넷).
// 3단계 폼은 첫 화면 밖이라 그리지 않는다. 좁은 화면은 한 줄로 쌓인다.
// 2026-12-17: 예전 뼈대는 번호 단계 폼 한 판 + 브랜드색 띠를 두른 "내가 올린 게임" 판이었다 — 등록 흐름이 셋으로 갈린 지금 실물과 통째로 달랐다.
import { NEWS_BOX } from "@/components/community/news-blocks";
import { Bone, ChipsSkeleton, SkeletonPage } from "@/components/ui/skeleton";
import { ScreenIntroSkeleton } from "@/components/ui/screen-intro";
import { cn } from "@/lib/cn";
import { INDIE_STAGES } from "@/lib/indie/constants";

/** 단계 알약 폭(낱말 길이 순) — register-flow 의 탭 셋 */
const STEP_TABS = ["w-[104px]", "w-[120px]", "w-[156px]"] as const;
/** 등록하면 받는 것 줄 수(LADDER_MESSAGES.regItems) */
const BENEFITS = 4;
/** 등록 화면의 흰 판 — NEWS_BOX 면에 판 여백(indie/register 의 find-panel, confirm-panel 과 같다) */
const PANEL = cn(NEWS_BOX, "flex flex-col gap-3 p-4 sm:p-5");
/** 오른쪽 기둥 판(page 의 등록 혜택, register-flow 의 미리보기) */
const ASIDE = "flex flex-col gap-2.5 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair";

export default function IndieNewLoading() {
  return (
    <SkeletonPage gap={20}>
      <ScreenIntroSkeleton action={false} />
      <div className="flex flex-col gap-5">
        <div className="flex gap-1.5 border-b border-line-soft py-2">
          {STEP_TABS.map((w) => (
            <Bone key={w} className={`h-9 shrink-0 rounded-full ${w}`} />
          ))}
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-6">
            <div className={PANEL}>
              <Bone className="h-5 w-24" />
              <Bone className="h-3.5 w-[420px] max-w-full" />
              <div className="flex gap-2">
                <Bone className="h-[46px] flex-1 rounded-xl" />
                <Bone className="h-[46px] w-[86px] rounded-xl" />
              </div>
              <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
                <Bone className="h-4 w-16" />
                <ChipsSkeleton count={INDIE_STAGES.length} />
              </div>
              <Bone className="h-3.5 w-48" />
            </div>
            <div className={PANEL}>
              <div className="flex flex-col gap-1">
                <Bone className="h-5 w-36" />
                <Bone className="h-3.5 w-80 max-w-full" />
              </div>
              <Bone className="h-[66px] rounded-[var(--radius-md)]" />
              <Bone className="h-8 w-[132px] rounded-xl" />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className={ASIDE}>
              <Bone className="h-5 w-40" />
              <div className="overflow-hidden rounded-[var(--radius-md)] bg-surface-2/70">
                <Bone className="aspect-[460/215] w-full rounded-none" />
                <div className="flex flex-col gap-1.5 p-3">
                  <div className="flex items-center gap-1.5">
                    <Bone className="h-[18px] w-24" />
                    <Bone className="h-5 w-9 rounded-md" />
                    <Bone className="h-5 w-9 rounded-md" />
                  </div>
                  <Bone className="h-3 w-36" />
                  <Bone className="h-3 w-52" />
                </div>
              </div>
            </div>
            <div className={ASIDE}>
              <Bone className="h-5 w-36" />
              <div className="flex flex-col gap-2.5">
                {Array.from({ length: BENEFITS }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Bone className="size-3.5 shrink-0" />
                    <Bone className={`h-3.5 ${i % 2 === 0 ? "w-48" : "w-40"}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SkeletonPage>
  );
}
