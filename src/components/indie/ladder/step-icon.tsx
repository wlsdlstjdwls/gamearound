// 사다리 단계 그림 — 신청서(입장), 게임패드(인디 게임), 로켓(슈퍼루키), 왕관(명예의 전당).
// 사다리 한 줄(strip)과 사다리 화면이 같은 그림을 쓴다.
// 2026-12-03 사용자와 시안을 여러 번 오가 정했다: 흰 동그라미 위에 회색 선 그림 하나. 줄에서 색을 뺐으니 그림도 색이 없다.
//   걷은 것: 단계마다 다른 바탕색과 그림 색("개판", "가관"), 꽉 찬 앱 아이콘 판("개구리"), 새싹(개구리처럼 보였다), 금빛 왕관,
//   파랑 그림(줄의 파랑을 뺄 때 같이 뺐다).
//   mine: 내 게임이 선 칸은 동그라미를 --ladder-mine(브랜드 파랑)으로 채운다. 줄의 색은 내 칸 하나뿐이다.
import { ClipboardCheckIcon, CrownIcon, GamepadIcon, RocketIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { LadderStep } from "@/lib/indie/ladder";

const ICON: Record<LadderStep, React.ComponentType<{ size?: number }>> = { entry: ClipboardCheckIcon, indie: GamepadIcon, rookie: RocketIcon, fame: CrownIcon };
const SIZE = { md: { box: "size-10", icon: 20 }, lg: { box: "size-12", icon: 23 } } as const;

export function StepIcon({ step, size = "md", mine = false, className }: { step: LadderStep; size?: keyof typeof SIZE; mine?: boolean; className?: string }) {
  const Icon = ICON[step];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        SIZE[size].box,
        mine ? "bg-[var(--ladder-mine)] text-on-ink" : "bg-surface text-dim shadow-[0_0_0_1px_var(--ladder-line)]",
        className,
      )}
    >
      <Icon size={SIZE[size].icon} />
    </span>
  );
}
