// Metacritic 어댑터 — 설계서 §4.1/§10 (평점 2순위). 사이트 프론트엔드가 쓰는 backend.metacritic.com JSON 을 그대로 사용.
//   검색: /finder/metacritic/search/<q>/web?mcoTypeId=13  |  단건: /composer/metacritic/pages/games/<slug>/web
//   apiKey 는 사이트 HTML 에 공개된 프론트엔드 키(비밀 아님). 키가 바뀌면 이 파일 상수만 갱신(§10). 차단 시 §11-5: OpenCritic 만 표기.
// PoC(2026-09-11): elden-ring / baldurs-gate-3 / hades / hollow-knight-silksong 4건 점수 확인.
import { z } from "zod";
import { AdapterError, NotFoundError, type MetaAdapter, type MetaSnapshot, type SearchCandidate } from "./types";
import { createHttpClient, notFoundAs } from "./http";

export const METACRITIC_BACKEND_URL = "https://backend.metacritic.com";
export const METACRITIC_SITE_URL = "https://www.metacritic.com/game";
/** 사이트 HTML 에 노출된 프론트엔드 apiKey */
export const METACRITIC_API_KEY = "1MOZgmNFxvmljaQR1X9KAij9Mo4xAY3u";
/** finder 의 mcoTypeId: 13 = game-title */
const GAME_TYPE_ID = 13;
const SEARCH_LIMIT = 10;
/** 유저 점수는 10점 척도에 소수 한 자리다. 10을 곱해 평론가 점수와 같은 0~100 정수로 맞춘다(되돌릴 때 손실 없음) */
const USER_SCALE_TO_100 = 10;

// ---- 응답 스키마 ----
const scoreSummarySchema = z.object({ score: z.number().nullable().optional(), reviewCount: z.number().nullable().optional() });

const searchSchema = z.object({
  data: z.object({
    items: z
      .array(
        z.object({
          typeId: z.number().optional(),
          title: z.string(),
          slug: z.string(),
          criticScoreSummary: scoreSummarySchema.nullable().optional(),
        }),
      )
      .default([]),
  }),
});

const composerSchema = z.object({
  components: z
    .array(
      z.object({
        meta: z.object({ componentName: z.string().optional() }).optional(),
        data: z
          .object({
            item: z
              .object({
                title: z.string().optional(),
                slug: z.string().optional(),
                criticScoreSummary: scoreSummarySchema.nullable().optional(),
                // user-score-summary 컴포넌트는 item 자체가 점수 요약이다(score 0~10, reviewCount)
                score: z.number().nullable().optional(),
                reviewCount: z.number().nullable().optional(),
                genres: z.array(z.object({ name: z.string().nullable().optional() })).nullable().optional(),
              })
              .nullable()
              .optional(),
          })
          .nullable()
          .optional(),
      }),
    )
    .default([]),
});

// ---- 순수 파서 ----

export function metacriticGameUrl(slug: string): string {
  return `${METACRITIC_SITE_URL}/${slug}/`;
}

/** composer 응답 → MetaSnapshot. product 컴포넌트가 없으면 게임 없음(404 대신 200 으로 옴). 점수 0/null 은 "점수 없음(tbd)" */
export function parseMetacriticGame(raw: unknown, slug: string): MetaSnapshot {
  const parsed = composerSchema.safeParse(raw);
  if (!parsed.success) throw new AdapterError(`Metacritic 응답 형식 오류: ${parsed.error.message}`, "metacritic", false);
  const item = parsed.data.components.find((c) => c.meta?.componentName === "product")?.data?.item;
  // 없다고 분명히 답한 것이라 NotFoundError 로 던진다 — 연속으로 세어 대상에서 뺀다(sync/missing-refs).
  // 2026-12-04 실측: 사이트에서 다른 주소로 합쳐진 게임(the-last-camp-dawn, 301)도 API 는 이렇게 답한다
  if (!item) throw new NotFoundError(`Metacritic 게임 없음: ${slug}`, "metacritic");
  const score = item.criticScoreSummary?.score;
  const metacritic = typeof score === "number" && score > 0 ? Math.round(score) : null;
  const genres = (item.genres ?? []).map((g) => g.name?.trim() ?? "").filter(Boolean);
  // 유저 점수는 product 가 아니라 user-score-summary 컴포넌트에 있다. 같은 응답이라 요청을 더 쓰지 않는다.
  // 매긴 사람이 없거나(tbd) 점수가 0 이면 없는 것으로 친다 — 평론가 점수와 같은 규칙
  const user = parsed.data.components.find((c) => c.meta?.componentName === "user-score-summary")?.data?.item;
  const userScore = user?.score;
  const userCount = user?.reviewCount ?? 0;
  const metacriticUser = typeof userScore === "number" && userScore > 0 && userCount > 0 ? { value: Math.round(userScore * USER_SCALE_TO_100), count: userCount } : null;
  return { scores: { metacritic }, metacriticUser, ...(genres.length ? { genres } : {}) };
}

/** finder 응답 → 후보 (typeId 13 = 게임만). externalId = slug */
export function parseMetacriticSearch(raw: unknown): SearchCandidate[] {
  const parsed = searchSchema.safeParse(raw);
  if (!parsed.success) throw new AdapterError(`Metacritic 검색 응답 형식 오류: ${parsed.error.message}`, "metacritic", false);
  return parsed.data.data.items
    .filter((i) => i.typeId === undefined || i.typeId === GAME_TYPE_ID)
    .map((i) => ({ externalId: i.slug, title: i.title.trim(), url: metacriticGameUrl(i.slug) }));
}

// ---- 네트워크 ----

const http = createHttpClient({
  source: "metacritic",
  label: "Metacritic",
  onStatus: notFoundAs("metacritic", (ctx) => `Metacritic 게임 없음 (${ctx})`),
});

export const metacriticAdapter: MetaAdapter = {
  source: "metacritic",
  minIntervalMs: 3000,

  async search(query: string): Promise<SearchCandidate[]> {
    const u = new URL(`${METACRITIC_BACKEND_URL}/finder/metacritic/search/${encodeURIComponent(query)}/web`);
    u.searchParams.set("apiKey", METACRITIC_API_KEY);
    u.searchParams.set("mcoTypeId", String(GAME_TYPE_ID));
    u.searchParams.set("limit", String(SEARCH_LIMIT));
    return parseMetacriticSearch(await http.json(u.toString()));
  },

  async fetch(slug: string): Promise<MetaSnapshot> {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new AdapterError(`Metacritic slug 형식 오류: ${slug}`, "metacritic", false);
    const u = new URL(`${METACRITIC_BACKEND_URL}/composer/metacritic/pages/games/${slug}/web`);
    u.searchParams.set("apiKey", METACRITIC_API_KEY);
    return parseMetacriticGame(await http.json(u.toString()), slug);
  },
};
