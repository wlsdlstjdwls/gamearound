// /indie — 인디 게임(기획서 v2.0 S-18, 목업 mgPage). 운영진이 승인한 인디 게임만 최신순으로 세운다.
//
// 인디 게임 메뉴의 첫 화면이다. 인디게임 허브, 슈퍼루키, 모든 인디 게임 세 화면을 이 하나로 합쳤다(2026-12-30 사용자가 고른 시안 D) —
// 허브는 다른 화면의 요약이었고 슈퍼루키는 "등록 30일 안" 조건 하나를 건 목록이라, 순위와 신작이 비는 달에는 세 화면이 같은 카드를 보여 줬다.
// 캐시를 걸지 않는다(services/indie/read 주석). 올린 사람이 곧장 자기 글을 보러 오고, 숨긴 글은 바로 빠져야 한다.
// 배치: 이번 달 1위와 새로 나온 게임(components/indie/spotlight), 주목할 게임(유료), 필터 막대(검색, 장르, 플랫폼, 정렬), 카드 격자, 쪽 번호, 등록 권유.
// 머리 문장(이름표 "모든 인디 게임", 큰 제목, 설명)은 걷었다(2026-12-31 사용자 "제거") — 메뉴 띠가 이미 어느 화면인지 말한다. h1 은 낭독기용으로 남는다(PageHead).
// 머리의 "내 게임 올리기" 단추와 명예의 전당 안내 판도 걷었다(2026-12-30) — 등록은 아래 권유 판 하나가, 명예의 전당은 1위 판 머리의 링크가 맡는다.
// 필터 막대는 전체 게임 화면과 같은 꼴이다(components/indie/list-filter-bar, 2026-12-31 사용자 "검색창은 너무 작고 필터 기능도 없네").
//   조건은 전부 주소에 있다(?q=, ?genre=, ?platform=, ?sort=, lib/indie/query 의 readIndieListFilter). 개발 단계 칩과 검색 범위는 2026-11-16 걷은 그대로다.
// 맨 위 한 줄과 "주목할 게임"(유료, services/promotions)은 거름 없는 첫 쪽에서만 선다 — 찾는 중인 사람에게 조건과 상관없는 판을 끼워 넣지 않는다.
import { HOME_GRID_CLASS } from "@/lib/games/grid";
import { cn } from "@/lib/cn";
import { DbUnavailable } from "@/components/db-unavailable";
import { DB_DOWN, orDbDown } from "@/lib/db-errors";
import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { IndieCard, IndieCardSkeleton } from "@/components/indie/indie-card";
import { repeat } from "@/components/ui/skeleton";
import { Pagination } from "@/components/pagination";
import { SearchIcon, GamepadIcon, SproutIcon } from "@/components/ui/icons";
import { IndieListFilterBar } from "@/components/indie/list-filter-bar";
import { NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";
import { Page, PageHead } from "@/components/ui/page";
import { firstParam } from "@/lib/games-query";
import { INDIE_MESSAGES as M } from "@/lib/indie/messages";
import { hasIndieListFilter, indieListHref, readIndieListFilter } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { getIndieSpotlight, listIndiePosts } from "@/server/services/indie";
import { IndieSpotlight } from "@/components/indie/spotlight";
import { listFeaturedIndie } from "@/server/services/promotions";
import { AdLabel } from "@/components/ui/ad-label";
import { AdTrack } from "@/components/promo/ad-track";
import { SponsoredPanel } from "@/components/promo/sponsored-panel";
import { PROMO_MESSAGES as PM } from "@/lib/promo/messages";
import { InvitePanel } from "@/components/ui/invite-panel";
import { INVITE_MESSAGES as IV } from "@/lib/indie/messages";

export const metadata: Metadata = { title: M.listTitle, description: M.lead };

type Search = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Search> };

/** 주목할 게임을 세로 카드 격자로 세우는 최소 장수. 그보다 적으면 가로 카드로 판을 채운다 */
const FEATURED_GRID_MIN = 3;

