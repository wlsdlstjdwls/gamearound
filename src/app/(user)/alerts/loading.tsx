// 가격 알림 뼈대 — 실물(page.tsx)과 같은 차례: 머리(제목은 메뉴 화면이라 감춤) 설명 한 줄과 찜 할인 알림 스위치 줄,
// 숫자 판 셋(3열: 그림 원 + 이름 + 숫자), "내 알림" 칸 머리, 알림 줄(커버 + 제목과 플랫폼 칩, 지금 값, 거리 막대, 조건 줄 | 오른쪽 단추 묶음).
// 푸시 꺼짐 띠, 머리의 "푸시 설정" 단추, 알림 만들기 폼(?game=)은 조건부라 그리지 않는다 — 없을 때 빈 띠가 남는 쪽이 더 크게 튄다.
// 알림이 있을 때 모양으로 그린다(숫자 판과 목록은 알림이 하나라도 있어야 선다). 맨 아래 발송 규칙 문단은 2026-10-27 실물에서 걷혀 뼈대에서도 뺐다.
// 줄 모양 값은 components/alerts/alert-list 의 Cover, li 클래스와 같다(커버 112x60, 넓으면 136x72).
import { Bone, SectionHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const STATS = 3; // 켜 둔 알림, 지금 조건 충족, 최근 7일 보낸 알림
const SKELETON_ROWS = 4; // 줄 하나 약 100px — 첫 화면에 보이는 만큼
/** 제목 막대 폭 — 줄마다 달라야 게임 이름처럼 읽힌다 */
const TITLE_W = ["w-40", "w-28", "w-48", "w-36"] as const;

export default function AlertsLoading() {
  return (
    <SkeletonPage gap={26}>
      {/* 머리: 설명 문단과 스위치 줄은 PageHead 가 풀려(contents) 화면 간격을 사이에 두고 따로 선다 */}
      <Bone className="my-[3px] h-4 w-[330px] max-w-full" />
      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <Bone className="h-[26px] w-[46px] rounded-full" />
        <Bone className="h-4 w-28" />
        <Bone className="h-3.5 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: STATS }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-surface px-3.5 py-3.5 shadow-[var(--elev-1)] sm:flex-row sm:items-center sm:gap-3.5 sm:px-4">
            <Bone className="size-9 shrink-0 rounded-full sm:size-11" />
            <div className="flex flex-col gap-1.5">
              <Bone className="h-3 w-16" />
              <Bone className="h-[22px] w-8 sm:h-6" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3.5">
        <SectionHeadSkeleton width="w-28" />
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
            <div key={i} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-[var(--radius-md)] bg-surface px-3.5 py-3 shadow-[var(--elev-card)] sm:flex-nowrap">
              <Bone className="h-[60px] w-[112px] shrink-0 rounded-[var(--radius-inset)] sm:h-[72px] sm:w-[136px]" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <Bone className={`h-[18px] max-w-full ${TITLE_W[i % TITLE_W.length]}`} />
                  <Bone className="h-5 w-12 rounded-[5px]" />
                </div>
                <div className="flex items-center gap-2">
                  <Bone className="h-3.5 w-10" />
                  <Bone className="h-4 w-20" />
                </div>
                <Bone className="h-1.5 w-full max-w-[240px] rounded-full" />
                <Bone className="h-3 w-56 max-w-full" />
              </div>
              {/* 미리보기, 수정, 켜기 스위치, 지우기 */}
              <div className="flex w-full items-center justify-end gap-2.5 sm:w-auto">
                <Bone className="h-8 w-[72px] rounded-[9px]" />
                <Bone className="h-8 w-12 rounded-[9px]" />
                <Bone className="h-[26px] w-[46px] rounded-full" />
                <Bone className="size-9 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
