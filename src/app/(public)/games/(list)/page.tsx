// 전체 게임, 할인 게임 목록(기획서 v2.0 S-02, S-04) — 위 가로 필터 막대 + 정렬 + 쪽 번호.
// 2026-10-26 목업대로 왼쪽 필터 기둥을 위 막대로 옮겼다(game-filters/bar 머리 주석). 격자는 폭을 다 써 4열이다.
// 홈은 "오늘의 할인 12 + 최근 출시 12" 고정이라 카탈로그가 커져도 드러나지 않는다. 이 화면이 전수 열람 경로다.
// 필터 상태는 전부 쿼리스트링 → 서버 컴포넌트만으로 동작하고 주소를 그대로 공유할 수 있다.
//
// 보기 모양은 카드 하나다(2026-09-21). 카드와 리스트를 고르게 두던 칩을 걷었다 —
// 커버가 목록에서 게임을 알아보는 가장 빠른 단서라 리스트는 같은 값을 더 느리게 읽는 길이었고,
// 그 선택 하나를 주소, 쿠키, 프록시 되돌리기까지 끌고 다니는 값이 컸다.
//
// 쪽 번호로 넘긴다(2026-10-26, 기획서 v2.0 4.3: 24개 단위, 번호, 이전, 다음). 스크롤 이어 붙이기를 걷은 이유:
// 쪽이 주소(?page=)에 실려야 뒤로 가기, 공유한 링크가 같은 자리로 돌아온다. 이어 붙인 장은 주소에 없어서
// 상세에 들어갔다 돌아오면 첫 장부터 다시 내려가야 했다.
import type { Metadata } from "next";
import { Suspense } from "react";
import { GameCard, highlightFromFilter } from "@/components/game-card";
import { EmptyState } from "@/components/empty-state";
import { FilterIcon, GamepadIcon } from "@/components/ui/icons";
import { DbUnavailable } from "@/components/db-unavailable";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { type PersonalFilter } from "@/components/game-filters";
import { GameFilterBar } from "@/components/game-filters/bar";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { FilterStateProvider, PendingResults } from "@/components/game-filters/optimistic";
import { Pagination } from "@/components/pagination";
import { NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";
import { Page, PageHead } from "@/components/ui/page";
import { gamesHref, parseGenreValues, parsePlatformValues, type GamesQuery } from "@/lib/games-query";
import { GAMES_FILTER_MESSAGES } from "@/lib/games/messages";
import { PLATFORM_LABEL } from "@/lib/format";
import { isPlatformFamily, PLATFORM_FAMILY_LABEL, PLATFORM_ORDER } from "@/lib/platform";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { withListRobots } from "@/lib/seo/constants";
import { readGamesQuery } from "@/lib/games/read-query";
import { hasExplicitListFilter } from "@/lib/onboarding/query";
import { getMyListPreset } from "@/server/services/profiles";
import { getGameFacets, listGames, type FacetScope, type GameFacets, type GameListFilter } from "@/server/services/games";
import { getRunningSteamSale, type RunningSaleDto } from "@/server/services/sales";
import { FilterBarHold, GamesResultsSkeleton, ResultCountSkeleton } from "@/app/(public)/games/skeletons";
import { GameGridSkeleton } from "@/components/game-card-skeleton";

// Next 가 정적으로 읽는 값이라 리터럴이어야 한다 — 근거, 수치는 lib/cache 의 LIST_REVALIDATE_SECONDS 와 같게 유지
export const revalidate = 3600;

type Search = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Search> };

/** 화면 문구용 이름. 갈래면 "PC", 스토어면 "Steam" */
function platformFilterLabel(v: string): string {
  return isPlatformFamily(v) ? PLATFORM_FAMILY_LABEL[v] : PLATFORM_LABEL[v] ?? v;
}

