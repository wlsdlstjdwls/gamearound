"use client";
// 플레이테스트 거르기 칩(전체, 모집 중, 마감 임박, 2026-11-30 기획안 v0.3 화면 2).
// 서버를 다시 부르지 않는다 — 열린 모집은 한 화면에 다 와 있고 몇 개 안 된다. 칩을 누르면 감싼 판에 data-pt-filter 만 바꾸고,
// 카드마다 서버가 찍어 둔 data-pt-phase, data-pt-soon 을 globals.css 가 보고 숨긴다. 누른 순간 바뀐다(AGENTS 6장 "누른 순간 화면이 먼저").
// 주소에 싣지 않는 이유: 칩 하나 때문에 캐시된 목록 화면이 요청마다 다시 그려진다. 새로고침하면 "전체" 로 돌아가는 것은 감수한다.
import { useState } from "react";
import { ChipButton } from "@/components/ui/chip";
import { PLAYTEST_FILTERS, type PlaytestFilter } from "@/lib/indie/playtest";

export function PlaytestFilterScope({ labels, children }: { labels: Record<PlaytestFilter, string>; children: React.ReactNode }) {
  const [filter, setFilter] = useState<PlaytestFilter>("all");
  return (
    <div data-pt-filter={filter} className="flex flex-col gap-4">
      <div role="group" aria-label={labels.all} className="flex flex-wrap gap-1.5">
        {PLAYTEST_FILTERS.map((f) => (
          <ChipButton key={f} active={filter === f} onClick={() => setFilter(f)}>
            {labels[f]}
          </ChipButton>
        ))}
      </div>
      {children}
    </div>
  );
}
