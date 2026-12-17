// 스켈레톤의 낱개 조각. 화면별 스켈레톤(부품 옆의 *Skeleton)이 이것으로 실물과 같은 꼴을 그린다.
// 상태가 없어 서버 컴포넌트에서도 쓴다. 반짝임은 globals.css 의 .skeleton(shimmer) — 멈춘 판으로 읽히지 않게 늘 움직인다.
import { cn } from "@/lib/cn";

/** 회색 조각 하나. 크기, 모서리는 부르는 쪽이 실물에 맞춰 준다(기본 4px 모서리) */
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("skeleton block rounded-[4px]", className)} />;
}

/** 개수만큼 되풀이. 한 화면을 채울 만큼만 준다 — 넘치면 결과가 오기 전 스크롤만 길어진다 */
export function repeat<T>(n: number, f: (i: number) => T): T[] {
  return Array.from({ length: n }, (_, i) => f(i));
}
