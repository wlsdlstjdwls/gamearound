// 찜 목록 "게임" 칸의 격자, 카드 판 값과 그 스켈레톤. 카드 본문은 page 가 그리고(값, 기기 줄), 껍데기는 item(WishlistCard)이 감싼다.
//
// 격자, 판, 표지, 글 칸 값을 여기 모은 이유: 다시 조회 중 스켈레톤(ui/nav-pending 의 PendingRegion)이 실물과 같은 값을 써야
// 결과가 와도 칸이 밀리지 않는다. item.tsx 는 "use client" 라 서버 page 가 그 파일의 문자열 상수를 읽으면 className 이 빠진다(AGENTS 6장) —
// 그래서 클라이언트 경계가 없는 이 파일에 둔다.
// 스켈레톤은 줄마다 긴 막대를 세우지 않는다 — 로딩바처럼 읽혔다(2026-12-17 사용자). 실물 자리마다 짧은 조각을 둔다.
import { SectionHead } from "@/components/ui/page";
import { Bone, repeat } from "@/components/ui/skeleton";
import { WISHLIST_MESSAGES } from "@/lib/wishlist/messages";

/** 찜 카드 격자. min(): 화면이 칸보다 좁아도 칸이 줄어야 한다 — 안 씌우면 360px 기기에서 카드가 화면 밖으로 나간다 */
export const WISH_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(min(270px,100%),1fr))] sm:gap-5";
/** 카드 판. 좁은 화면은 표지 왼쪽 가로 카드, sm 부터 표지 위 세로 카드 */
export const WISH_CARD_SHELL = "relative flex gap-3 overflow-hidden rounded-[var(--radius-panel)] bg-surface p-2 shadow-[var(--elev-card)] sm:flex-col sm:gap-1 sm:p-2.5";
/** 표지 상자(좁은 화면 108px 폭, 넓으면 판 폭) */
export const WISH_COVER = "relative block min-h-[96px] w-[108px] shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-surface-3 shadow-hair sm:w-auto";
/** 표지 아래(옆) 글 칸 */
export const WISH_BODY = "flex min-w-0 flex-1 flex-col gap-2 py-1 pr-1 sm:gap-2.5 sm:px-1.5 sm:pb-1 sm:pt-2";

// 스켈레톤 카드 수 — 넓은 화면 한 줄(3~4장)과 다음 줄 일부. 한 화면을 채울 만큼만 둔다(ui/skeleton 의 repeat 주석)
const SKELETON_CARDS = 6;
// 기기 줄 넷(lib/platform 의 DEVICES 수)의 값 자리 폭 — 줄마다 달라야 글자 자리로 읽힌다
const PRICE_WIDTHS = ["w-16", "w-[52px]", "w-[72px]", "w-11"] as const;

/** 찜 카드 한 장의 스켈레톤 — 표지, 제목 줄(+ 빼기 단추), 기기 넷 줄(이름 칸, 값), 바닥 알림 단추 */
function WishCardSkeleton() {
  return (
    <li className={WISH_CARD_SHELL}>
      <Bone className="min-h-[96px] w-[108px] shrink-0 rounded-[var(--radius-md)] sm:aspect-[460/215] sm:w-auto" />
      <div className={WISH_BODY}>
        <div className="flex items-start justify-between gap-2">
          <Bone className="my-[2px] h-[17px] w-[62%]" />
          <Bone className="m-1 size-4" />
        </div>
        <ul className="flex flex-col gap-1">
          {PRICE_WIDTHS.map((w) => (
            <li key={w} className="flex h-[19px] items-center gap-1">
              {/* 기기 이름 칸은 실물과 같은 폭(휴대폰 46px, 넓으면 90px) */}
              <span className="w-[46px] shrink-0 sm:w-[90px]">
                <Bone className="h-3 w-[30px] sm:w-[64px]" />
              </span>
              <Bone className={`h-3 ${w}`} />
            </li>
          ))}
        </ul>
        <Bone className="mt-auto h-11 w-full rounded-[var(--radius-sm)]" />
      </div>
    </li>
  );
}

/** 찜 목록 "게임" 칸의 스켈레톤 — 칸 머리(제목, 개수) + 같은 격자의 카드 */
export function WishlistGridSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <SectionHead title={WISHLIST_MESSAGES.gamesSection} note={<Bone className="h-[13px] w-6" />} size="sub" />
      <ul className={WISH_GRID}>{repeat(SKELETON_CARDS, (i) => <WishCardSkeleton key={i} />)}</ul>
    </div>
  );
}
