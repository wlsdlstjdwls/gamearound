// 문서 확대 배율 — 넓은 화면은 html 에 zoom 1.1 이 걸린다(globals.css 의 --page-zoom).
//
// 왜 필요한가(2026-12-03 사용자 "셀렉트 박스가 그 칸이 아니라 다른 곳에 나온다", headless Chrome 실측):
// getBoundingClientRect 는 확대가 반영된 화면 좌표(칸 left 440)를 주는데, 확대된 문서 안의 position: fixed 요소에
// 그 값을 그대로 넣으면 브라우저가 한 번 더 1.1 배를 해 484 에 그린다. 화면 좌표로 재서 fixed 로 띄우는 자리
// (드롭다운, 날짜 판, 말풍선)는 넣기 전에 이 배율로 나눈다. 확대가 없는 폭(1280 미만, 터치, 관리자 화면)에서는 1 이라 그대로다.
export function pageZoom(): number {
  if (typeof window === "undefined") return 1;
  const z = Number.parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(z) && z > 0 ? z : 1;
}

/** 화면 좌표(getBoundingClientRect, innerWidth 기준) 하나를 확대된 문서의 fixed 좌표로 */
export function unzoom(px: number, zoom = pageZoom()): number {
  return px / zoom;
}
