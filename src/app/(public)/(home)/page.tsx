// 2026-12-29 히어로를 이야기 화면(시안 2안, components/home/talk)과 기존 판 둘로 세우고 임시 단추로 고르게 했다(사용자: "버전을 나눠서 버튼으로").
// 홈(기획서 v2.0 S-01, 목업 v66) — 히어로, 오늘의 할인 4, 출시 예정 4 (풀 라우트 캐시 1h + 태그 home)
// 2026-12-29 맨 아래 인디 줄을 걷었다(사용자: "맨 밑 인디게임 영역은 없애줘") — 이야기 화면이 위에서 인디를 보여 준다.
// 그 줄 첫 칸이던 인디 광고 자리도 홈에서 같이 빠졌다. listIndieForHome, homeIndieAd, ui/rail 은 남아 있다 — 되살리면 마디만 다시 얹는다.
//
// 2026-10-26 목업 순서로 다시 세웠다(사용자: "메인화면도 목업이랑 다르다", "모든 화면 최대한 동일하게").
// 스토어 차이 줄과 스팀 세일 배너도 10-27 에 걷었다(사용자). HomeData.storeDeals, getRunningSteamSale, home-sale-banner 는 남아 있다.
// 2026-10-27 사용자 지시로 인기 게임 순위와 장르 바로가기, 곧 할인 마감, 뉴스 줄을 홈에서 걷었다("없애주라").
// 인기 순위와 장르는 기획서 S-01 의 "인기 게임·장르" 항목이지만 사용자가 뺐다 — 다시 세우지 않는다.
// 부품(home/ranking, home/ending-soon, news-list)과 HomeData 의 popular, endingSoon, latestNews 는 남겨 두었다 — 되살리면 마디만 다시 얹는다.
// 만 원 이하 줄과 최근 출시 줄은 내렸다: 앞의 할인 줄과 출시 예정 줄이 같은 질문에 답한다.
import Link from "next/link";
import { GameCard } from "@/components/game-card";
import { HomeDeals } from "@/components/home-deals";
import { EmptyNote, EmptyState } from "@/components/empty-state";
import { CalendarIcon, TagIcon } from "@/components/ui/icons";
import { DbUnavailable } from "@/components/db-unavailable";
import { Page, SectionHead } from "@/components/ui/page";
import { HomeHero, HomeSearchForm } from "@/components/home/hero";
import { HomeTalk } from "@/components/home/talk";
import { HomeVersionView } from "@/components/home/version-switch";
import { cn } from "@/lib/cn";
import { HOME_FOUR_GRID_CLASS, HOME_FOUR_ITEM_CLASS } from "@/lib/games/grid";
import { HOME_TOP_LIMIT } from "@/lib/home/rows";
import { formatReleaseDay } from "@/lib/format";
import { HOME_MESSAGES as M } from "@/lib/home/messages";
import { homeDbFailure, type HomeDbFailure } from "@/lib/home/db-failure";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { getHomeData, getUpcomingSoon, type UpcomingEntry } from "@/server/services/games";
import { listHomeTalk } from "@/server/services/indie";
import type { HomeTalkGame } from "@/lib/home/talk";

// Next 가 정적으로 읽는 값이라 리터럴이어야 한다 — 근거, 수치는 lib/cache 의 LIST_REVALIDATE_SECONDS 와 같게 유지
export const revalidate = 3600;

/** DB 가 안 열릴 때 홈 셸만 세우는 빈 값 */
const EMPTY_HOME = {
  discounts: [],
  endingSoon: [],
  recentReleases: [],
  latestNews: [],
  storeDeals: [],
  popular: [],
  budget: [],
};

type HomeData = Awaited<ReturnType<typeof getHomeData>>;

/** DB 가 안 열릴 때: 운영 실행 중이면 던져 직전 캐시를 지키고, 빌드와 개발에서는 빈 셸로 접는다(lib/home/db-failure) */
async function loadHomeData(): Promise<{ data: HomeData; dbFailure: HomeDbFailure | null }> {
  try {
    return { data: await getHomeData(), dbFailure: null };
  } catch (e) {
    console.error("[home] 데이터 조회 실패:", e instanceof Error ? e.message : String(e));
    const mode = homeDbFailure({ nodeEnv: process.env.NODE_ENV, nextPhase: process.env.NEXT_PHASE });
    if (mode === "rethrow") throw e;
    return { data: { ...EMPTY_HOME }, dbFailure: mode };
  }
}

/** 이야기 화면 히어로(시안 2안)의 게임 셋과 의견. 실패하거나 모자라면 빈 배열 — 그때는 기존 히어로만 선다 */
async function loadTalk(): Promise<HomeTalkGame[]> {
  try {
    return await listHomeTalk();
  } catch (e) {
    console.error("[home] 이야기 화면 조회 실패:", e instanceof Error ? e.message : String(e));
    return [];
  }
}

