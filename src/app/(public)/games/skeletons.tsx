// 게임 목록의 거르기 막대 자리 잡기. 2026-12-15 전에는 카드 격자, 결과 수, 막대 모양의 회색 뼈대(스켈레톤)를 세웠는데
// 기다리는 표시는 이제 결과 자리의 돌아가는 동그라미 하나다(components/ui/loader, 2026-12-14 사용자 확정).

/** 막대가 늦게 오면 결과가 한 줄만큼 밀려 내려간다 — 자리만 비워 둔다. 높이는 실물 막대(game-filters/bar)의 너비별 높이다 */
export function FilterBarHold() {
  return <div aria-hidden className="h-9 sm:h-[112px] lg:h-16" />;
}
