// 사다리 단계 그림 — 문서(입장), 게임패드(인디 게임), 새싹(슈퍼루키), 트로피(명예의 전당).
// 단계가 오를수록 그림 면이 짙어진다(옅은 회색에서 먹색) — 명암 하나로 높이를 말한다(2026-11-30 사용자 "시각적으로", "파란색 도배").
// 사다리 한 줄(strip)과 사다리 화면이 같은 그림을 쓴다.
import { FileTextIcon, GamepadIcon, SproutIcon, TrophyIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { LadderStep } from "@/lib/indie/ladder";

const ICON: Record<LadderStep, React.ComponentType<{ size?: number }>> = { entry: FileTextIcon, indie: GamepadIcon, rookie: SproutIcon, fame: TrophyIcon };
// 2026-11-30 사용자 "파란색 도배": 아래 셋은 회색 면, 맨 윗단계(명예의 전당)만 먹색으로 짙힌다. 파랑은 누르는 것과 내 위치에만
const FACE: Record<LadderStep, string> = {
  entry: "bg-surface-2 text-dim",
  indie: "bg-surface-2 text-ink-2",
  rookie: "bg-surface-3 text-ink",
  fame: "bg-ink text-on-ink",
};
const SIZE = { md: { box: "size-10", icon: 19 }, lg: { box: "size-12", icon: 22 } } as const;

export function StepIcon({ step, size = "md", className }: { step: LadderStep; size?: keyof typeof SIZE; className?: string }) {
  const Icon = ICON[step];
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full", SIZE[size].box, FACE[step], className)}>
      <Icon size={SIZE[size].icon} />
    </span>
  );
}
