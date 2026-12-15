// 불러오는 중 표시 — 2026-12-14 사용자 확정 "돌아가는 동그라미"(모든 화면 공통, globals.css 의 .loader-ring).
// 화면 하나를 통째로 기다릴 때는 동그라미 아래 "불러오는 중입니다." 를 가운데에 두고(PageLoader),
// 카드 하나, 사진 자리처럼 좁은 곳은 문구 없이 동그라미만 둔다(Spinner).
//
// 2026-12-15 사용자 "로딩 중 빈 화면에 '불러오는 중이에요'만 떠서 멈춘 것처럼 보여": 전에는 화면마다 회색 뼈대(스켈레톤)를
// 세웠는데, 지연(--skeleton-delay) 동안 빈 화면에 낭독기 문구만 남았고 뼈대도 움직이지 않는 판으로 읽혔다.
// 지연 표시(skeleton-delay)는 남긴다 — 응답이 빠른 화면에서 동그라미가 한 프레임 번쩍이는 것도 깜빡임이다.
import { LOADING_MESSAGES } from "@/lib/messages";
import { cn } from "@/lib/cn";

/** 동그라미만. 좁은 자리용이라 낭독기 문구도 붙이지 않는다 — 감싼 자리가 aria-busy 로 말한다 */
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cn("loader-ring inline-block shrink-0", className)} />;
}

/**
 * 화면(또는 큰 마디) 하나를 기다리는 표시. 높이를 차지해 동그라미가 본문 자리 가운데에 선다 —
 * 맨 위에 붙으면 아래가 비어 "다 그렸는데 빈 화면" 으로 읽힌다.
 */
export function PageLoader({ className }: { className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("skeleton-delay flex min-h-[50vh] w-full flex-col items-center justify-center gap-3", className)}>
      <Spinner />
      <p className="text-[14px] font-semibold text-mut">{LOADING_MESSAGES.label}</p>
    </div>
  );
}
