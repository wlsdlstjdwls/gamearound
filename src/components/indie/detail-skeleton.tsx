// 인디 상세 뼈대 — 실물(components/indie/detail-hero, 2026-11-18 시안 D 개편)과 같은 자리.
//   화면 끝까지 찬 배너(BANNER_H), 배너에 겹친 정보 카드(HERO_CARD: 왼쪽 제목, 소개, 게임 정보 격자 /
//   오른쪽 플레이하기, 찜하기, 소식 받기, 신고), 같은 흰 판 안에 구매 마디와 소개 마디가 선으로 이어진다.
// 화면의 loading 과 인디 loading(바깥에서 바로 들어올 때 먼저 서는 경계)이 같이 쓴다.
// 2026-11-18 사용자 "스켈레톤도 바뀐 UI 로 적용이 안 되어 있네": 옛 뼈대는 어두운 판 + 오른쪽 320px 정보 기둥이라 실물과 달랐다.
// 이번 달 1~3위 금속 띠는 순위를 아는 서버 응답 뒤에만 서므로 뼈대에 두지 않는다 — 대부분의 게임에는 없다.
// 2026-12-17 실물에 다시 맞췄다: 플랫폼 알약 줄(12-03 걷음)과 맨 위 되돌아가기 막대(경로 줄은 레이아웃이 그대로 둔다)를 뺐다 —
//   그 둘 때문에 뼈대의 배너가 실물보다 60px 아래에서 시작했다. 행동 상자 아래 "신고" 글자 링크를 더했다.
import { BANNER_H, HERO_CARD, HERO_HEAD, HERO_PAD } from "@/components/indie/detail-hero";
import { Bone, SectionHeadSkeleton, SkeletonPage, TextLinesSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { INDIE_PLATFORMS } from "@/lib/indie/constants";

/** 게임 정보 격자 칸 수(제작자, 플랫폼, 장르, 등록일 — 출시는 글에 따라 없다) */
const FACT_CELLS = 4;
/** 구매 마디 스토어 칸 수 — 실물은 플랫폼마다 한 칸씩 늘 세우고 없는 곳은 "준비 중" 으로 둔다(components/indie/store-buttons) */
const BUY_TILES = INDIE_PLATFORMS.length;

export function IndieDetailSkeleton() {
  return (
    <SkeletonPage pad="detail" gap={24}>
      <section className="relative">
        <Bone className={cn("full-bleed rounded-none", BANNER_H)} />
        {/* 머리와 본문이 흰 판 하나다(실물과 같다, 2026-11-18) */}
        <div className={HERO_CARD}>
          <div className={cn(HERO_HEAD, HERO_PAD)}>
            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Bone className="h-[32px] w-3/5 sm:h-[41px]" />
                <Bone className="h-5 w-4/5" />
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line-soft pt-4 sm:grid-cols-3">
                {Array.from({ length: FACT_CELLS }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <Bone className="h-3 w-12" />
                    <Bone className="h-4 w-24" />
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-3 lg:border-l lg:border-line-soft lg:pl-10">
              {/* 휴대폰은 플레이하기가 꽉 찬 폭이다(detail-hero 의 PLAY, 2026-11-20) */}
              <Bone className="h-14 w-40 rounded-[var(--radius-md)] max-sm:w-full lg:w-full" />
              <Bone className="h-11 w-full rounded-xl" />
              <Bone className="h-11 w-full rounded-xl" />
              {/* 신고 — 오른쪽 끝 작은 글자 링크 */}
              <Bone className="ml-auto h-3.5 w-10" />
            </div>
          </div>
          <div className={cn("flex flex-col gap-4", HERO_PAD)}>
            <SectionHeadSkeleton width="w-44" />
            <div className="grid gap-2.5 sm:grid-cols-2">
              {Array.from({ length: BUY_TILES }).map((_, i) => (
                // 스토어 칸(store-buttons 의 TILE): 테두리 판 안 동그라미(36) + 스토어 이름 | 오른쪽 "열기" 또는 "준비 중"
                <div key={i} className="flex min-h-[var(--touch-target)] items-center gap-3 rounded-[var(--radius-md)] border border-line px-4 py-3">
                  <Bone className="size-9 shrink-0 rounded-full" />
                  <Bone className="h-4 w-24" />
                  <Bone className="ml-auto h-3 w-10" />
                </div>
              ))}
            </div>
          </div>
          <div className={cn("flex flex-col gap-3", HERO_PAD)}>
            <SectionHeadSkeleton width="w-16" />
            <TextLinesSkeleton lines={5} className="gap-3" />
          </div>
        </div>
      </section>
    </SkeletonPage>
  );
}
