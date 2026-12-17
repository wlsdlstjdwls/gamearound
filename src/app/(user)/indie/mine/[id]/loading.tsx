// 인디 글 수정 뼈대 — 실물(page.tsx, components/indie/post-form)과 같은 차례: 좁은 폭(tight), 되돌아가기, 제목 + 오른쪽 "보기" 링크,
// 흰 판(REGISTER_PANEL_CLASS) 안 1단계 기본 정보(단계 칩 줄, 제목과 개발 두 칸, 한 줄 소개, 플랫폼과 장르 고르기 줄, 가격 줄),
// 선 아래 2단계 소개(본문 칸). 고르기 줄은 넓은 화면에서 이름표가 왼쪽 112px 칸에 선다(indie/form-chip-row).
// 그림 칸은 2단계 본문 아래라 첫 화면 밖이다 — 예전 뼈대는 그림 칸을 맨 위에 세워 실물과 차례가 달랐다(2026-12-17).
// 부모 경계(indie/mine/loading)의 관리 판이 폼 자리에 뜨지 않게 따로 둔다. 자기 글이 있어야 열리는 화면이라 코드로만 맞췄다.
import { REGISTER_PANEL_CLASS } from "@/components/indie/register/constants";
import { FieldSkeleton, TextareaSkeleton } from "@/components/ui/form-skeleton";
import { Bone, ChipsSkeleton, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { INDIE_STAGES } from "@/lib/indie/constants";

/** 고르기 줄(이름표 | 칩이나 고르기 칸) — indie/form-chip-row 의 격자 */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[112px_minmax(0,1fr)] sm:items-start sm:gap-3">
      <Bone className={cn("h-[18px] sm:mt-1.5", label)} />
      {children}
    </div>
  );
}

/** 단계 머리(indie/form-step) — 15px 굵은 제목 한 줄 */
function StepHead({ width }: { width: string }) {
  return <Bone className={cn("my-[2px] h-[18px]", width)} />;
}

/** 고르기 칸(MultiSelect, FormSelect) — 넓은 화면 최대 360 */
const SELECT = "h-[46px] w-full rounded-xl sm:max-w-[360px]";

export default function IndieEditLoading() {
  return (
    <SkeletonPage width="tight" gap={24}>
      {/* ui/back-link: 44px 누름 칸을 음수 여백으로 당겨 앉힌다 */}
      <div className="-mb-3 -ml-2 -mt-[14px] flex h-11 items-center pl-2">
        <Bone className="h-4 w-24" />
      </div>
      <PageHeadSkeleton width="w-36" action="w-12" />

      <div className={cn(REGISTER_PANEL_CLASS, "flex flex-col gap-5")}>
        <div className="flex flex-col gap-3.5">
          <StepHead width="w-20" />
          <div className="flex flex-col gap-4">
            <ChipRow label="w-16">
              <ChipsSkeleton count={INDIE_STAGES.length} />
            </ChipRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldSkeleton label="w-14" />
              <FieldSkeleton label="w-20" />
            </div>
            <FieldSkeleton label="w-20" />
            <ChipRow label="w-14">
              <Bone className={SELECT} />
            </ChipRow>
            <ChipRow label="w-14">
              <Bone className={SELECT} />
            </ChipRow>
            <ChipRow label="w-10">
              <Bone className={SELECT} />
            </ChipRow>
          </div>
        </div>
        <div className="flex flex-col gap-3.5 border-t border-line-soft pt-5">
          <StepHead width="w-16" />
          <TextareaSkeleton label="w-16" height="h-[150px]" />
        </div>
      </div>
    </SkeletonPage>
  );
}
