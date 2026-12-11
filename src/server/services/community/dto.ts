// 게시판 화면 계약. Drizzle 행을 그대로 흘리지 않는다(AGENTS.md 1장) — 작성자 이름처럼 다른 테이블에서 오는 값을
// 한 덩어리로 받고, 스키마가 바뀌어도 화면은 이 모양만 안다.
import type { AvatarDto } from "@/lib/crew/avatar";
import type { PostCategory, PromoType } from "@/server/db/schema";

export type PostRowDto = {
  id: string;
  category: PostCategory;
  title: string;
  spoiler: boolean;
  promoType: PromoType | null;
  authorName: string;
  /** 작성자 원: 사진, 도감 캐릭터, 둘 다 없으면 null(이름 첫 글자). lib/crew/avatar 의 규칙 */
  authorAvatar: AvatarDto;
  /** 작성자가 승인된 인디 게임을 공개 중인 개발자인지(목업 brow, postv 의 "개발자" 배지). 근거는 services/community/columns */
  authorIsDeveloper: boolean;
  /** 글쓴이가 메이커 멤버십 회원인지(메이커 꼬리표). 근거는 services/community/columns */
  authorIsMaker: boolean;
  /** 남의 질문 셋 이상에 답한 사람인지(도움왕, 2026-11-30). 근거는 services/community/columns */
  authorIsHelper: boolean;
  createdAt: Date;
  commentCount: number;
  likeCount: number;
  viewCount: number;
  href: string;
  /** 관련 게임(리뷰, 공략은 글쓰기에서 필수). 칸이 생기기 전 글, 라운지 글, 게임 행이 지워진 글은 null */
  game: PostGameDto | null;
  /** 라운지 글이 묶인 공개 인디 게임(2026-11-30). 급상승 줄이 그 게임 그림과 사다리 단계 딱지를 단다 */
  indie: PostIndieDto | null;
};

export type PostIndieDto = { title: string; slug: string; href: string; coverUrl: string | null };

/** 글에 붙은 게임 — 이름과 게임 상세 주소만 싣는다(id, slug 같은 저장 모양은 화면에 흘리지 않는다) */
export type PostGameDto = { title: string; href: string; coverUrl: string | null };

export type PostPage = { items: PostRowDto[]; total: number; page: number; totalPages: number };

export type PostNeighbor = { title: string; href: string } | null;

export type PostDetailDto = PostRowDto & {
  body: string;
  link: string | null;
  isMine: boolean;
  liked: boolean;
  saved: boolean;
  prev: PostNeighbor;
  next: PostNeighbor;
};

/** parentId: 답글이면 원댓글 id(한 단계, schema-community 의 post_comments.parentId). 인디 글 댓글은 답글이 없어 비운다 */
/** isNew: 글쓴이가 보는 글에서, 글쓴이가 이번에 처음 보는 남의 댓글(services/community/inbox). 다른 사람에게는 늘 비어 있다 */
export type CommentDto = { id: string; body: string; authorName: string; authorAvatar?: AvatarDto; createdAt: Date; isMine: boolean; parentId?: string | null; isNew?: boolean };

/** 댓글함 한 줄(/lounge/comments) — 어느 글에 누가 무슨 말을 했는지, 아직 안 본 것인지 */
export type MyPostCommentDto = {
  id: string;
  body: string;
  createdAt: Date;
  isReply: boolean;
  authorName: string;
  postId: string;
  postTitle: string;
  category: PostCategory;
  isNew: boolean;
};

export type BoardHomeDto = {
  today: number;
  counts: Partial<Record<PostCategory, number>>;
  /** 갈래마다 오늘(한국 날짜) 올라온 글 수 */
  todayCounts: Partial<Record<PostCategory, number>>;
  /** 갈래마다 가장 새 글 — 게시판 고르기 카드가 "지금 무슨 얘기가 오가나" 를 한 줄 보여 준다 */
  latest: Partial<Record<PostCategory, { id: string; title: string }>>;
  rising: PostRowDto[];
  waiting: PostRowDto[];
  latestPromos: PostRowDto[];
};

/** 관리자 글 목록 한 줄(/admin/posts). 운영진은 글쓴이를 가려진 이름이 아니라 계정으로 가려야 해서 이메일을 함께 싣는다 */
export type AdminPostRowDto = PostRowDto & { authorEmail: string; status: "published" | "hidden" };

/** 관리자 댓글 목록 한 줄. 어느 글에 달렸는지와 그 글이 숨겨졌는지를 같이 본다 */
export type AdminCommentRowDto = {
  /** 어느 표의 댓글인가 — 게시판 글(comment)과 인디 글(indieComment, 2026-10-27). 숨김 액션이 이 값으로 표를 고른다 */
  kind: "comment" | "indieComment";
  id: string;
  body: string;
  status: "published" | "hidden";
  authorName: string;
  authorEmail: string;
  createdAt: Date;
  postTitle: string;
  postHref: string;
  postStatus: "published" | "hidden";
};