/** 출시 예정 줄도 덤이다 — 실패하면 줄이 안 설 뿐이다 */
async function loadUpcoming(): Promise<UpcomingEntry[]> {
  try {
    return await getUpcomingSoon(HOME_TOP_LIMIT);
  } catch (e) {
    console.error("[home] 출시 예정 줄 조회 실패:", e instanceof Error ? e.message : String(e));
    return [];
  }
}

export default async function HomePage() {
  // 두 조회는 서로 기다릴 이유가 없다 — 줄 세우면 Neon 왕복이 둘이 된다
  const [{ data, dbFailure }, upcoming, talk] = await Promise.all([loadHomeData(), loadUpcoming(), loadTalk()]);
  const { discounts } = data;

  // DB 가 안 열린 날에는 줄을 하나도 세우지 않는다. 빈 줄은 "할인 마감이 없어요", "뉴스가 없어요" 처럼 사실이 아닌 말을 한다
  if (dbFailure) {
    return (
      <Page pad="home">
        <DbUnavailable size="page" retryHref={ROUTES.home} footnote={dbFailure === "dev-hint" ? M.devDbHint : undefined} />
      </Page>
    );
  }

  return (
    <Page pad="home" gap={48}>
      {/* 0 — 히어로. 견주는 동안만 버전 고르기를 둔다(탭은 머리띠에 선다, components/home/version-switch 머리말에 걷는 순서). 이야기 화면에 세울 게임이 모자라면 기존 히어로만 선다 */}
      {talk.length > 0 ? (
        <HomeVersionView
          next={
            <div className="flex flex-col gap-3">
              {/* 흰 바탕 위 흰 칸이라 묻혔다(2026-12-29 사용자 "검색창이 눈에 잘 안 들어오네"). 아래 이야기 판과 같은 그림자로 띄우고
                  돋보기와 안내 글을 한 단 진하게 한다. 먹색 테두리(2px)는 둘렀다가 걷었다(같은 날 "검은색 테두리 너무 별로") */}
              <HomeSearchForm className="w-full bg-surface shadow-2 [&>svg]:text-ink-2 [&_input]:placeholder:text-mut" />
              <HomeTalk games={talk} />
            </div>
          }
          legacy={<HomeHero />}
        />
      ) : <HomeHero />}

      {/* 1 — 오늘의 할인 넷. 더보기는 할인 게임(S-04). 개인화한 사람에게는 마운트 뒤 취향 줄로 갈아 끼워진다(components/home-deals) */}
      <section aria-labelledby="discounts-heading" className="flex flex-col gap-4">
        <SectionHead
          className="enter-item"
          style={stagger(0)}
          id="discounts-heading"
          title={M.todayDealsTitle}
          action={discounts.length > 0 && <SeeAll href={`${ROUTES.game}?sale=1`} />}
        />
        {discounts.length === 0 ? (
          <EmptyState icon={<TagIcon size={22} />} title={M.discountsEmptyTitle} description={M.discountsEmptyBody} action={{ href: ROUTES.game, label: M.discountsEmptyAction }} />
        ) : (
          <HomeDeals initial={discounts} />
        )}
      </section>

      {/* 2 — 출시 예정 넷, 출시일이 가까운 순. 더보기는 출시 예정(S-03). 좁은 화면은 할인 줄과 같은 넘기는 줄(lib/games/grid) */}
      <section aria-labelledby="upcoming-heading" className="flex flex-col gap-4">
        <SectionHead id="upcoming-heading" title={M.upcomingTitle} action={upcoming.length > 0 && <SeeAll href={ROUTES.upcoming} />} />
        {upcoming.length === 0 ? (
          <EmptyNote icon={<CalendarIcon size={17} />}>{M.upcomingEmpty}</EmptyNote>
        ) : (
          <ul className={HOME_FOUR_GRID_CLASS}>
            {upcoming.map((e, i) => (
              <li key={e.game.slug} className={cn("enter-item", HOME_FOUR_ITEM_CLASS)} style={stagger(i + 1)}>
                <GameCard game={e.game} variant="release" releaseText={formatReleaseDay(e.releaseDate)} releaseDay={e.releaseDate.slice(0, 10)} />
              </li>
            ))}
          </ul>
        )}
      </section>

    </Page>
  );
}

function SeeAll({ href, label = M.seeAll }: { href: string; label?: string }) {
  return (
    // 제목보다 먼저 읽히지 않게 회색으로 물린다(2026-10-07). 보라는 hover 에서만 — 화면의 보라는 할인율이 먼저 가져간다.
    // 밑줄은 늘 긋는다(2026-11-20 사용자 "전체보기 글자 밑줄좀"). 회색 글자만으로는 누르는 것으로 안 읽혔다 — 라운지 "전체 보기"(news-blocks/parts)와 같은 옅은 밑줄이다
    <Link href={href} className="tap inline-flex items-center text-[12.5px] font-medium text-mut underline decoration-line-strong underline-offset-[3px] hover:text-acc hover:decoration-acc">
      {label}
    </Link>
  );
}
