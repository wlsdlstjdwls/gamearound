// 게시판 홈 뼈대 — 머리와 글쓰기 단추, 게시판 둘러보기 카드 셋(리뷰, 공략, 홍보), 왼쪽 급상승, 오른쪽 새 홍보 패널(360), 각주.
// 이 경계는 그 아래 화면도 감싸서 바깥에서 바로 들어오면 먼저 선다 — 경로를 보고 모양을 고른다(components/community/board-route-skeleton).
import { BoardRouteSkeleton } from "@/components/community/board-route-skeleton";

export default function Loading() {
  return <BoardRouteSkeleton />;
}
