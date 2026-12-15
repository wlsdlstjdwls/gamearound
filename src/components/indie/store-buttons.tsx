// 인디 상세 "플랫폼별 구매하러 가기" 마디. 2026-12-15 사용자: "PC 스토어, 스위치 스토어 아이콘도 똑같고, 각 플랫폼별 대표하는 색상으로,
// 다른 플랫폼 없어도 노출은 해줘". 그래서 여섯 플랫폼을 늘 같은 순서(INDIE_PLATFORMS)로 다 세우고,
// 링크가 있는 칸만 누르는 단추가 된다. 없는 칸은 흐린 판에 "준비 중" — 어떤 플랫폼으로 나올 수 있는지 한눈에 보인다.
//
// 색은 앞 원 면에만 쓴다(globals.css 의 --platform-*). 칸 전체를 그 색으로 칠하거나 띠를 두르지 않는다(사용자 전역 지시 "색 띠 금지").
// 그림은 회사 상표를 그리지 않고 기기 모양으로 가른다 — 상표 그림은 쓸 권리가 따로 필요하다.
import { ChevronLeftIcon, GamepadIcon, HandheldIcon, MonitorIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { INDIE_PLATFORMS, type IndiePlatform } from "@/lib/indie/constants";
import { INDIE_MESSAGES as M, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";

const ICON_SIZE = 17;

function PhoneIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
      <path d="M11 18h2" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

/** 패드 오른쪽의 네 단추(동그라미, 세모, 네모, 가위) — 콘솔 둘이 같은 패드 그림이면 다시 "아이콘이 똑같다" 가 된다 */
function FaceButtonsIcon() {
  return (
    <svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3.5 14.6 8H9.4z" />
      <circle cx="18" cy="12" r="2.4" />
      <rect x="3.6" y="9.6" width="4.8" height="4.8" rx="0.6" />
      <path d="m10.2 16.7 3.6 3.6M13.8 16.7l-3.6 3.6" />
    </svg>
  );
}

/** 여섯 칸의 그림이 모두 다르다(2026-12-15 사용자 "PC 스토어, 스위치 스토어 아이콘도 똑같고") */
const PLATFORM_ICON: Record<IndiePlatform, React.ReactNode> = {
  pc: <MonitorIcon size={ICON_SIZE} />,
  playstation: <FaceButtonsIcon />,
  xbox: <GamepadIcon size={ICON_SIZE} />,
  switch: <HandheldIcon size={ICON_SIZE} />,
  mobile: <PhoneIcon />,
  web: <GlobeIcon />,
};

/** 플랫폼 색 — 앞 원 면, 올렸을 때 테두리. 클래스 이름을 통째로 적는다(Tailwind 가 소스에서 찾을 수 있게) */
const PLATFORM_TONE: Record<IndiePlatform, { face: string; hover: string }> = {
  pc: { face: "bg-platform-pc", hover: "hover:border-platform-pc" },
  playstation: { face: "bg-platform-playstation", hover: "hover:border-platform-playstation" },
  xbox: { face: "bg-platform-xbox", hover: "hover:border-platform-xbox" },
  switch: { face: "bg-platform-switch", hover: "hover:border-platform-switch" },
  mobile: { face: "bg-platform-mobile", hover: "hover:border-platform-mobile" },
  web: { face: "bg-platform-web", hover: "hover:border-platform-web" },
};

const TILE = "flex min-h-[var(--touch-target)] items-center gap-3 rounded-[var(--radius-md)] border px-4 py-3";

export function IndieStoreButtons({ stores }: { stores: { platform: IndiePlatform; href: string }[] }) {
  const hrefOf = new Map(stores.map((s) => [s.platform, s.href]));
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {INDIE_PLATFORMS.map((p) => {
        const href = hrefOf.get(p);
        const name = M.storeOf(INDIE_PLATFORM_LABEL[p]);
        return (
          <li key={p}>
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                // 흰 면 + 테두리 + 끝 "열기" 꺾쇠로 누르는 물건임을 말한다(2026-12-03 사용자 "누를 수 있는지 티가 안 난다"). 올리면 테두리가 그 플랫폼 색으로 선다
                className={cn(TILE, "lift press group border-line-strong bg-surface shadow-hair transition-colors", PLATFORM_TONE[p].hover)}
              >
                <span aria-hidden className={cn("grid size-9 shrink-0 place-items-center rounded-full text-on-ink", PLATFORM_TONE[p].face)}>
                  {PLATFORM_ICON[p]}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-ink">{name}</span>
                <span aria-hidden className="inline-flex shrink-0 items-center gap-0.5 text-[12.5px] font-semibold text-mut transition-colors group-hover:text-ink">
                  {M.storeGo}
                  <ChevronLeftIcon size={14} className="rotate-180" />
                </span>
                <span className="sr-only">{M.newWindow}</span>
              </a>
            ) : (
              <div className={cn(TILE, "border-line bg-surface-2/50")}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-dim">
                  {PLATFORM_ICON[p]}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-dim">{name}</span>
                <span className="shrink-0 text-[12.5px] font-semibold text-dim">{M.storeNone}</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