export default async function IndiePage({ searchParams }: Props) {
  const sp = await searchParams;
  const filter = readIndieListFilter(sp);
  const filtered = hasIndieListFilter(filter);
  const pageNum = Math.max(Number(firstParam(sp.page)) || 1, 1);
  // 정렬만 바꾼 것도 "찾는 중" 으로 본다 — 찜 많은 순으로 세운 사람에게 최신 신작 줄을 얹으면 위아래가 다른 기준이 된다
  const plain = !filtered && filter.sort === "new" && pageNum === 1;
  // 유료 자리, 맨 위 한 줄을 못 읽어도 목록은 선다 — 빈 줄로 접는다. 둘 다 거름 없는 첫 쪽에서만 선다(찾는 중인 사람에게 조건과 상관없는 판을 끼우지 않는다)
  const [loaded, featured, spotlight] = await Promise.all([
    orDbDown(listIndiePosts(undefined, pageNum, filter.q, "all", filter)),
    plain ? listFeaturedIndie().catch(() => []) : [],
    plain ? getIndieSpotlight().catch(() => null) : null,
  ]);

  const head = <PageHead menuScreen hideTitle title={M.listTitle} />;
  // DB 가 안 열린 날: 제목은 세우고 목록 자리에만 안내를 둔다(components/db-unavailable)
  if (loaded === DB_DOWN) {
    return (
      <Page gap={20}>
        {head}
        <DbUnavailable retryHref={ROUTES.indie} />
      </Page>
    );
  }
  const result = loaded;

  return (
    <Page gap={20}>
      {head}

      {spotlight && <IndieSpotlight data={spotlight} />}

      {featured.length > 0 && (
        // 홍보 게시판 고정과 같은 유료 자리 판(components/promo/sponsored-panel, 2026-10-29 사용자 "느낌 나게")
        <SponsoredPanel id="indie-featured" title={PM.featuredTitle}>
          {/* 한두 장이면 가로 카드로 판을 채운다(IndieCard 의 wide 주석). 셋이면 세로 카드 세 칸 */}
          <ul className={featured.length >= FEATURED_GRID_MIN ? HOME_GRID_CLASS : cn("grid grid-cols-1 gap-3", featured.length > 1 && "lg:grid-cols-2")}>
            {featured.map(({ boostId, item: post }, i) => (
              <li key={post.slug} className="enter-item min-w-0" style={stagger(i)}>
                <AdTrack boostId={boostId} className="h-full">
                  <IndieCard post={post} badge={<AdLabel />} wide={featured.length < FEATURED_GRID_MIN} />
                </AdTrack>
              </li>
            ))}
          </ul>
        </SponsoredPanel>
      )}

      <NavPendingScope>
        <IndieListFilterBar filter={filter} total={result.total} />

        <PendingRegion skeleton={<IndieListSkeleton />}>
          {result.items.length === 0 ? (
            filtered ? (
              <EmptyState icon={<SearchIcon size={22} />} title={M.emptyFilter} description={M.emptyFilterLead} />
            ) : (
              <EmptyState icon={<SproutIcon size={22} />} title={M.empty} description={M.emptyDescription} action={{ href: ROUTES.indieNew, label: M.register }} />
            )
          ) : (
            <ul className={HOME_GRID_CLASS}>
              {result.items.map((post, i) => (
                <li key={post.slug} className="enter-item" style={stagger(i)}>
                  {/* 좁은 화면은 가로 줄 카드(IndieCard 의 phoneRow, 2026-11-20 모바일 점검) */}
                  <IndieCard post={post} phoneRow />
                </li>
              ))}
            </ul>
          )}
        </PendingRegion>

        {result.totalPages > 1 && <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(p) => indieListHref(filter, p)} />}
      </NavPendingScope>
      {/* 참여 권유(components/ui/invite-panel) — 게임이 적을 때 아래가 비어 보이지 않게, 다음 행동 하나를 권한다 */}
      <InvitePanel
        icon={<GamepadIcon size={26} />}
        title={IV.indie.title}
        body={IV.indie.body}
        secondary={{ href: ROUTES.signUp, label: IV.join }}
        primary={{ href: ROUTES.indieNew, label: IV.indie.action }}
      />
    </Page>
  );
}

// 다시 조회 중 스켈레톤의 카드 수 — 넓은 화면 4열 두 줄. 좁은 화면(가로 줄 카드)에서도 첫 화면을 채우고 남는다
const SKELETON_CARDS = 8;

/** 목록 자리(PendingRegion)의 스켈레톤 — 실물과 같은 격자(HOME_GRID_CLASS), 같은 가로 줄 카드(phoneRow) */
function IndieListSkeleton() {
  return (
    <ul className={HOME_GRID_CLASS}>
      {repeat(SKELETON_CARDS, (i) => (
        <li key={i}>
          <IndieCardSkeleton phoneRow />
        </li>
      ))}
    </ul>
  );
}
