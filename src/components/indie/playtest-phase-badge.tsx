// 플레이테스트 상태 딱지 — 게임 상세의 모집 마디(playtest-apply)와 내 모집 관리(indie/mine/[id]/playtest)가 같이 쓴다(AGENTS 3장).
// "모집 중" 은 초록 면에 숨 쉬는 점을 단다(2026-12-03 사용자 "모집 중 뱃지는 눈에 안 띈다"). 회색 Tag(ok 톤)는 다른 회색 딱지들과
// 같은 얼굴이라 지금 신청할 수 있다는 뜻이 안 읽혔다. 마감 임박, 마감은 경고 톤 그대로 — 움직이는 것은 열린 모집 하나뿐이다.
// 서버, 클라이언트 양쪽에서 부르므로 "use client" 를 붙이지 않는다.
import { cn } from "@/lib/cn";
import type { PlaytestPhase } from "@/lib/indie/playtest";
import { PLAYTEST_PHASE_LABEL } from "@/lib/indie/playtest-messages";

export function PlaytestPhaseBadge({ phase, className }: { phase: PlaytestPhase; className?: string }) {
  const open = phase === "open";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-xs)] px-2 py-0.5 text-[12px] font-bold",
        open ? "bg-ok-soft text-ok" : phase === "closed" ? "bg-surface-2 text-mut" : "bg-warn-soft text-warn",
        className,
      )}
    >
      {open && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-ok" />}
      {PLAYTEST_PHASE_LABEL[phase]}
    </span>
  );
}
