// 열 수 있는 팩 수 배지(기획서 7.2 "아바타 옆에 작은 숫자 배지"). 머리띠 원, 메뉴의 도감 줄, 좁은 화면 시트가 같이 쓴다.
// 0 이거나 아직 모르면 아무것도 그리지 않는다. 숫자가 크면 9+ 로 줄인다 — 원 옆 작은 자리라 세 자리가 들어가지 않는다.
import { cn } from "@/lib/cn";

const BADGE_MAX = 9;

export function CrewCountBadge({ count, floating = false }: { count?: number; floating?: boolean }) {
  if (!count) return null;
  const text = count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
  return (
    <span
      className={cn(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-acc px-1 text-[10.5px] font-bold leading-none text-on-ink",
        floating ? "absolute -right-1.5 -top-1.5 ring-2 ring-surface" : "ml-auto",
      )}
    >
      {text}
      <span className="sr-only">개 팩</span>
    </span>
  );
}
