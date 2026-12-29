// 홈 "이야기 화면" 히어로가 읽는 것(lib/home/talk) — 최근에 의견이 달린 공개 인디 게임 몇과 그 의견들.
// 의견 달린 게임이 모자라면 의견 없는 공개 게임(최근 등록 순)으로 채운다. 그 게임은 화면에서 빈 대화("아직 의견이 없습니다.")로 선다 —
// 의견 달린 게임만 뽑으면 오픈 직후에는 이야기 홈이 아예 안 선다(2026-12-29 사용자가 빈 대화 화면을 보고 "이렇게 가자").
//
// 홈 페이지 ISR 에 얹힌다(read.ts 의 홈 줄과 같다). 의견을 쓰는 경로가 홈을 밀지 않으므로 새 의견은 길어야 한 시간 뒤에 선다 —
// 여기는 "방금 달린 말" 을 중계하는 자리가 아니라 어떤 말이 오가는지 보여 주는 자리라 그 늦음을 받아들인다.
// 왕복은 둘이다(모자라 채울 때만 셋): 게임 목록, 그리고 그 게임들의 의견과 그림(나란히).
// 커버를 select 안 부분 질의로 받지 않는 이유: 한 표만 읽는 select 에서는 칸 이름에 표 이름이 안 붙어
// `post_id = id` 가 안쪽 표의 id 로 풀린다(2026-12-29 실측: 셋 다 null 이 왔다).
import "server-only";
import { and, asc, desc, eq, inArray, max, notInArray } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { indiePostComments, indiePostImages, indiePosts, users } from "@/server/db/schema";
import { authorCrewSql, authorNameSql } from "@/server/services/community/columns";
import { parseCrewField, resolveAvatar } from "@/lib/crew/avatar";
import { HOME_TALK_COMMENTS, HOME_TALK_GAMES, HOME_TALK_GAMES_MIN, talkLine, type HomeTalkGame } from "@/lib/home/talk";
import { isPublic } from "./read";

/** 의견 질의의 윗선. 셋의 의견을 한 번에 받아 게임별로 최근 몇 개만 남긴다 — 의견이 몰린 게임 하나가 다 먹지 않을 만큼만 넉넉히 */
const COMMENT_FETCH_LIMIT = 120;

export async function listHomeTalk(): Promise<HomeTalkGame[]> {
  const db = getDb();
  // 의견 표에서 출발해 글로 잇는다. 글 표에서 출발해 "마지막 의견 시각" 을 부분 질의로 세우면 표 이름이 안 붙어 엉뚱한 칸을 본다(머리말)
  const lastAt = max(indiePostComments.createdAt);
  const columns = { id: indiePosts.id, slug: indiePosts.slug, title: indiePosts.title, tagline: indiePosts.tagline, developerName: indiePosts.developerName };
  const talked = await db
    .select(columns)
    .from(indiePostComments)
    .innerJoin(indiePosts, eq(indiePosts.id, indiePostComments.postId))
    .where(and(isPublic, eq(indiePostComments.status, "published")))
    .groupBy(indiePosts.id)
    .orderBy(desc(lastAt))
    .limit(HOME_TALK_GAMES);
  // 모자란 만큼 의견 없는 공개 게임으로 채운다. 의견 달린 게임이 늘 앞에 선다
  const filler =
    talked.length < HOME_TALK_GAMES
      ? await db
          .select(columns)
          .from(indiePosts)
          .where(and(isPublic, talked.length > 0 ? notInArray(indiePosts.id, talked.map((p) => p.id)) : undefined))
          .orderBy(desc(indiePosts.createdAt))
          .limit(HOME_TALK_GAMES - talked.length)
      : [];
  const posts = [...talked, ...filler];
  if (posts.length < HOME_TALK_GAMES_MIN) return [];

  const ids = posts.map((p) => p.id);
  // 의견과 그림은 서로 기다릴 일이 없다 — 나란히 묻는다
  const [rows, images] = await Promise.all([
    db
      .select({
        id: indiePostComments.id,
        postId: indiePostComments.postId,
        body: indiePostComments.body,
        authorName: authorNameSql,
        authorPhoto: users.avatarUrl,
        authorCrew: authorCrewSql(indiePostComments.authorUserId),
      })
      .from(indiePostComments)
      .innerJoin(users, eq(users.id, indiePostComments.authorUserId))
      .where(and(inArray(indiePostComments.postId, ids), eq(indiePostComments.status, "published")))
      .orderBy(desc(indiePostComments.createdAt))
      .limit(COMMENT_FETCH_LIMIT),
    db
      .select({ postId: indiePostImages.postId, url: indiePostImages.url })
      .from(indiePostImages)
      .where(inArray(indiePostImages.postId, ids))
      .orderBy(asc(indiePostImages.sort), asc(indiePostImages.createdAt)),
  ]);

  const games = posts.flatMap(({ id, ...p }) => {
    // 첫 장이 커버다(read.ts 의 toCards 와 같은 규칙)
    const cover = images.find((i) => i.postId === id)?.url;
    // 최근 것부터 왔다. 몇 개만 남기고 화면이 읽는 순서(오래된 것부터)로 뒤집는다
    const comments = rows
      .filter((r) => r.postId === id)
      .slice(0, HOME_TALK_COMMENTS)
      .reverse()
      .map((r) => ({ id: r.id, body: talkLine(r.body), authorName: r.authorName, avatar: resolveAvatar(r.authorPhoto, parseCrewField(r.authorCrew)) }))
      .filter((c) => c.body.length > 0);
    // 의견이 없어도 세운다(빈 대화). 커버가 없으면 뺀다
    return cover ? [{ ...p, coverUrl: cover, comments }] : [];
  });
  return games.length < HOME_TALK_GAMES_MIN ? [] : games;
}
