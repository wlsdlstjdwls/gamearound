// 회사 목록 — 국가 칩으로 좁히고 게임 수 순으로 본다.
// 헤더 메뉴에 올리지 않는 이유: 회사 데이터가 충분히 쌓이기 전까지는 게임 상세의 회사 칩이 유일한 진입점이어야
// 빈 목록을 사용자에게 먼저 보여주지 않는다.
import { DbUnavailable } from "@/components/db-unavailable";
import { DB_DOWN, orDbDown } from "@/lib/db-errors";
import type { Metadata } from "next";
import { withListRobots } from "@/lib/seo/constants";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { UserIcon } from "@/components/ui/icons";
import { Pagination } from "@/components/pagination";
import { Page, PageHead, ROW } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { Clamp } from "@/components/ui/tooltip";
import { COMPANY_LIST as LIST, COMPANY_ROW_BOX as ROW_BOX, CompanyListSkeleton } from "@/app/(public)/companies/skeletons";
import { stagger } from "@/lib/motion";
import { ROUTES, companyPath } from "@/lib/routes";
import { firstParam } from "@/lib/games-query";
import { getCountryFacets, listCompanies } from "@/server/services/companies";
import { NavChip, NavPendingScope, PendingRegion } from "@/components/ui/nav-pending";

// Next 가 정적으로 읽는 값이라 리터럴이어야 한다 — lib/cache 의 LIST_REVALIDATE_SECONDS 와 같게 유지
export const revalidate = 3600;

type Search = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Search> };

// 나라, 쪽이 붙은 주소는 색인하지 않는다(lib/seo/constants 의 ROBOTS_DISALLOW)
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return withListRobots({ title: "게임 회사" }, await searchParams);
}

/** 현재 필터에서 일부만 바꾼 /companies URL. 기본값은 빼서 같은 화면이 같은 주소가 되게 한다 */
function companiesHref(country: string | undefined, page: number): string {
  const params = new URLSearchParams();
  if (country) params.set("country", country);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${ROUTES.company}?${qs}` : ROUTES.company;
}

export default async function CompaniesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const country = firstParam(sp.country);
  const pageNum = Math.max(Number(firstParam(sp.page)) || 1, 1);

  const loaded = await orDbDown(Promise.all([getCountryFacets(), listCompanies(country, pageNum)]));
  // DB 가 안 열린 날: 제목은 세우고 목록 자리에만 안내를 둔다(components/db-unavailable)
  if (loaded === DB_DOWN) {
    return (
      <Page gap={26}>
        <PageHead title="게임 회사" />
        <DbUnavailable retryHref={ROUTES.company} />
      </Page>
    );
  }
  const [countries, result] = loaded;

  return (
    <Page gap={26}>
      <NavPendingScope>
      <PageHead title="게임 회사" note={result.total > 0 ? `${result.total}곳` : undefined} />

      {/* 국가 칩은 판이 아니라 헤어라인 띠 안에 선다 — 목록의 "걸린 조건" 띠와 같은 규칙이다 */}
      {countries.length > 0 && (
        <section aria-label="국가 필터" className="flex flex-wrap gap-1.5 border-y border-line py-3">
          <NavChip group="country" href={companiesHref(undefined, 1)} active={!country}>
            전체
          </NavChip>
          {countries.map((c) => (
            <NavChip key={c.code} group="country" href={companiesHref(c.code, 1)} active={country === c.code}>
              {/* 칩이 flex 라 낱말 사이 공백 글자가 먹힌다("미국80") — 띄움은 여백으로 준다 */}
              {c.name}<span className="ml-1 opacity-55">{c.count}</span>
            </NavChip>
          ))}
        </section>
      )}

      <PendingRegion skeleton={<CompanyListSkeleton />}>
      {result.items.length === 0 ? (
        <EmptyState
          icon={<UserIcon size={22} />}
          title="아직 회사 정보를 모으는 중이에요"
          description="개발사, 배급사 정보를 하나씩 확인하고 있어요."
          action={{ href: ROUTES.game, label: "게임 목록 보기" }}
        />
      ) : (
        // 셋씩 세우던 카드를 줄로 바꿨다 — 회사 카드에는 커버가 없어 판을 걷어내면 남는 게 글자 두 줄이고,
        // 그 두 줄을 격자에 흩어 두면 훑을 때 눈이 좌우로 튄다
        <ul className={LIST}>
          {result.items.map((c, i) => (
            <li key={c.slug} className="enter-item" style={stagger(i)}>
              <Link href={companyPath(c.slug)} className={cn(ROW, ROW_BOX, "items-baseline")}>
                <Clamp lines={1} className="min-w-0 text-[14.5px] font-bold tracking-[-0.02em] text-ink">
                  {c.name}
                </Clamp>
                {/* 오른쪽 칸도 끝을 자른다 — 수집값이 이상하게 길면(위키데이터 주소, 2026-10-27) 줄이 화면 밖으로 밀렸다 */}
                <span className="max-w-[50%] shrink-0 truncate text-[12px] text-dim">
                  {c.countryNameKo ? `${c.countryNameKo} | ` : ""}
                  {c.gameCount}개
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      </PendingRegion>

      {result.totalPages > 1 && (
        <Pagination page={result.page} totalPages={result.totalPages} hrefFor={(p) => companiesHref(country, p)} />
      )}
      </NavPendingScope>
    </Page>
  );
}
