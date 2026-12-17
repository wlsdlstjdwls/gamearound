// 리뷰 게시판 목록 뼈대 — 게시판 목록 공통 틀(post-board): 머리와 글쓰기 단추, 왼쪽 보조 메뉴, 오른쪽 흰 판(판 이름, 검색, 탭, 글 표).
// 이 경계는 그 아래 화면도 감싸서 바깥에서 바로 들어오면 먼저 선다 — 경로를 보고 모양을 고른다(components/community/board-route-skeleton).
import { BoardRouteSkeleton } from "@/components/community/board-route-skeleton";

export default function Loading() {
  return <BoardRouteSkeleton />;
}
