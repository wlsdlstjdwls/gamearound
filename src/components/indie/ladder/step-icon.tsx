// 사다리 단계 그림 — 신청서(입장), 게임패드(인디 게임), 로켓(슈퍼루키), 왕관(명예의 전당).
// 사다리 한 줄(strip)과 사다리 화면이 같은 그림, 같은 내 칸 표시를 쓴다(2026-12-04 사다리 화면도 단계별 색을 걷고 줄과 맞췄다).
// 2026-12-03 사용자와 시안을 여러 번 오가 정했다: 흰 동그라미 위에 회색 선 그림 하나. 줄에서 색을 뺐으니 그림도 색이 없다.
//   걷은 것: 단계마다 다른 바탕색과 그림 색("개판", "가관"), 꽉 찬 앱 아이콘 판("개구리"), 새싹(개구리처럼 보였다), 금빛 왕관,
//   파랑 그림(줄의 파랑을 뺄 때 같이 뺐다).
//   mine: 내 게임이 선 칸은 흰 동그라미에 파랑 선 그림, 파랑 테두리, 그 바깥 옅은 파랑 후광을 두른다(2026-12-04 시안 7-3).
//     동그라미를 파랑으로 꽉 채우던 모양은 딱지, 이름, 숫자 파랑과 겹쳐 "파란색 도배" 였다 — 꽉 찬 파랑은 줄의 딱지 하나만 남긴다.
import { ClipboardCheckIcon, CrownIcon, GamepadIcon, RocketIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { LadderStep } from "@/lib/indie/ladder";

const ICON: Record<LadderStep, React.ComponentType<{ size?: number }>> = { entry: ClipboardCheckIcon, indie: GamepadIcon, rookie: RocketIcon, fame: CrownIcon };
const SIZE = { md: { box: "size-10", icon: 20 }, lg: { box: "size-12", icon: 23 } } as const;


/** 칸 위 오른쪽(줄) | 이름 위(사다리 화면) 딱지 — 두 화면이 같은 모양을 쓴다. 내 칸은 파랑으로 꽉 채우고, 끝 칸은 테두리만 두른다 */
export const LADDER_MINE_BADGE = "rounded-full bg-[var(--ladder-mine)] px-[11px] py-[3px] text-[12.5px] font-extrabold leading-[1.4] text-on-ink";
export const LADDER_GOAL_BADGE = "rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold leading-[1.4] text-ink shadow-[0_0_0_1px_var(--line-strong)]";

export function StepIcon({ step, size = "md", mine = false, className }: { step: LadderStep; size?: keyof typeof SIZE; mine?: boolean; className?: string }) {
  const Icon = ICON[step];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full",
        SIZE[size].box,
        mine
          ? "bg-surface text-[var(--ladder-mine)] shadow-[0_0_0_1.5px_var(--ladder-mine),0_0_0_5px_var(--ladder-mine-soft),0_0_0_6px_var(--ladder-mine-halo)]"
          : "bg-surface text-dim shadow-[0_0_0_1px_var(--ladder-line)]",
        className,
      )}
    >
      <Icon size={SIZE[size].icon} />
    </span>
  );
}
