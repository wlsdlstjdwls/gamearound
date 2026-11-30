"use client";
// 개발 단계 고르기 칩(개발 중, 데모, 앞서 해보기, 출시) — 2026-11-30 라운지 고도화 기획안 v0.3 화면 4 "개발 단계" 로 되살렸다.
// 11-16 에는 "이제는 사실상 정식 출시뿐" 으로 걷고 늘 출시로 저장했다. 기획안이 출시 전 게임도 받기로 해서 다시 고른다.
// 등록 화면은 1단계 판에서(값을 바깥이 든다), 고치기 화면은 폼 안에서 쓴다. name 을 주면 폼 값으로 함께 실린다.
import { chipClass } from "@/components/ui/chip";
import { INDIE_STAGES } from "@/lib/indie/constants";
import { INDIE_STAGE_LABEL } from "@/lib/indie/messages";
import type { IndieStage } from "@/server/db/schema";

export function StageChips({ value, onChange, name, label }: { value: IndieStage; onChange: (s: IndieStage) => void; name?: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {INDIE_STAGES.map((s) => (
        <label key={s} className={chipClass({ active: value === s, ink: value === s, className: "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink" })}>
          <input type="radio" name={name ?? "stage-pick"} value={s} checked={value === s} onChange={() => onChange(s)} className="sr-only" />
          {INDIE_STAGE_LABEL[s]}
        </label>
      ))}
    </div>
  );
}
