// 출시예정 화면 — "무엇을 기다리나" 에 답하는 축.
//
// 목록(/games)의 최신 출시순과 갈라 둔 이유: 그 화면은 "무엇이 나왔나" 를 묻는다.
// 한 정렬에 겹쳐 두면 아직 못 사는 게임이 첫 페이지를 차지해 둘 다 못 읽는다.
//
// **보기는 하나다**(2026-12-30). 달을 가리지 않고 날짜순으로 게임 카드가 이어지고, 날짜는 카드마다 한 번 적힌다.
// 그 전에는 "전체 보기 | 월별 보기" 둘이었고 월별은 달 탭, 이달의 기대작, 날짜별 묶음 줄이었다. 걷은 이유:
//   - 날짜 표현이 석 달 동안 세 번 바뀌고도(카드, 날짜 칸이 있는 줄, 날짜별 묶음) 계속 불편했다. 시안을 스무 개 넘게 그려도
//     답이 안 나온 까닭은 모양이 아니라 묶음 자체였다 — 사람이 묻는 것은 "이 게임이 언제 나오나" 이지 "그날 무엇이 나오나" 가 아니다.
//   - Steam, OpenCritic, Metacritic, TMDB 의 출시 예정 화면도 달 탭과 날짜 머리 없이 줄마다 날짜를 적는다(같은 날 캡처로 확인).
//   - 사용자: "날짜별로 볼 이유가 있나", "그냥 우리 게임카드 형태로", "월별 보기도 굳이, 탭 나눈 것도 없애줘", "전체 보기 문구 자체도 없애줘".
// 옛 주소(?month=, ?view=month)로 들어와도 같은 화면이 선다 — 그 값은 읽지 않는다.
// 달 단위가 없어져 "이달의 기대작" 줄도 같이 걷혔다(되살리려면 달 구분 없는 기대작 줄로 다시 짜야 한다).
//
// 목록(/games)과 같은 격자, 같은 카드를 쓴다(2026-09-21). 이 화면만 다른 모양이면 같은 게임이 화면마다
// 다르게 생겨서, 목록에서 기억한 그림을 여기서 다시 찾아야 한다.
import type { Metadata } from "next";
import { withListRobots } from "@/lib/seo/constants";
import { Suspense } from "react";
import { DbUnavailable } from "@/components/db-unavailable";
import { GameCard } from "@/components/game-card";
import { Pagination } from "@/components/pagination";
import { NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";
import { UpcomingRow } from "@/components/upcoming-row";
import { UpcomingPendingSkeleton } from "@/components/upcoming-skeleton";
import { UpcomingTba } from "@/components/upcoming-tba";
import { Page } from "@/components/ui/page";
import { UpcomingPicks } from "@/components/upcoming-picks";
import { formatReleaseDay } from "@/lib/format";
import { firstParam, MAX_PARAM_LEN } from "@/lib/games-query";
import { UPCOMING_MESSAGES as M, upcomingAddonParentText, upcomingCountText } from "@/lib/games/messages";
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { hasUpcomingFilter, readUpcomingFilter, upcomingHref, type UpcomingFilter } from "@/lib/games/upcoming";
import { Collapsible } from "@/components/ui/collapsible";
import { UpcomingFilterBar } from "@/components/upcoming-filter-bar";
import { stagger } from "@/lib/motion";
import { nullIfDbUnavailable } from "@/lib/db-errors";
import { ROUTES } from "@/lib/routes";
import { getUpcomingAllPage, getUpcomingMonthPicks, getUpcomingAddons, getUpcomingGenres, getUpcomingMonths, UPCOMING_PAGE_SIZE } from "@/server/services/games";
import { EmptyState } from "@/components/empty-state";
import { CalendarIcon } from "@/components/ui/icons";

// Next 가 정적으로 읽는 값이라 리터럴이어야 한다 — lib/cache 의 LIST_REVALIDATE_SECONDS 와 같게 유지
export const revalidate = 3600;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// 쪽이 붙은 주소는 색인하지 않는다(lib/seo/constants 의 ROBOTS_DISALLOW)
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return withListRobots({ title: M.title, description: M.lead }, await searchParams);
}

/** 주소의 page 는 사람이 손으로 고치는 값이라 무엇이 와도 1 이상 정수로 떨어뜨린다 */
function readPage(raw: string | undefined): number {
  const n = Number(raw?.slice(0, MAX_PARAM_LEN));
  return Number.isFinite(n) && n > 1 ? Math.floor(n) : 1;
}

