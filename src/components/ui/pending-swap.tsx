"use client";
// 다시 조회하는 동안의 결과 자리 — 옛 결과와 그 화면의 스켈레톤을 같은 칸에 겹쳐 세운다.
// 결과 자리 둘(ui/nav-pending 의 PendingRegion, game-filters/optimistic 의 PendingResults)이 같이 쓴다 — 두 곳이라 뽑았다(규약 3).
//
// 스켈레톤은 화면마다 그 결과 부품과 같은 꼴로 따로 그린다(부품 옆의 *Skeleton, 2026-12-17 사용자 "각 화면별로 그 해당 컴포넌트에 맞게").
// 옛 결과의 글자 줄을 재어 막대를 세우던 방식은 걷었다 — 글자 줄마다 가로 막대가 길게 서서 로딩바처럼 보였다(같은 날 사용자).
//
// 왜 겹치나: 누르자마자 옛 결과를 스켈레톤으로 바꾸면, 미리 받아 둔 주소처럼 한두 프레임에 끝나는 이동마다 스켈레톤이 번쩍인다.
// 그래서 옛 결과는 곧바로 흐려지기만 하고, --skeleton-delay 를 넘겨 느릴 때만 걷히며 스켈레톤이 떠오른다(.pending-out, .skeleton-delay).
// 같은 칸(grid-area 1/1)이라 높이는 둘 중 큰 쪽이다 — 결과가 짧아도 스켈레톤이 꼬리말을 덮지 않고, 길어도 스크롤이 튀지 않는다.
// 기다린다는 사실은 aria-busy 가 낭독기에 말한다. 스켈레톤은 장식이라 숨긴다.
import { useState } from "react";
import { cn } from "@/lib/cn";

export function PendingSwap({ pending, skeleton, className, children }: { pending: boolean; skeleton: React.ReactNode; className?: string; children: React.ReactNode }) {
  // 새 결과가 오면 스켈레톤에서 툭 바뀌지 않고 페이드로 나타난다(2026-12-17 사용자 "페이드 효과로 부드럽게").
  // 기다림이 끝난 회차마다 .pending-settle-0 과 -1 을 번갈아 걸어 같은 페이드를 다시 돌린다(이름이 같으면 브라우저가 다시 돌리지 않는다).
  // key 로 다시 그리면 결과 안 부품의 상태가 날아가서 쓰지 않는다. 회차는 렌더 중 비교로 센다(effect 로 세면 한 프레임 늦어 깜빡인다)
  const [was, setWas] = useState(pending);
  const [settled, setSettled] = useState(0);
  if (was !== pending) {
    setWas(pending);
    if (!pending) setSettled((n) => n + 1);
  }
  return (
    <div aria-busy={pending || undefined} className="grid">
      <div
        className={cn("[grid-area:1/1] min-w-0 transition-opacity duration-base", pending ? "pending-out" : settled > 0 && (settled % 2 ? "pending-settle-1" : "pending-settle-0"), className)}
      >
        {children}
      </div>
      {pending && (
        <div aria-hidden className="skeleton-delay pointer-events-none [grid-area:1/1] min-w-0 self-start">
          {skeleton}
        </div>
      )}
    </div>
  );
}