/**
 * DB 가 안 열린 날의 선택지. 플랫폼은 고정 목록이라 그대로 세우고, 장르는 DB 에만 있어 비운다(빈 장르는 드롭다운째 안 선다).
 * 필터를 통째로 걷지 않는 이유(2026-10-13 사용자: "필터는 보여져야 되는 거 아님?"): 기둥이 사라지면 화면이 무너진 것으로 보이고,
 * 고른 조건이 그대로 보여야 다시 시도했을 때 무엇을 다시 묻는지 안다. 건수는 0 으로 두지만 기둥은 건수를 그리지 않는다.
 */
const OUTAGE_FACETS: GameFacets = { platforms: PLATFORM_ORDER.map((platform) => ({ platform, count: 0 })), genres: [], total: 0 };

/** 쿼리스트링 → 조회 필터. 읽는 규칙은 lib/games/read-query 한 곳이다 — 필터가 누른 순간 먼저 그릴 때도 같은 규칙으로 읽는다 */
const readQuery = readGamesQuery;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const f = readQuery(sp);
  const platforms = parsePlatformValues(f.platform).map(platformFilterLabel);
  const parts = [
    platforms.length > 0 ? platforms.join(", ") : null,
    parseGenreValues(f.genre).join(", ") || null,
    f.minDiscount ? `${f.minDiscount}% 이상 할인` : f.onSale ? "할인 중" : null,
    f.maxPrice !== undefined ? (f.maxPrice === 0 ? "무료" : `${f.maxPrice.toLocaleString("ko-KR")}원 이하`) : null,
    f.subscription ? "구독 포함" : null,
  ].filter(Boolean);
  const title = parts.length > 0 ? `게임 목록 | ${parts.join(" | ")}` : "게임 목록";
  // 거르기, 정렬, 쪽이 붙은 주소는 색인하지 않는다(lib/seo/constants 의 ROBOTS_DISALLOW 와 같은 이유)
  return withListRobots({ title }, sp);
}

/** 뭔가 걸러져 있는가 — 건수를 띄울지 정한다 */
function isFiltered(f: GameListFilter): boolean {
  return Boolean(
    f.q ||
      f.platform ||
      f.genre ||
      f.onSale ||
      f.event ||
      f.minDiscount !== undefined ||
      f.maxPrice !== undefined ||
      f.company ||
      f.subscription ||
      f.hideFree ||
      f.korean ||
      f.rig,
  );
}

/**
 * 필터 기둥은 따로 기다린다(2026-09-15). 페이지가 조회를 전부 기다린 뒤에야 첫 바이트가 나가면
 * 필터를 누르고 1초 가까이 화면이 멈춰 있는다 — 라우터는 그때까지 이동을 붙들고 있는다.
 * 조회 자체는 DB 에서 10~20ms 고 지연의 거의 전부가 Neon(us-east-1) 왕복이라,
 * 줄일 수 있는 것은 "기다리는 동안 보여 줄 것" 뿐이다. 껍데기는 즉시 내보내고 값이 필요한 자리만 감싼다.
 */
/**
 * 막대 안 결과 수(2026-12-29 시안 J: 결과 수는 정렬 옆, 조건 줄 오른쪽 끝). 전에는 결과 격자 위 제 줄이었다.
 * 목록 조회를 한 번 더 부르지만 실제 질의는 한 번이다 — listGames 가 같은 조건을 요청 안에서 묶는다(services/games/list 의 cache).
 * 그래서 Results 와 **같은 조건 객체**를 받는다. 건수가 제목(h2)인 이유는 아래 격자의 이름이 곧 "몇 개가 나왔나" 라서다.
 * DB 가 내려가 있으면 아무것도 세우지 않는다(사유는 결과 자리가 말한다)
 */
async function ResultCount({ filter }: { filter: GameListFilter }) {
  const result = await nullIfDbUnavailable(listGames(filter));
  if (!result) return null;
  return (
    <>
      <h2 className="whitespace-nowrap text-[15px] font-extrabold tabular-nums text-ink">{GAMES_FILTER_MESSAGES.resultCount(result.total)}</h2>
      {/* 정렬과 가르는 줄. 건수와 한 몸이다 — 건수를 못 세웠을 때(DB 내려감) 줄만 혼자 서지 않게 여기서 그린다. 좁은 화면은 둘이 다른 줄이라 걷는다 */}
      <span aria-hidden className="ml-3 hidden h-4 w-px bg-line-strong sm:block" />
    </>
  );
}

