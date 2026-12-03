"use client";
// 개발 단계 고르기 칩(개발 중, 데모, 출시. 앞서 해보기는 2026-12-03 걷었다, lib/indie/constants) — 2026-11-30 라운지 고도화 기획안 v0.3 화면 4 "개발 단계" 로 되살렸다.
// 11-16 에는 "이제는 사실상 정식 출시뿐" 으로 걷고 늘 출시로 저장했다. 기획안이 출시 전 게임도 받기로 해서 다시 고른다.
// 모양은 하나만 고르는 칩 줄(./choice-chips) 그대로다 — 플레이테스트 모집 기간과 같은 부품.
// 등록 화면은 1단계 판에서(값을 바깥이 든다), 고치기 화면은 폼 안에서 쓴다. name 을 주면 폼 값으로 함께 실린다.
import { ChoiceChips } from "@/components/indie/choice-chips";
import { INDIE_STAGES } from "@/lib/indie/constants";
import { INDIE_STAGE_LABEL } from "@/lib/indie/messages";
import type { IndieStage } from "@/server/db/schema";

const OPTIONS = INDIE_STAGES.map((s) => ({ value: s, label: INDIE_STAGE_LABEL[s] }));

export function StageChips({ value, onChange, name, label }: { value: IndieStage; onChange: (s: IndieStage) => void; name?: string; label: string }) {
  return <ChoiceChips name={name ?? "stage-pick"} value={value} options={OPTIONS} onChange={onChange} label={label} />;
}
