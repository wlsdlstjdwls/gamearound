// 홍보 게시판 목록 뼈대 — 게시판 목록 공통 틀(post-board)에 탭 줄 오른쪽 유형 칩(전체 + PROMO_TYPES). 맨 위 유료 고정 줄은 걸린 글이 있을 때만이라 그리지 않는다.
// 이 경계는 그 아래 화면도 감싸서 바깥에서 바로 들어오면 먼저 선다 — 경로를 보고 모양을 고른다(components/community/board-route-skeleton).
import { BoardRouteSkeleton } from "@/components/community/board-route-skeleton";

export default function Loading() {
  return <BoardRouteSkeleton />;
}
