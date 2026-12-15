// 목록 한 줄을 뽑는 열과 식 — 글 목록(posts), 반응(reactions), 홈(home)이 같이 쓴다.
// 따로 둔 이유: posts 와 reactions 가 서로를 부르면 순환 import 가 되어, 모듈이 덜 만들어진 순간 값을 집을 수 있다.
import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { crewCards, crewWallets, games, indiePostImages, indiePosts, postComments, posts, users, type PostCategory, type PromoType } from "@/server/db/schema";
import { parseCrewField, resolveAvatar } from "@/lib/crew/avatar";
import { isPublic as indieIsPublic } from "@/server/services/indie/read";
import { makerActiveSql } from "@/server/services/membership/read";
import { HELPER_MIN_ANSWERED, POPULAR_COMMENT_WEIGHT, postPath } from "@/lib/community/constants";
import { gamePath, indiePath } from "@/lib/routes";
import type { PostRowDto } from "./dto";

/** 작성자 이름. 닉네임이 없는 계정(옛 가입)은 이메일 앞부분을 가려서 쓴다 — 이메일을 그대로 내면 주소가 공개된다 */
export const authorNameSql = sql<string>`coalesce(${users.displayName}, left(split_part(${users.email}, '@', 1), 2) || '***')`;

/**
 * 작성자 원의 도감 캐릭터(2026-12-11, 기획서 7.4). "코드|앞세움|등급|시크릿" 한 칸으로 받는다(lib/crew/avatar 의 parseCrewField).
 * 등급은 프로필로 정한 그 카드(오리지널 또는 시크릿 색 줄)의 것이다(2026-12-14).
 * 개발자 배지처럼 줄마다 기본키 하위 질의라 한 쪽 20줄이 질의 한 번 안에서 끝난다. 지갑이 없는 회원은 null.
 */
export const authorCrewSql = (userId: AnyPgColumn) =>
  sql<string | null>`(select ${crewWallets.profileCode} || '|' || (case when ${crewWallets.preferCrew} then '1' else '0' end) || '|' || coalesce((select ${crewCards.grade}::text from ${crewCards} where ${crewCards.userId} = ${crewWallets.userId} and ${crewCards.code} = ${crewWallets.profileCode} and ${crewCards.shiny} = ${crewWallets.profileShiny}), '0') || '|' || (case when ${crewWallets.profileShiny} then '1' else '0' end) from ${crewWallets} where ${crewWallets.userId} = ${userId})`;

/**
 * 갈래 거르기. enum 이 아니라 글자로 견준다(2026-11-18) — 라운지 새 갈래(recruit, tip)를 더하는 마이그레이션 0117 이 운영 DB 에
 * 들어가기 전에도 질의가 깨지지 않고 그 갈래만 빈 결과가 된다. enum 으로 견주면 PG 가 모르는 값을 enum 으로 바꾸다
 * "invalid input value for enum" 으로 라운지 화면 전체가 죽는다. 대신 posts_category_created_idx 의 갈래 칸을 못 탄다 —
 * 글이 수천 건 안팎이라 상태(status) 조건과 정렬로 충분하다. 글이 크게 늘면 enum 비교(inArray)로 되돌린다
 */
export function categoryIn(categories: readonly PostCategory[]) {
  return sql`${posts.category}::text in (${sql.join(categories.map((c) => sql`${c}`), sql`, `)})`;
}

/** 인기 점수 식(기획서 7장). 쌓아 둔 수로 계산해 줄마다 집계가 돌지 않는다(schema-community 머리 주석) */
export const popularScoreSql = sql<number>`(${posts.likeCount} + ${posts.commentCount} * ${POPULAR_COMMENT_WEIGHT}::int)`;

/**
 * 관련 게임의 이름, slug. join 이 아니라 행마다 기본키 한 번 찾는 하위 질의로 둔다 — 줄을 뽑는 질의가 목록, 홈, 반응, 관리자에
 * 흩어져 있어 join 으로 하면 그 질의마다 left join 을 하나씩 달아야 하고, 하나라도 빠지면 그 화면에서만 게임이 사라진다.
 * 한 쪽이 20줄이라 기본키 조회 20번은 질의 한 번 안에서 끝난다(왕복이 늘지 않는다).
 * 이름은 한글 제목이 있으면 그것을 쓴다(검색 자동완성과 같은 규칙, services/games/suggest).
 */
const gameTitleSql = sql<string | null>`(select coalesce(${games.titleKo}, ${games.titleEn}) from ${games} where ${games.id} = ${posts.gameId})`;
const gameSlugSql = sql<string | null>`(select ${games.slug} from ${games} where ${games.id} = ${posts.gameId})`;
/** 글 줄 앞 작은 그림(2026-11-18 사용자 "급상승 인기글 포인트가 없다"). 가로 커버라 줄 높이에 맞는다 */
const gameCoverSql = sql<string | null>`(select ${games.coverUrl} from ${games} where ${games.id} = ${posts.gameId})`;

