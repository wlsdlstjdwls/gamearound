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
import { Page, PageHead, ROW, ROWS } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { Clamp } from "@/components/ui/tooltip";
import { Bone, repeat } from "@/components/ui/skeleton";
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

/** 회사 줄 묶음과 줄 상자 — 실물과 스켈레톤이 같은 틀을 쓴다 */
const LIST = cn(ROWS, "sm:grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3");
const ROW_BOX = "flex justify-between gap-3 py-[13px]";

/** 스켈레톤 칸 수 — 넓은 화면 셋씩 여섯 줄, 좁은 화면은 한 화면 남짓 */
const SKELETON_ROWS = 18;

/** 회사 이름 막대 폭 — 줄마다 달라야 실제 목록처럼 읽힌다 */
const NAME_W = ["w-[46%]", "w-[34%]", "w-[52%]", "w-[40%]", "w-[28%]"] as const;

/**
 * 다시 조회 중 회사 목록 자리. 같은 헤어라인 격자(1, 2, 3칸)와 줄 상자에 이름 막대(14.5px x 1.5 줄 안 가운데)와 오른쪽 짧은 "나라 | N개" 막대.
 * 실물은 글자 기준선으로 맞추지만 막대는 글자가 없어 가운데로 맞춘다
 */
function CompanyListSkeleton() {
  return (
    <ul className={LIST}>
      {repeat(SKELETON_ROWS, (i) => (
        <li key={i} className={cn(ROW, ROW_BOX, "items-center")}>
          <Bone className={cn("my-[3.5px] h-[15px]", NAME_W[i % NAME_W.length])} />
          <Bone className="h-3 w-16 shrink-0" />
        </li>
      ))}
    </ul>
  );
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
