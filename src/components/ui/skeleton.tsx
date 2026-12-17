// 다시 조회하는 동안 결과 자리에 서는 뼈대(스켈레톤). 서버 컴포넌트도 쓰는 그림이라 상태가 없다.
//
// 2026-12-17 사용자: 머리띠 아래 진행 띠를 걷은 뒤 "로딩바나 스켈레톤은 필요하거든", 다시 조회 중 표시로 스켈레톤을 골랐다.
// 2026-12-15 에 화면 뼈대를 걷은 이유는 "멈춘 것처럼 보여" 였다 — 그때 뼈대는 지연 동안 빈 화면이었고 움직임이 약했다.
// 그래서 여기 뼈대는 늘 반짝이고(.skeleton 의 shimmer), 옛 목록과 같은 칸에 겹쳐 서서(ui/nav-pending 의 PendingRegion)
// 지연(--skeleton-delay) 동안에는 옛 목록이 흐려진 채 남는다 — 빈 화면이 끼지 않는다.
//
// 모양은 세 가지만 둔다. 결과 자리의 실물을 화면마다 흉내 내면 실물이 바뀔 때마다 둘을 같이 손봐야 한다 —
// 게임 카드 격자인지, 다른 카드 격자인지, 줄 목록인지만 맞으면 "무엇이 올지" 는 읽힌다.
import { cn } from "@/lib/cn";
import { HOME_GRID_CLASS } from "@/lib/games/grid";

export type SkeletonKind = "game" | "card" | "list";

/** 개수 — 한 화면 높이를 채울 만큼. 넘치면 결과가 오기 전 스크롤만 길어진다 */
const COUNT: Record<SkeletonKind, number> = { game: 8, card: 6, list: 6 };

function Bar({ className }: { className?: string }) {
  return <span className={cn("skeleton block rounded-[4px]", className)} />;
}

/** grid: 게임 카드 격자의 열 클래스를 바꿀 때 */
export function Skeleton({ kind, grid }: { kind: SkeletonKind; grid?: string }) {
  const n = Array.from({ length: COUNT[kind] }, (_, i) => i);
  if (kind === "game") {
    // 게임 카드(components/game-card)와 같은 꼴: 가로 커버(460/215) 아래 제목, 장르, 값 세 줄. 격자는 홈, 목록, 검색과 같은 4열(lib/games/grid)
    return (
      <ul className={grid ?? HOME_GRID_CLASS}>
        {n.map((i) => (
          <li key={i} className="flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-hair">
            <Bar className="aspect-[460/215] w-full rounded-none" />
            <span className="flex flex-col gap-2.5 p-3.5">
              <Bar className="h-4 w-3/4" />
              <Bar className="h-3.5 w-1/2" />
              <Bar className="mt-1.5 h-5 w-2/5" />
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if (kind === "card") {
    return (
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {n.map((i) => (
          <li key={i} className="flex flex-col gap-3 rounded-[var(--radius-md)] bg-surface p-2.5 shadow-hair">
            <Bar className="aspect-[460/215] w-full" />
            <Bar className="mx-1 h-4 w-3/4" />
            <Bar className="mx-1 mb-1 h-3.5 w-1/3" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {n.map((i) => (
        <li key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] bg-surface p-3 shadow-hair">
          <Bar className="h-12 w-12 shrink-0" />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <Bar className="h-4 w-3/5" />
            <Bar className="h-3.5 w-2/5" />
          </span>
        </li>
      ))}
    </ul>
  );
}
