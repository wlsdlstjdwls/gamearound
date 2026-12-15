// 도트 그림(가로 줄 묶음)을 SVG 이미지 주소(data URI) 하나로 만든다.
// 칸마다 <rect> 를 DOM 에 두면 카드 한 장에 수백 개, 도감 한 화면에 1만 개가 넘게 쌓여 카드를 돌릴 때 프레임이 200ms 넘게 걸렸다
// (2026-12-15 사용자 "카드 렉", CPU 4배 느리게 실측). <img> 한 장이면 브라우저가 한 번 그려 두고 다시 쓴다.
import type { Run } from "@/lib/crew/art/pixel";

const cache = new Map<string, string>();

/** key 는 같은 그림이면 같은 값(종족, 클래스, 표정, 색, 자르기). 계산한 주소를 다시 쓴다 */
export function runsUri(key: string, runs: readonly Run[], viewBox: string, aspect = "xMidYMid meet"): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const body = runs.map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="1" fill="${r.c}"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="${aspect}" shape-rendering="crispEdges">${body}</svg>`;
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  cache.set(key, uri);
  return uri;
}
