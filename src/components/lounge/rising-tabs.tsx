"use client";
// 라운지 홈 급상승 인기글의 갈래 탭(전체, 개발일지, 질문/피드백, 2026-11-30 기획안 v0.3 화면 1 "급상승 인기글에 탭").
// 세 갈래 줄은 서버가 미리 다 그려 보낸다(갈래마다 줄 넷이라 가볍다). 탭은 보일 판만 고른다 — 누른 순간 바뀐다(AGENTS 6장).
// 목업의 플레이테스트, 구인/외주 탭은 없다: 플레이테스트는 라운지 글 갈래가 아니라 모집이라 플레이테스트 화면이 맡고,
// 구인/외주(인원 모집)는 2026-11-30 사용자 "빼자 기획서대로" 로 숨긴 갈래다.
import { useState } from "react";
import { cn } from "@/lib/cn";

export function RisingTabs({ label, tabs }: { label: string; tabs: Array<{ key: string; label: string; panel: React.ReactNode }> }) {
  const [on, setOn] = useState(tabs[0]?.key);
  return (
    <div className="flex flex-col gap-2.5">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          // 고른 탭은 검은 알약, 나머지는 흰 알약(목업 01 "전체" 검은 알약). 옅은 칩끼리는 고른 것이 안 갈렸다(2026-11-30 사용자 "탭 구분이 잘 안 됨")
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on === t.key}
            onClick={() => setOn(t.key)}
            className={cn(
              "press min-h-9 rounded-full px-4 text-[13px] font-bold transition-colors",
              on === t.key ? "bg-ink text-on-ink" : "bg-surface text-mut shadow-hair hover:bg-surface-2 hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" hidden={on !== t.key}>
          {t.panel}
        </div>
      ))}
    </div>
  );
}