/**
 * 라운지 글이 묶인 인디 게임(posts.indie_post_id, 2026-10-29)의 이름, slug, 첫 그림(2026-11-30 라운지 고도화 기획안 v0.3 화면 1 "급상승 인기글").
 * 공개 중인 인디 게임만 싣는다 — 숨김, 심사 중인 게임 이름이 라운지 목록에 새면 숨김이 노출을 못 막는다. 관련 게임과 같은 이유로 하위 질의다
 */
const indieTitleSql = sql<string | null>`(select ${indiePosts.title} from ${indiePosts} where ${indiePosts.id} = ${posts.indiePostId} and ${indieIsPublic})`;
const indieSlugSql = sql<string | null>`(select ${indiePosts.slug} from ${indiePosts} where ${indiePosts.id} = ${posts.indiePostId} and ${indieIsPublic})`;
const indieCoverSql = sql<string | null>`(select ${indiePostImages.url} from ${indiePostImages} where ${indiePostImages.postId} = ${posts.indiePostId} order by ${indiePostImages.sort}, ${indiePostImages.createdAt} limit 1)`;

/**
 * "개발자" 배지의 근거(목업 brow, postv 의 p.dev): 글쓴이가 공개 화면(내가 만든 게임)에 선 인디 게임을 하나라도 가졌는가.
 * 문턱은 인디 목록과 같은 isPublic(승인, 공개, 표지 있음)이다 — 목록에 없는 게임의 주인에게 배지가 서면 "어느 게임?" 에 답이 없다.
 * 신청만 한 사람(pending), 반려된 사람, 숨겨진 게임만 남은 사람은 아니다 — 배지는 "확인된 개발자" 라는 말이라 확인 안 된 것을 세지 않는다.
 * 관련 게임과 같은 이유로 join 이 아니라 줄마다 exists 하위 질의다. indie_posts_author_idx 를 타서 한 쪽 20줄이 질의 한 번 안에서 끝난다.
 */
const authorIsDeveloperSql = sql<boolean>`exists(select 1 from ${indiePosts} where ${indiePosts.authorUserId} = ${posts.authorUserId} and ${indieIsPublic})`;

/**
 * 도움왕의 근거(lib/community/constants 의 HELPER_MIN_ANSWERED). 글쓴이가 남의 질문/피드백 글 몇 개에 공개 댓글을 달았나.
 * 줄마다 하위 질의 하나라 한 쪽 20줄이 질의 한 번 안에서 끝난다(개발자 배지와 같은 이유). 질문 글끼리 같은 별칭을 쓰지 않게 q, c 로 부른다
 */
const authorIsHelperSql = sql<boolean>`((select count(distinct c.post_id) from ${postComments} c join ${posts} q on q.id = c.post_id where c.author_user_id = ${posts.authorUserId} and c.status = 'published' and q.category::text = 'qna' and q.author_user_id <> c.author_user_id) >= ${HELPER_MIN_ANSWERED}::int)`;

/** 메이커 꼬리표의 근거 — 글쓴이가 지금 멤버십 혜택을 받는가(services/membership 의 makerActiveSql). 개발자 배지와 같은 줄마다 exists 다 */
const authorIsMakerSql = makerActiveSql(posts.authorUserId);

export const rowColumns = {
  id: posts.id,
  category: posts.category,
  title: posts.title,
  spoiler: posts.spoiler,
  promoType: posts.promoType,
  authorName: authorNameSql,
  authorPhoto: users.avatarUrl,
  authorCrew: authorCrewSql(posts.authorUserId),
  authorIsDeveloper: authorIsDeveloperSql,
  authorIsMaker: authorIsMakerSql,
  authorIsHelper: authorIsHelperSql,
  createdAt: posts.createdAt,
  commentCount: posts.commentCount,
  likeCount: posts.likeCount,
  viewCount: posts.viewCount,
  gameTitle: gameTitleSql,
  gameSlug: gameSlugSql,
  gameCover: gameCoverSql,
  indieTitle: indieTitleSql,
  indieSlug: indieSlugSql,
  indieCover: indieCoverSql,
};

type Row = {
  id: string;
  category: PostCategory;
  title: string;
  spoiler: boolean;
  promoType: PromoType | null;
  authorName: string;
  authorPhoto: string | null;
  authorCrew: string | null;
  authorIsDeveloper: boolean;
  authorIsMaker: boolean;
  authorIsHelper: boolean;
  createdAt: Date;
  commentCount: number;
  likeCount: number;
  viewCount: number;
  gameTitle: string | null;
  gameSlug: string | null;
  gameCover: string | null;
  indieTitle: string | null;
  indieSlug: string | null;
  indieCover: string | null;
};

export function toRow({ gameTitle, gameSlug, gameCover, indieTitle, indieSlug, indieCover, authorPhoto, authorCrew, ...r }: Row): PostRowDto {
  return {
    ...r,
    authorAvatar: resolveAvatar(authorPhoto, parseCrewField(authorCrew)),
    href: postPath(r.id, r.category),
    game: gameTitle && gameSlug ? { title: gameTitle, href: gamePath(gameSlug), coverUrl: gameCover } : null,
    indie: indieTitle && indieSlug ? { title: indieTitle, slug: indieSlug, href: indiePath(indieSlug), coverUrl: indieCover } : null,
  };
}
