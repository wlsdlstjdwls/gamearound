"use client";
// 라운지 뼈대 — 라운지 홈이면 홈 뼈대, 게시판(전체 글, 개발일지, 질문/피드백)이면 게시판 뼈대.
//
// 왜 한 파일이 경로를 보고 고르는가(2026-11-20 사용자 "각 탭 누를 때마다 화면 깜빡이네"):
// loading 경계는 그 폴더 레이아웃의 자식 칸을 감싸고, 그 자식 칸의 이름(세그먼트)으로 새로 붙는다.
// 게시판마다 loading 을 두면(또는 게시판 묶음 (boards) 안에 두면) 자식 이름이 all, devlogs, qna 로 바뀌어 이동마다 경계가 새로 붙고,
// 화면 전체가 뼈대로 바뀌었다 돌아왔다(390px 실측: 누르고 600ms 뒤 뼈대 요소 46개, 글 줄 0).
// 이 경계(라운지 폴더)의 자식은 홈(page)과 게시판 묶음 (boards) 둘뿐이라, 게시판 사이를 오갈 때는 이름이 (boards) 그대로다 —
// 경계가 이미 붙어 있어 새 목록이 준비될 때까지 앞 화면이 남는다(React 전환). 누른 칸은 먼저 켜진다(sub-nav, community/board-side-links).
// 그래서 (boards) 묶음을 풀어 게시판 폴더를 라운지 바로 아래로 되돌리면 깜빡임이 돌아온다. 그 안에 loading 을 두어도 마찬가지다.
// 바깥(라운지 홈, 다른 메뉴)에서 처음 들어올 때만 이 경계가 새로 붙어 뼈대가 뜬다 — 그때 경로로 모양을 고른다.
// 글 상세(p/[id]), 플레이테스트는 제 loading 이 따로 있지만, 바깥에서 바로 들어오면 이 경계가 먼저 선다 — 그 둘도 경로로 고른다(2026-12-17).
import { usePathname } from "next/navigation";
import { PostBoardSkeleton, PostDetailSkeleton } from "@/components/community/skeleton";
import { PlaytestsSkeleton } from "@/components/lounge/playtests-skeleton";
import { LoungeHomeSkeleton } from "@/components/lounge/home-skeleton";
import { LadderSkeleton } from "@/components/indie/ladder/skeletons";
import { LOUNGE_CATEGORIES } from "@/lib/community/constants";
import { ROUTES } from "@/lib/routes";

/** 라운지 글 상세 주소 머리(lib/community/constants 의 postPath) */
const LOUNGE_POST_PREFIX = `${ROUTES.lounge}/p/`;

export default function Loading() {
  const pathname = usePathname();
  if (pathname === ROUTES.lounge) return <LoungeHomeSkeleton />;
  // 성장 사다리는 게시판이 아니다(2026-11-30). 정적 화면이라 거의 안 뜨지만, 뜨면 글 목록 뼈대가 아니라 단계 판 넷이다
  if (pathname === ROUTES.loungeLadder) return <LadderSkeleton />;
  if (pathname === ROUTES.playtests) return <PlaytestsSkeleton />;
  if (pathname.startsWith(LOUNGE_POST_PREFIX)) return <PostDetailSkeleton backLink />;
  // 전체 글만 갈래가 섞여 표에 말머리 칸이 선다(post-board 의 showCategory)
  return <PostBoardSkeleton menu={LOUNGE_CATEGORIES.length + 1} menuScreen showCategory={pathname === ROUTES.loungeAll} />;
}
