// 다시 조회하는 동안의 결과 자리 — 옛 결과와 뼈대(ui/skeleton)를 같은 칸에 겹쳐 세운다.
// 결과 자리 둘(ui/nav-pending 의 PendingRegion, game-filters/optimistic 의 PendingResults)이 같이 쓴다 — 두 곳이라 뽑았다(규약 3).
//
// 왜 겹치나: 누르자마자 옛 결과를 뼈대로 바꾸면, 미리 받아 둔 주소처럼 한두 프레임에 끝나는 이동마다 뼈대가 번쩍인다.
// 그래서 옛 결과는 곧바로 흐려지기만 하고, --skeleton-delay 를 넘겨 느릴 때만 옛 결과가 걷히며 뼈대가 떠오른다(.pending-out, .skeleton-delay).
// 같은 칸(grid-area 1/1)이라 높이는 둘 중 큰 쪽이다 — 결과가 짧아도 뼈대가 아래 꼬리말을 덮지 않고, 길어도 스크롤이 튀지 않는다.
// 기다린다는 사실은 aria-busy 가 낭독기에 말한다. 뼈대는 장식이라 숨긴다.
import { Skeleton, type SkeletonKind } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

export function PendingSwap({ pending, skeleton, grid, className, children }: { pending: boolean; skeleton: SkeletonKind; grid?: string; className?: string; children: React.ReactNode }) {
  return (
    <div aria-busy={pending || undefined} className="grid">
      <div className={cn("[grid-area:1/1] min-w-0 transition-opacity duration-base", pending && "pending-out", className)}>{children}</div>
      {pending && (
        <div aria-hidden className="skeleton-delay pointer-events-none [grid-area:1/1] min-w-0 self-start">
          <Skeleton kind={skeleton} grid={grid} />
        </div>
      )}
    </div>
  );
}
