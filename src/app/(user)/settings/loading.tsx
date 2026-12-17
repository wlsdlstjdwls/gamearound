// 설정 뼈대 — 실물(page.tsx)과 같은 차례: 제목(메뉴 화면이라 감춤), 넓은 화면 2열(왼쪽 300 프로필 판 | 오른쪽 판 기둥).
// 프로필 판: 동그라미 56 + 이름과 이메일, 가입일 한 줄(위아래 헤어라인), 로그아웃 단추.
// 오른쪽 판: 개인화(마디 제목, 설명, "지금 답하기"), 푸시 알림(마디 제목, 굵은 선 아래 스위치 줄, 회색 기기 칸, 찜 할인 알림과 주간 맞춤 소식 회색 칸),
// 테마(실물이 켤 때만). 좁은 화면은 한 줄로 쌓인다.
// 개인화는 답하기 전 모양으로 그린다 — 가입한 사람은 모두 거기서 시작한다.
// 2026-12-17: 예전 뼈대는 좁은 폭(tight) 한 줄 마디 넷(계정 이름표/값 넷)이라 판 두 기둥으로 바뀐 지금 실물과 통째로 달랐다.
import { THEME_SWITCH_ON } from "@/lib/theme";
import { Bone, ChipsSkeleton, SectionHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

/** 오른쪽 판 한 장 — page 의 CARD 와 같은 면과 여백 */
const CARD = "flex flex-col gap-3.5 rounded-[var(--radius-panel)] bg-surface p-5 shadow-[var(--elev-card)] sm:p-6";
const THEME_CHOICES = 3; // 시스템, 밝게, 어둡게

/** 회색 칸(ui/setting-switch 의 inset) — 이름, 상태 한 줄 | 오른쪽 스위치 */
function SwitchInset({ extra = false, className }: { extra?: boolean; className?: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-xl bg-surface-2 px-4 py-3.5 ${className ?? ""}`}>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Bone className="h-4 w-28" />
        <Bone className="h-3 w-64 max-w-full" />
        {/* 주간 맞춤 소식의 "이번 주 맞춤 소식 보기" 링크(44px 줄) */}
        {extra && <Bone className="my-[14px] h-4 w-32" />}
      </div>
      <Bone className="h-[26px] w-[46px] shrink-0 rounded-full" />
    </div>
  );
}

export default function SettingsLoading() {
  return (
    <SkeletonPage gap={20}>
      <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 rounded-[var(--radius-panel)] bg-surface p-5 shadow-[var(--elev-card)]">
          <div className="flex items-center gap-3.5">
            <Bone className="size-14 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Bone className="h-5 w-28" />
              <Bone className="h-3.5 w-40 max-w-full" />
            </div>
          </div>
          <div className="flex justify-between gap-4 border-y border-line-soft py-3">
            <Bone className="h-3.5 w-10" />
            <Bone className="h-3.5 w-32" />
          </div>
          <Bone className="h-9 w-full rounded-[9px]" />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className={CARD}>
            <SectionHeadSkeleton size="sub" width="w-16" />
            <Bone className="my-[3px] h-3.5 w-[420px] max-w-full" />
            <Bone className="h-9 w-[94px] rounded-[9px]" />
          </div>
          <div className={CARD}>
            <SectionHeadSkeleton size="sub" width="w-20" />
            <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-line-strong py-4">
              <div className="flex flex-col gap-1.5">
                <Bone className="h-[18px] w-44" />
                <Bone className="h-3 w-64 max-w-full" />
              </div>
              <Bone className="h-[26px] w-[46px] rounded-full" />
            </div>
            <div className="flex flex-col gap-2 rounded-xl bg-surface-2 px-4 py-3.5">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-3 w-64 max-w-full" />
            </div>
            <SwitchInset className="mt-0.5" />
            <SwitchInset extra />
          </div>
          {/* 테마 칸은 실물이 끌 때 뼈대도 걷는다(lib/theme 의 THEME_SWITCH_ON) */}
          {THEME_SWITCH_ON && (
            <div className={CARD}>
              <SectionHeadSkeleton size="sub" width="w-12" />
              <ChipsSkeleton count={THEME_CHOICES} className="border-t border-line-strong pt-4" />
            </div>
          )}
        </div>
      </div>
    </SkeletonPage>
  );
}
