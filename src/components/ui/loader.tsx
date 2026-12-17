// 돌아가는 동그라미 — 2026-12-14 사용자 확정 모양(globals.css 의 .loader-ring).
// 화면 하나를 통째로 기다릴 때는 동그라미 아래 "불러오는 중입니다." 를 가운데에 두고(PageLoader),
// 카드 하나, 사진 자리처럼 좁은 곳은 문구 없이 동그라미만 둔다(Spinner).
//
// 2026-12-17 사용자 "모든 화면이 스켈레톤이 기본": 화면 기다림(loading.tsx, 다시 조회 중)은 다시 화면별 스켈레톤이다(ui/skeleton).
// 이 동그라미는 스켈레톤 모양을 그릴 필요가 없거나 그릴 수 없는 자리만 쓴다 — 약관, 단순 텍스트, 정보성 시트.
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