/**
 * 날짜순 카드. 기대작(화면 맨 위, UpcomingPage 가 세운다)으로 선 게임은 여기서 뺀다 — 한 화면에 같은 카드가 두 번 서지 않게.
 * 쪽마다 걸러서 그 게임이 든 쪽은 카드가 조금 적다(쪽 수는 그대로 전체 건수로 센다 — 넷을 빼려고 쪽 나눔 질의를 따로 두지 않는다).
 * 기대작 조회는 화면과 같은 캐시 조각이라 두 번 불러도 질의는 한 번이다
 */
async function AllGames({ total, page, filter, pickMonth }: { total: number; page: number; filter: UpcomingFilter; pickMonth: string | undefined }) {
  const loaded = await nullIfDbUnavailable(Promise.all([getUpcomingAllPage(page, filter), pickMonth ? getUpcomingMonthPicks(pickMonth, filter) : Promise.resolve([])]));
  if (!loaded) return <DbUnavailable retryHref={upcomingHref({}, filter)} />;
  const [pageItems, picks] = loaded;
  if (pageItems.length === 0) return <EmptyState icon={<CalendarIcon size={22} />} title={M.emptyFiltered} />;
  const picked = new Set(picks.map((e) => e.game.slug));
  const items = pageItems.filter((e) => !picked.has(e.game.slug));
  const totalPages = Math.max(Math.ceil(total / UPCOMING_PAGE_SIZE), 1);
  const card = (entry: (typeof items)[number]) => (
    <GameCard game={entry.game} variant="release" releaseText={formatReleaseDay(entry.releaseDate)} releaseDay={entry.releaseDate.slice(0, 10)} />
  );
  return (
    <div className="flex flex-col gap-8">
      <ul className={HOME_GRID_CLASS}>
        {items.map((entry, i) => (
          <li key={entry.game.slug} className="enter-item" style={stagger(i)}>
            {card(entry)}
          </li>
        ))}
      </ul>
      <Pagination page={page} totalPages={totalPages} hrefFor={(n) => upcomingHref({ page: n }, filter)} />
    </div>
  );
}

/**
 * 결과 수. 게임 목록 막대의 건수와 같은 글자, 같은 자리다(정렬 왼쪽, 가르는 줄).
 * 구역 제목("전체 보기"), 보기 전환 칩, 한 줄 설명은 걷었다(2026-12-30 사용자 "문구 자체도 없애줘", "문구 제거") — 보기가 하나라 이름 붙일 것이 없다
 */
function ResultCount({ total }: { total: number }) {
  return (
    <>
      <h2 className="whitespace-nowrap text-[15px] font-extrabold tabular-nums text-ink">{upcomingCountText(total)}</h2>
      <span aria-hidden className="ml-3 hidden h-4 w-px bg-line-strong sm:block" />
    </>
  );
}

/**
 * 기다리는 추가 콘텐츠(2026-10-12). 조건과 상관없이 늘 같은 줄이다 — 출시 전 DLC 는 마흔 남짓이라
 * 달로 쪼개면 칸마다 한두 장이 된다(services/games/upcoming-addons). 담을 것이 없으면 마디째 세우지 않는다.
 * 목록 아래에 둔다: 이 화면의 본론은 "어떤 게임이 나오나" 이고 DLC 는 그 곁가지다.
 */
async function UpcomingAddons() {
  // DLC 줄은 곁가지라 DB 가 안 열린 날엔 줄째 안 세운다 — 안내는 목록 자리 하나로 충분하다
  const addons = await nullIfDbUnavailable(getUpcomingAddons());
  if (!addons || addons.length === 0) return null;
  // 2026-10-27 카드 격자에서 접는 줄 목록으로(사용자: "위처럼 목록 형태가 깔끔하고, 출시일 미정처럼 접었다 펼 수 있게, 기본은 접힘").
  // 출시일 미정 상자(upcoming-tba)와 같은 상자, 같은 줄(UpcomingRow)이다. 줄의 둘째 줄에 본편 이름을 먼저 적는다
  return (
    <div className="rounded-[var(--radius-md)] bg-surface-2 px-4 py-3 sm:px-5">
      <Collapsible id="upcoming-addons-heading" size="sub" title={M.addonsTitle} note={`${upcomingCountText(addons.length)} | ${M.addonsNote}`}>
        <ul className="flex flex-col gap-2.5" aria-labelledby="upcoming-addons-heading">
          {addons.map((entry) => (
            <li key={entry.game.slug}>
              <UpcomingRow entry={entry} subtitle={entry.parentTitle ? upcomingAddonParentText(entry.parentTitle) : undefined} />
            </li>
          ))}
        </ul>
      </Collapsible>
    </div>
  );
}

