// 라운지 글쓰기 뼈대 — 글쓰기 폼(post-form)이 개발일지로 열리는 모양: 판 하나에 제목, 글 종류, 본문 에디터, 첨부, 아래 등록 띠.
import { PostFormSkeleton } from "@/components/community/skeleton";
import { LOUNGE_CATEGORIES } from "@/lib/community/constants";

export default function Loading() {
  return <PostFormSkeleton categories={LOUNGE_CATEGORIES.length} review={false} />;
}
