// 제목 검색 조건 — 검색 화면과 목록 필터가 같은 규칙을 써야 결과가 어긋나지 않는다.
import { sql, type SQL } from "drizzle-orm";
import { gameAliases, gameListStats, games } from "@/server/db/schema";
import { normalizeForSearch } from "@/lib/slug";
import { acronymPattern, buildPhrasePattern, PG_FLAVOR, subsequenceLike } from "@/lib/search/acronym";
import { expandNickname } from "@/lib/search/nicknames";
import { hltbRankExpr } from "./popularity-order";

export const TRGM_THRESHOLD = 0.25;
/**
 * 짧은 검색어의 유사도 문턱. trigram 은 글자가 적으면 한두 조각만 겹쳐도 값이 크게 나온다 —
 * 실측(2026-12-22): "스파6" 이 Spyro 와 Spider-Man 을 0.25 로 넘겼다.
 * 세 글자 이하는 오타를 낼 자리도 적어서, 문턱을 올려 잃는 것보다 엉뚱한 결과를 걷는 쪽이 크다.
 * 네 글자부터는 그대로 둔다 — 4 로 잡았더니 "해리포토"(해리포터의 오타)가 호그와트 레거시를 놓쳤다.
 */
export const SHORT_QUERY_MAX_CHARS = 3;
export const SHORT_QUERY_TRGM_THRESHOLD = 0.45;

/**
 * 일치의 급. 작을수록 위에 선다(titleOrder). 급을 나눈 이유는 줄임말이다 —
 * 예전에는 "부분 일치냐 아니냐" 뿐이라 "몬헌" 에 "데몬 헌터 팩" 이 몬스터 헌터와 같은 줄에 섰다.
 */
export const MATCH_RANK = {
  /** 제목이나 별칭과 통째로 같다 */
  exact: 0,
  /** 통칭 사전(lib/search/nicknames)이 가리킨 게임. 사람이 손으로 이은 것이라 글자 우연보다 믿는다 */
  nickname: 1,
  /** 제목이 검색어로 시작한다 */
  prefix: 2,
  /** 낱말 첫머리에서 이어진다(줄임말, lib/search/acronym) */
  acronym: 3,
  /** 제목 어딘가에 들어 있다 */
  partial: 4,
  /** 유사도만 넘겼다(오타) */
  fuzzy: 5,
} as const;

/** ILIKE 패턴 이스케이프 */
function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/**
 * 제목 둘(한글, 영문)과 그 게임의 별칭 가운데 **하나라도** 조건에 맞나. norm 은 정규화 컬럼, raw 는 원래 글이다.
 *
 * 별칭을 같은 조건에 접는 이유: 호출부(목록 필터, 검색)의 계약을 그대로 두기 위해서다.
 * 별칭을 따로 돌려주면 호출부마다 정렬을 다시 짜야 하고, 그 순간 서로 어긋난다.
 * 상관 EXISTS 로 쓴 것도 의도다 — 플래너가 작은 별칭 테이블을 먼저 훑고 준조인으로 붙일 수 있다.
 */
function anyField(test: (norm: SQL, raw: SQL) => SQL): SQL<boolean> {
  return sql<boolean>`(${test(sql`${games.titleEnNorm}`, sql`${games.titleEn}`)} or ${test(sql`${games.titleKoNorm}`, sql`${games.titleKo}`)} or exists (
    select 1 from ${gameAliases}
    where ${gameAliases.gameId} = ${games.id} and ${test(sql`${gameAliases.aliasNorm}`, sql`${gameAliases.alias}`)}
  ))`;
}

/**
 * 제목 검색 조건 — 정규화 컬럼(title_en_norm/title_ko_norm)과 검색 별칭(game_aliases)을 본다.
 * 원본 제목 대신 정규화본을 쓰므로 "엘든 링"/"엘든링", "철권8"/"철권 8" 이 같은 질의가 된다.
 *
 * hit = 글자로 맞았다(부분 일치, 줄임말, 통칭), score = trigram 유사도(오타 허용), rank = 일치의 급(MATCH_RANK).
 * 줄임말과 통칭은 낱말 경계가 필요해 원래 제목에 정규식을 건다. 저장해 둔 약어가 아니라 제목에서 바로 따지므로
 * 새로 등록된 게임도 그 순간부터 걸린다.
 */
