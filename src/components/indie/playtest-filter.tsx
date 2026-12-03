"use client";
// 플레이테스트 거르기 칩(전체, 모집 중, 마감 임박, 2026-11-30 기획안 v0.3 화면 2).
// 서버를 다시 부르지 않는다 — 열린 모집은 한 화면에 다 와 있고 몇 개 안 된다. 칩을 누르면 감싼 판에 data-pt-filter 만 바꾸고,
// 카드마다 서버가 찍어 둔 data-pt-phase, data-pt-soon 을 globals.css 가 보고 숨긴다. 누른 순간 바뀐다(AGENTS 6장 "누른 순간 화면이 먼저").
// 주소에 싣지 않는 이유: 칩 하나 때문에 캐시된 목록 화면이 요청마다 다시 그려진다. 새로고침하면 "전체" 로 돌아가는 것은 감수한다.
//
// 2026-12-03 사용자 "전체, 모집 중, 마감 임박 버튼이 구분이 안 가": 칩이 셋뿐인데 안 고른 칩이 회색 글자라 단추로 안 읽혔고,
//   모집이 전부 열려 있으면 "모집 중" 을 눌러도 화면이 그대로라 눌렀는지조차 모른다. 테두리 칩(outline)으로 세우고
//   칩마다 걸리는 개수를 붙여 누르기 전에 무엇이 남는지 보인다.
import { useState } from "react";
import { ChipButton } from "@/components/ui/chip";
import { cn } from "@/lib/cn";
import { PLAYTEST_FILTERS, type PlaytestFilter } from "@/lib/indie/playtest";

export function PlaytestFilterScope({ labels, counts, children }: { labels: Record<PlaytestFilter, string>; counts: Record<PlaytestFilter, number>; children: React.ReactNode }) {
  const [filter, setFilter] = useState<PlaytestFilter>("all");
  return (
    <div data-pt-filter={filter} className="flex flex-col gap-4">
      <div role="group" aria-label={labels.all} className="flex flex-wrap gap-1.5">
        {PLAYTEST_FILTERS.map((f) => {
          const on = filter === f;
          return (
            <ChipButton key={f} outline active={on} onClick={() => setFilter(f)}>
              {labels[f]}
              <span className={cn("ml-1.5 tabular-nums", on ? "opacity-80" : "text-mut")}>{counts[f]}</span>
            </ChipButton>
          );
        })}
      </div>
      {children}
    </div>
  );
}
