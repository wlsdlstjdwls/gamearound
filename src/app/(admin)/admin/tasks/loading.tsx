// 업무관리(칸반 보기) 뼈대 — 머리(제목 + 건수, 툴바), 단추 줄(왼쪽 칸반 | 일정 전환과 업무 추가, 오른쪽 보관함과 끝난 일 치우기),
// 거르기 줄, 그리고 칸 셋의 판. 실물: app/(admin)/admin/tasks/page 의 BoardView, components/admin/task-board, task-card/card.
//
// 판 모양은 task-board 를 따른다: 넓은 화면은 점선 테두리 골 셋(sm 둘, lg 셋)에 칸 머리, 흰 카드들, 맨 밑 "한 줄 추가",
// 좁은 화면은 위에 칸 이름 줄이 서고 칸은 한 번에 하나만 보인다(골 없이 카드만).
// 카드 높이는 실물대로 쌓는다: 위 여백 10 + 본문 92(CARD_BODY_HEIGHT) + 작성자 | 담당자 줄(사이 8 + 34) + 아래 여백 8 + 바닥 줄 29.
// 판은 카드 수로 높이가 정해지니 이 높이가 어긋나면 본문이 올 때 판 전체가 늘었다 줄어든다.
import { Bone, SkeletonBody } from "@/components/ui/skeleton";
import { raisedClass } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { AdminHeadSkeleton } from "@/components/admin/skeletons";

const COLUMNS = 3; // lib/admin/tasks 의 BOARD_STATUSES(할 일, 하는 중, 끝)
const CARDS_PER_COLUMN = [3, 2, 2];
/** 거르기 줄 보기 고르기 칸 수(lib/admin/task-filter 의 TASK_VIEWS: 전체, 맡긴 일, 내 일) */
const FILTER_VIEWS = 3;

function CardBone() {
  return (
    <div className={raisedClass("flex flex-col overflow-hidden")}>
      <div className="flex flex-col px-3 pt-2.5 pb-2">
        <div className="flex h-[92px] flex-col gap-2">
          <div className="flex items-center gap-2">
            <Bone className="h-[18px] flex-1" />
            <Bone className="h-[22px] w-10 rounded-[var(--radius-xs)]" />
          </div>
          <Bone className="h-3 w-full" />
          <Bone className="h-3 w-4/5" />
          <Bone className="mt-auto h-4 w-24 rounded-[var(--radius-xs)]" />
        </div>
        {/* 작성자 | 담당자 */}
        <div className="mt-2 flex h-[34px] items-center gap-4">
          <div className="flex items-center gap-2">
            <Bone className="size-4 rounded-full" />
            <div className="flex flex-col gap-1">
              <Bone className="h-3 w-9" />
              <Bone className="h-3.5 w-14" />
            </div>
          </div>
          <div className="h-7 w-px bg-line" />
          <div className="flex items-center gap-2">
            <Bone className="size-4 rounded-full" />
            <div className="flex flex-col gap-1">
              <Bone className="h-3 w-9" />
              <Bone className="h-3.5 w-14" />
            </div>
          </div>
        </div>
      </div>
      {/* 바닥 줄: 고친 때, 손잡이 */}
      <div className="mx-3 flex h-[29px] items-center justify-end gap-1 border-t border-line">
        <Bone className="h-3 w-14" />
        <Bone className="h-3 w-3" />
      </div>
    </div>
  );
}

export default function TasksLoading() {
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-24" note="w-10" />

      {/* 단추 줄 — 왼쪽 보기 전환(낮은 세그먼트 36px) + 업무 추가(40px), 오른쪽 보관함 + 끝난 일 치우기(32px) */}
      <div className="flex items-center justify-between gap-2" aria-hidden>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex gap-0.5 rounded-lg bg-surface-2 p-0.5">
            <Bone className="h-8 w-14 rounded-md" />
            <Bone className="h-8 w-14 rounded-md" />
          </div>
          <Bone className="h-10 w-[104px] rounded-[var(--radius-sm)]" />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Bone className="h-8 w-20 rounded-[var(--radius-sm)] max-sm:hidden" />
          <Bone className="h-8 w-24 rounded-[var(--radius-sm)]" />
        </div>
      </div>

      <div className="flex flex-col gap-3" aria-hidden>
        {/* 거르기 줄 — 넓은 화면은 보기 세그먼트 + 분류, 담당자 고르기 + 급한 일, 좁은 화면은 보기 고르기가 셀렉트로 바뀐다 */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-x-3">
          <div className="hidden gap-0.5 rounded-xl bg-surface-2 p-1 sm:flex">
            {Array.from({ length: FILTER_VIEWS }, (_, i) => (
              <Bone key={i} className="h-9 w-16 rounded-lg" />
            ))}
          </div>
          <Bone className="h-9 w-[108px] rounded-[var(--radius-sm)] sm:hidden" />
          <Bone className="h-9 w-[108px] rounded-[var(--radius-sm)] sm:w-[150px]" />
          <Bone className="h-9 w-[108px] rounded-[var(--radius-sm)] sm:w-[150px]" />
          <Bone className="h-[38px] w-20 rounded-xl" />
        </div>

        {/* 좁은 화면의 칸 이름 줄 */}
        <Bone className="h-11 w-full rounded-xl sm:hidden" />

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: COLUMNS }).map((_, c) => (
            <div
              key={c}
              className={cn(
                "flex min-w-0 flex-col gap-2 rounded-xl border border-dashed border-transparent bg-surface-2 sm:min-h-[140px] sm:p-2",
                "max-sm:border-0 max-sm:bg-transparent",
                // 좁은 화면은 첫 칸만 보인다 — 실물도 칸 이름 줄로 하나만 골라 보여 준다
                c > 0 && "max-sm:hidden",
              )}
            >
              <div className="hidden h-6 items-center justify-between px-1 sm:flex">
                <Bone className="h-4 w-16" />
                <Bone className="h-4 w-6 rounded-full" />
              </div>
              {Array.from({ length: CARDS_PER_COLUMN[c] }).map((_, i) => (
                <CardBone key={i} />
              ))}
              {/* 칸 맨 밑 "한 줄 추가" — 점선 단추 */}
              <div className="flex h-[38px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-dashed border-line px-2.5">
                <Bone className="h-3.5 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonBody>
  );
}