export function titleMatch(term: string) {
  const norm = normalizeForSearch(term);
  const pattern = `%${escapeLike(norm)}%`;
  const partial = anyField((n) => sql`${n} like ${pattern}`);

  // 정규식 앞에 값싼 LIKE 를 세운다(and 는 왼쪽부터 따진다) — 글자가 순서대로 있지도 않은 행에는 정규식이 돌지 않는다
  const acronymRe = acronymPattern(norm);
  const acronymGate = subsequenceLike(norm);
  const acronym = acronymRe ? anyField((n, raw) => sql`(${n} like ${acronymGate} and ${raw} ~* ${acronymRe})`) : null;
  // 통칭을 푼 말은 풀이가 그대로 들어 있어야 하고, 뒤에 붙은 말만 줄임말 규칙을 탄다 — "바하4" 가 "Resident Evil 4" 에 닿는다
  const nicknames = expandNickname(norm).flatMap(({ phrase, rest }) => {
    const re = buildPhrasePattern(phrase, rest, PG_FLAVOR);
    const gate = `%${escapeLike(phrase)}%`;
    return re ? [anyField((n, raw) => sql`(${n} like ${gate} and ${raw} ~* ${re})`)] : [];
  });
  const nickname = nicknames.length > 0 ? sql<boolean>`(${sql.join(nicknames, sql` or `)})` : null;

  const hits = [partial, acronym, nickname].filter((c): c is SQL<boolean> => c !== null);
  // 별칭은 "제목에 없는 말"(시리즈명, 원작명, 약칭)이라 부분일치가 본줄기다.
  // 유사도까지 같이 보는 이유는 오타 때문이다 — "해리포토" 로도 걸려야 한다.
  const aliasScore = sql<number>`(
    select max(similarity(${gameAliases.aliasNorm}, ${norm}))
    from ${gameAliases} where ${gameAliases.gameId} = ${games.id}
  )`;
  // case 는 위에서부터 맞는 줄에서 멈춘다 — 비싼 정규식은 앞 급에서 안 걸린 행에만 돈다
  const rank = sql<number>`(case
    when ${anyField((n) => sql`${n} = ${norm}`)} then ${MATCH_RANK.exact}::int
    ${nickname ? sql`when ${nickname} then ${MATCH_RANK.nickname}::int` : sql``}
    when ${anyField((n) => sql`${n} like ${`${escapeLike(norm)}%`}`)} then ${MATCH_RANK.prefix}::int
    ${acronym ? sql`when ${acronym} then ${MATCH_RANK.acronym}::int` : sql``}
    when ${partial} then ${MATCH_RANK.partial}::int
    else ${MATCH_RANK.fuzzy}::int end)`;
  return {
    norm,
    hit: sql<boolean>`(${sql.join(hits, sql` or `)})`,
    // greatest 는 null 을 무시한다 — 별칭이 없는 게임(대다수)은 아래 subquery 가 null 이라 그냥 빠진다
    score: sql<number>`greatest(similarity(${games.titleEnNorm}, ${norm}), similarity(${games.titleKoNorm}, ${norm}), ${aliasScore})`,
    rank,
    threshold: norm.length <= SHORT_QUERY_MAX_CHARS ? SHORT_QUERY_TRGM_THRESHOLD : TRGM_THRESHOLD,
  };
}

type TitleMatch = ReturnType<typeof titleMatch>;

/**
 * "글자로 맞았거나 유사도가 문턱을 넘었다" 한 덩어리. **반드시 괄호로 감싸서** 돌려준다.
 *
 * 왜 함수로 두나: 이 조립을 호출부 두 곳(목록 필터, 검색)이 각자 하다가 검색 쪽에서 괄호를 빠뜨렸다
 * (2026-09-16). SQL 은 and 가 or 보다 세게 붙어서 `(본편 and 부분일치) or 유사도` 가 되고,
 * 유사도만 넘긴 DLC, 에디션, 번들이 본편 조건을 통째로 건너뛰었다 —
 * "호그와트 레거시" 검색이 9건이었고 그중 7건이 변형이었다.
 * 조각을 주고 조립을 맡기면 같은 실수가 다음 호출부에서 또 난다. 조립까지 여기서 끝낸다.
 */
export function titleMatches(m: Pick<TitleMatch, "hit" | "score" | "threshold">): SQL<boolean> {
  return sql<boolean>`(${m.hit} or ${m.score} >= ${m.threshold})`;
}

/**
 * 검색 결과의 순서. 급(rank)이 먼저고, 같은 급 안에서는 인기순이다 —
 * "몬헌" 에 걸린 몬스터 헌터 여러 편 가운데 사람들이 많이 찾는 편이 위에 서야 한다.
 * 유사도만 넘긴 줄(오타)은 인기보다 닮은 정도가 먼저다: 닮지도 않은 인기작이 오타 결과의 맨 위에 서면 안 된다.
 *
 * 인기 자리는 목록(/games)의 인기순과 같은 값을 읽는다(game_list_stats.min_rank, 없으면 HLTB 환산 자리).
 * 평가 수 환산은 뺐다 — 그 식은 목록 집계에 묶여 있고(list.ts reviewRankExpr), 여기서는 동점을 가르는 데만 쓰여 맨 평가 수로 충분하다.
 * 마지막은 짧은 제목이다: 같은 조건이면 부제가 덜 붙은 쪽이 본편에 가깝다.
 */
export function titleOrder(m: Pick<TitleMatch, "rank" | "score">): SQL[] {
  const stat = (col: SQL) => sql`(select ${col} from ${gameListStats} where ${gameListStats.gameId} = ${games.id})`;
  return [
    sql`${m.rank} asc`,
    sql`(case when ${m.rank} = ${MATCH_RANK.fuzzy}::int then ${m.score} else 0 end) desc`,
    sql`coalesce(${stat(sql`${gameListStats.minRank}`)}, ${hltbRankExpr()}) asc nulls last`,
    sql`${stat(sql`${gameListStats.maxReviews}`)} desc nulls last`,
    sql`${m.score} desc`,
    sql`char_length(${games.titleEn}) asc`,
    sql`${games.titleEn} asc`,
  ];
}

/** pg_trgm 확장이 없는 환경(undefined_function 42883) 판별 */
export function isMissingTrgm(err: unknown): boolean {
  const code = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
  return code === "42883";
}
