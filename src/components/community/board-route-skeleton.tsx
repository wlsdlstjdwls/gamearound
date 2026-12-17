"use client";
// 게시판 loading 경계의 뼈대 고르기 — 경로를 보고 홈, 목록, 글 상세 중 하나를 세운다.
//
// 왜 경로를 보는가(2026-12-17 실측): loading 경계는 그 폴더 아래 모든 화면을 감싸고, 새로 들어오는 가장 바깥 폴더의 경계가 먼저 선다.
// 다른 메뉴에서 /board/all 로 바로 들어오면 /board 의 경계가 서서 게시판 홈 뼈대(둘러보기 카드, 급상승)가 떴다가 표 목록으로 바뀌었다.
// 리뷰 목록 경계도 그 아래 글 상세를 감싸 게시판 홈에서 리뷰 글로 바로 가면 목록 뼈대가 섰다. 라운지 loading 과 같은 방법이다.
import { usePathname } from "next/navigation";
import { CommunityHomeSkeleton } from "@/components/community/home-skeleton";
import { PostBoardSkeleton, PostDetailSkeleton } from "@/components/community/skeleton";
import { BOARD_CATEGORIES, PROMO_TYPES } from "@/lib/community/constants";
import { ROUTES } from "@/lib/routes";

/** 글 상세 주소의 꼬리(lib/community/constants 의 postPath: <목록>/p/<id>, 예전 주소 /board/p/<id>) */
const POST_SEGMENT = "/p/";
/** 게시판 홈 오른쪽 패널 폭 — 실물 board/page 의 격자와 같다 */
const HOME_SIDE = "lg:grid-cols-[minmax(0,1fr)_360px]";

export function BoardRouteSkeleton() {
  const pathname = usePathname();
  if (pathname === ROUTES.board) return <CommunityHomeSkeleton boards={BOARD_CATEGORIES.length} side={HOME_SIDE} />;
  if (pathname.includes(POST_SEGMENT)) return <PostDetailSkeleton />;
  const menu = BOARD_CATEGORIES.length + 1;
  if (pathname === ROUTES.boardAll) return <PostBoardSkeleton menu={menu} showCategory />;
  if (pathname === ROUTES.boardPromos) return <PostBoardSkeleton menu={menu} promoTabs={PROMO_TYPES.length + 1} />;
  return <PostBoardSkeleton menu={menu} />;
}
