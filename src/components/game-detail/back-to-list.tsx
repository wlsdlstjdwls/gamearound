"use client";
// 게임 상세의 "게임 목록으로"(2026-12-17 시안 1번). 바로 앞 화면이 게임 목록이면 그 목록으로 돌아간다 — 걸어 둔 조건, 쪽, 보던 자리까지.
// 아니면(공유 링크, 홈, 찜에서 들어옴) 단추 이름대로 전체 목록을 연다.
//
// 앞 화면이 목록일 때 주소로 다시 가지 않고 router.back() 하는 이유: 기록 한 칸 뒤가 바로 그 목록이라
// 브라우저가 스크롤 자리까지 되살린다. 주소로 가면 같은 조건이어도 맨 위에서 다시 시작한다.
// 새 탭 열기 같은 클릭은 가로채지 않는다 — 그때는 href(앞 목록의 주소)로 간다.
import { useRouter } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { isPlainClick } from "@/components/ui/chip-nav";
import { usePreviousHref } from "@/components/nav-trail";
import { ROUTES } from "@/lib/routes";

/** 앞 주소가 게임 목록(조건이 붙었든 아니든)인가. 상세(/games/slug)는 목록이 아니다 */
function isGameList(href: string | null): href is string {
  if (!href) return false;
  const path = href.split("?")[0];
  return path === ROUTES.game;
}

export function BackToList({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const prev = usePreviousHref();
  const fromList = isGameList(prev);
  return (
    <BackLink
      href={fromList ? prev : ROUTES.game}
      onClick={
        fromList
          ? (e) => {
              if (!isPlainClick(e)) return;
              e.preventDefault();
              router.back();
            }
          : undefined
      }
    >
      {children}
    </BackLink>
  );
}