async function FilterBar({ filter, listFilter, personal }: { filter: GamesQuery; listFilter: GameListFilter; personal: PersonalFilter | null }) {
  // 세일 칩은 덤이다 — 판정이 실패해도 막대는 서야 해서 실패를 "세일 없음" 으로 접는다.
  // 장르 드롭다운의 후보는 이 목록 기준으로 센다(기획서 v2.0 p8) — 할인 게임 목록이면 할인 중인 게임만
  const scope: FacetScope = filter.onSale || filter.minDiscount !== undefined ? "sale" : "all";
  const [facets, sale] = await Promise.all([nullIfDbUnavailable(getGameFacets(scope)), getRunningSteamSale().catch((): RunningSaleDto | null => null)]);
  const genres = (facets ?? OUTAGE_FACETS).genres.map((g) => g.name);
  // "요즘 많이 찾는 장르" 칩은 걷었다(2026-12-29 사용자 "없애자") — 출시 예정(2026-10-27)에 이어 여기서도 뺀다. 장르 드롭다운이 같은 일을 한다.
  // 되살리면 services/games 의 getPopularGenres(최근 7일 조회 순)로 넷을 뽑아 넘긴다
  // 결과 수는 제 경계에서 기다린다 — 막대(장르 후보, 세일)가 목록 조회에 붙들리지 않게
  const count = (
    <Suspense fallback={<ResultCountSkeleton />}>
      <ResultCount filter={listFilter} />
    </Suspense>
  );
  return <GameFilterBar filter={filter} genres={genres} sale={sale} personal={personal} count={count} />;
}

async function Results({ filter }: { filter: GameListFilter }) {
  const result = await nullIfDbUnavailable(listGames(filter));
  if (!result) return <DbUnavailable retryHref={gamesHref(filter)} />;
  const highlight = highlightFromFilter(filter);

  // 쪽 번호를 손으로 고쳐 끝을 넘긴 주소 — 조건에는 게임이 있으니 "없다" 가 아니라 첫 쪽으로 돌려보낸다
  if (result.items.length === 0 && result.total > 0) {
    return <EmptyState icon={<GamepadIcon size={22} />} title="이 쪽에는 게임이 없어요" description="쪽 번호가 끝을 넘었어요." action={{ href: gamesHref(filter, { page: 1 }), label: "첫 쪽으로" }} />;
  }

  if (result.items.length === 0) {
    const filtered = isFiltered(filter);
    return (
      <EmptyState
        icon={<FilterIcon size={22} />}
        title="조건에 맞는 게임이 없어요"
        description={filtered ? "필터를 줄이면 더 많은 게임이 보여요." : "조건에 맞는 게임이 아직 없어요."}
        action={filtered ? { href: filter.all ? gamesHref({ all: true }) : ROUTES.game, label: "필터 초기화" } : { href: ROUTES.home, label: "홈으로" }}
      />
    );
  }

  return (
    <>
      {/* 결과 수는 막대 안 정렬 옆에 선다(위 ResultCount, 2026-12-29 시안 J) — 여기 제 줄은 걷었다 */}
      {/* 쪽 번호는 누른 순간 켜지고 목록은 흐려진 채 기다린다(ui/nav-pending). 쪽을 바꾸면 맨 위로 간다(Pagination 의 scroll) */}
      <NavPendingScope>
        <PendingRegion className="flex flex-col gap-8" skeleton={<GameGridSkeleton />}>
          {/* 타일 격자(2026-11-16, 닌텐도 e숍 벤치마킹) — 세로 커버 카드 4열. 홈, 검색과 같은 카드다 */}
          <ul className={HOME_GRID_CLASS}>
            {result.items.map((g, i) => (
              <li key={g.slug} className="enter-item" style={stagger(i)}>
                <GameCard game={g} variant={filter.sort === "release" ? "release" : "discount"} highlight={highlight} />
              </li>
            ))}
          </ul>
        </PendingRegion>
        <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(n) => gamesHref(filter, { page: n })} />
      </NavPendingScope>
    </>
  );
}

