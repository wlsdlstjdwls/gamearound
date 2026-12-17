// 댓글함 뼈대 — 좁은 폭(tight), 제목과 설명 한 줄, "새 댓글 N개" 한 줄, 댓글 줄(동그라미 + 이름 줄 + 본문 두 줄 + 말머리 딱지와 글 제목 줄 | 오른쪽 꺾쇠).
// 줄 높이는 실물(page 의 CommentRow) 글자 줄 높이에 맞춘다. 본문을 판 끝까지 닿는 막대로 그리면 로딩바처럼 읽혔다(2026-12-17 사용자).
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const SKELETON_ROWS = 5;
/** 본문 첫 줄 폭 — 줄마다 달라야 댓글처럼 읽힌다 */
const BODY_W = ["w-[86%]", "w-[72%]", "w-[92%]", "w-[64%]", "w-[80%]"] as const;

export default function LoungeCommentsLoading() {
  return (
    <SkeletonPage width="tight" gap={18}>
      <PageHeadSkeleton width="w-52" desc={1} />
      <Bone className="h-4 w-24" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
          <div key={i} className="flex gap-3.5 rounded-[var(--radius-md)] bg-surface p-4 shadow-hair">
            <Bone className="size-10 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              {/* 글쓴이, 댓글/답글, 몇 분 전 — 12.5px 한 줄 */}
              <div className="flex h-[19px] items-center gap-2">
                <Bone className="h-3 w-14" />
                <Bone className="h-3 w-8" />
                <Bone className="h-3 w-10" />
              </div>
              {/* 본문 두 줄(14.5px x 1.6) — 둘째 줄은 짧게 끊는다 */}
              <div className="flex h-[23px] items-center">
                <Bone className={`h-3.5 ${BODY_W[i % BODY_W.length]}`} />
              </div>
              <div className="flex h-[23px] items-center">
                <Bone className="h-3.5 w-2/5" />
              </div>
              {/* 말머리 딱지 + 글 제목 */}
              <div className="flex h-[19px] items-center gap-1.5">
                <Bone className="h-[18px] w-12 rounded-[var(--radius-xs)]" />
                <Bone className="h-3 w-44" />
              </div>
            </div>
            <Bone className="mt-3 size-4 shrink-0" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}