export default async function UpcomingPage({ searchParams }: Props) {
  // 주소부터 읽는다 — 그래야 Next 가 이 화면을 요청 때 그리는 화면으로 알고 빌드 때 미리 그리지 않는다.
  // 질의를 먼저 보내면 빌드가 DB 를 친다. 캐시 없는 빌드 머신에서 DB 가 안 열리면 배포가 통째로 실패한다(2026-10-13 실측)
  const sp = await searchParams;
  const page = readPage(firstParam(sp.page));
  const filter = readUpcomingFilter(sp);
  const loaded = await nullIfDbUnavailable(Promise.all([getUpcomingMonths(filter), getUpcomingGenres()]));
  if (!loaded) {
    return (
      <Page gap={20}>
        <h1 className="sr-only">{M.title}</h1>
        <DbUnavailable retryHref={ROUTES.upcoming} />
      </Page>
    );
  }
  const [months, genres] = loaded;
  const total = months.reduce((n, m) => n + m.total, 0);
  // 기대작은 첫 쪽에만, 조건이 없을 때만 선다(조건을 걸면 조회가 빈 배열을 준다). 가장 가까운 달의 것이다 — 달 탭은 없어졌지만 기준은 전과 같다
  const pickMonth = months[0]?.key;
  const picks = page === 1 && pickMonth ? ((await nullIfDbUnavailable(getUpcomingMonthPicks(pickMonth, filter))) ?? []) : [];
  // 조건이 바뀌면 경계를 새로 세운다 — 같은 열쇠면 React 가 옛 결과를 새 결과가 올 때까지 둔다(games/page 와 같은 이유)
  const filterKey = JSON.stringify(filter);

  // 한 화면을 틀 하나로 감싼다 — 막대, 쪽 번호 어느 것을 눌러도 같은 결과 자리(PendingRegion)가 흐려진다
  return (
    <NavPendingScope>
      {/* 틈 20: 머리, 막대, 목록이 30 씩 떨어져 "컨텐츠끼리 공백이 너무 많다"(2026-10-28 사용자) */}
      <Page gap={20}>
        {/* 제목은 하위 메뉴 띠가 말한다(2026-11-20, 11-23 사용자 "각 화면 타이틀 지우라니까"). h1 은 낭독기, 검색 로봇용으로 남긴다 */}
        <h1 className="sr-only">{M.title}</h1>

        {/* 순서는 기대작, 검색과 필터, 목록이다(2026-12-30 사용자가 고른 시안 S2, T2). 기대작을 막대 아래 목록 위에 두었을 때는
            제목만 얹어도, 판으로 묶어도, 구분선과 "날짜순 전체" 제목을 달아도 "구별이 안 된다", "어색하다" 였다.
            막대를 사이에 두면 막대가 경계가 되고 개수와 정렬이 목록 바로 위에 붙어 목록에 이름이 필요 없다. 줄은 긋지 않고 간격(mb-5)만 넓힌다 */}
        {picks.length > 0 && pickMonth && (
          <div className="mb-5">
            <UpcomingPicks picks={picks} monthKey={pickMonth} />
          </div>
        )}

        <UpcomingFilterBar filter={filter} genres={genres} count={<ResultCount total={total} />} />

        <PendingRegion className="flex flex-col gap-5" skeleton={<UpcomingPendingSkeleton />}>
          {/* 따로 기다림 경계를 두지 않는다 — 화면 로딩 뒤 동그라미가 한 번 더 돌았다(games/page 의 Results 주석). 조건, 쪽을 바꿀 때는 PendingRegion 이 흐린다 */}
          <section aria-label={M.title}>
            <AllGames total={total} page={page} filter={filter} pickMonth={pickMonth} />
          </section>

          {/* 출시일 미정 상자. 월별 보기에만 서던 것을 보기를 하나로 합치며 이리 옮겼다(2026-12-30) — 날짜 있는 게임이 없을 때 미정 게임이 유일한 답일 수 있다 */}
          <Suspense key={`tba:${filterKey}`} fallback={null}>
            <UpcomingTba filter={filter} />
          </Suspense>
        </PendingRegion>

        {/* 추가 콘텐츠 줄은 조건과 상관없는 곁가지라 조건을 걸면 걷는다 — 거른 목록 아래에 안 거른 줄이 서면 필터가 안 먹은 것처럼 읽힌다 */}
        {!hasUpcomingFilter(filter) && (
          <Suspense fallback={null}>
            <UpcomingAddons />
          </Suspense>
        )}

        {/* 출시일 기준 각주는 걷었다(2026-10-28 사용자) — 기준은 upcoming 서비스 주석에 남는다 */}
      </Page>
    </NavPendingScope>
  );
}