export default async function GamesPage({ searchParams }: Props) {
  const raw = readQuery(await searchParams);
  /*
   * 개인화는 거르지 않고 순서만 바꾼다(2026-11-16 사용자 "토글 없애고 알고리즘식으로, 필터 걸지 않고 개인화된 목록을 우선").
   * 조건을 하나도 안 걸고 온 사람에게만 취향 맞는 게임을 앞에 세운다(services/games/prefer-order). 주소에 조건이 있으면
   * 주소가 이긴다 — 공유받은 링크가 남의 취향으로 바뀌면 안 된다. 10-07 ~ 11-15 의 "내 취향" 토글(game-filters/personal-toggle)은 세우지 않는다.
   * 취향을 못 읽어도 목록은 서야 해서 실패는 "취향 없음" 으로 접는다.
   */
  // 주소에 조건이 있으면 취향을 아예 묻지 않는다(2026-12-29). 쓰지도 않을 값을 기다리느라 거르기를 누를 때마다 왕복 한 번(로컬 0.2초)이
  // 목록 조회 앞에 줄을 섰다 — 로그인하지 않은 사람도 장르 이름표 조회를 기다렸다
  const preset = hasExplicitListFilter(raw) ? null : await getMyListPreset().catch(() => null);
  const query: GamesQuery = raw;
  const filter: GameListFilter = preset !== null ? { ...raw, prefer: preset.prefer } : raw;
  const personal: PersonalFilter | null = null;

  return (
    <Page gap={18}>
      <PageHead menuScreen title={query.onSale ? "할인 게임" : "전체 게임"} />

      {/* 막대를 누른 순간 막대와 걸린 조건이 새 조건으로 먼저 바뀌고, 목록은 흐려진 채 기다린다(game-filters/optimistic).
          왼쪽 진열대 메뉴는 걷었다(2026-11-16 같은 날 사용자 "필요없다") — 위 막대 하나가 거르는 자리다 */}
      <FilterStateProvider filter={query}>
        {/* 막대에는 키를 주지 않는다 — 다시 세우면 고른 값이 뼈대로 한 번 사라졌다 돌아온다 */}
        <Suspense fallback={<FilterBarHold />}>
          <FilterBar filter={query} listFilter={filter} personal={personal} />
        </Suspense>
        {/* 막대 아래 "걸린 조건" 줄은 걷었다(2026-12-29 사용자 "이건 왜 나옴", "이것도 안 나오게"). 막대에 제 칸이 없는 조건(할인율, 가격 상한, 구독 등)은
            막대 안에 켜진 체크로 선다(game-filters/bar 의 extra) — 걸린 것이 보이고, 눌러서 풀 수 있어야 한다 */}

        <PendingResults className="flex min-w-0 flex-col gap-6" skeleton={<GamesResultsSkeleton />}>
          {/* 결과 자리에 따로 기다림 경계(Suspense)를 두지 않는다(2026-12-15 사용자 "로딩이 2번씩 나오는 것도 체크").
              경계가 있으면 화면 로딩(loading.tsx)의 동그라미가 걷힌 뒤 막대 아래에서 동그라미가 한 번 더 돌았다.
              처음 들어올 때는 loading.tsx 한 번으로 기다리고, 조건을 바꿀 때는 옛 목록이 흐려진 채(PendingResults) 새 목록을 기다린다 —
              전에 키 바뀐 경계를 둔 이유("눌러도 아무 일 없어 보인다")는 막대가 먼저 바뀌고 목록이 흐려지는 것(optimistic)이 맡는다 */}
          <Results filter={filter} />
        </PendingResults>
      </FilterStateProvider>
    </Page>
  );
}
