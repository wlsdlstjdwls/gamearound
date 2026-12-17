// 회사 목록의 뼈대 — 첫 진입(loading.tsx)과 다시 조회 중 자리(page 의 PendingRegion)가 같이 쓴다.
// 2026-12-17 page.tsx 안에 있던 줄 뼈대를 여기로 뺐다: 첫 진입 뼈대가 따로 그린 줄(픽셀 높이)이라 실물 줄보다 4px 씩 짧았다.
// 줄 묶음 클래스(COMPANY_LIST)와 줄 상자(COMPANY_ROW_BOX)는 실물 목록과 이 뼈대가 같은 값을 읽는다.
import { ChipBone, ChipTextBone, TextBone } from "@/components/skeleton-parts";
import { ROW, ROWS } from "@/components/ui/page";
import { repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/** 회사 줄 묶음과 줄 상자 — 실물과 스켈레톤이 같은 틀을 쓴다 */
export const COMPANY_LIST = cn(ROWS, "sm:grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3");
export const COMPANY_ROW_BOX = "flex justify-between gap-3 py-[13px]";

/** 스켈레톤 칸 수 — 넓은 화면 셋씩 여섯 줄, 좁은 화면은 한 화면 남짓 */
const SKELETON_ROWS = 18;

/** 회사 이름 막대 폭 — 줄마다 달라야 실제 목록처럼 읽힌다 */
const NAME_W = ["w-[46%]", "w-[34%]", "w-[52%]", "w-[40%]", "w-[28%]"] as const;

/**
 * 회사 목록 자리. 같은 헤어라인 격자(1, 2, 3칸)와 줄 상자에 이름(14.5px 굵은 글자)과 오른쪽 짧은 "나라 | N개"(12px).
 * 줄 높이는 실물과 같은 글자로 세운다(components/skeleton-parts 의 TextBone)
 */
export function CompanyListSkeleton() {
  return (
    <ul aria-hidden className={COMPANY_LIST}>
      {repeat(SKELETON_ROWS, (i) => (
        <li key={i} className={cn(ROW, COMPANY_ROW_BOX, "items-baseline")}>
          <TextBone text="flex-1 text-[14.5px] font-bold" bone={cn("h-3.5", NAME_W[i % NAME_W.length])} />
          <TextBone text="shrink-0 text-[12px]" bone="h-3 w-16" />
        </li>
      ))}
    </ul>
  );
}

/**
 * 국가 칩 수 — 실물은 "전체" + 회사가 있는 나라 전부다(2026-12-17 백 개 남짓). 아래 폭으로 세우면 1280 에서 실물과 같은 여덟 줄이 되는 수이고,
 * 좁은 화면은 실물처럼 첫 화면을 다 덮는다. 몇 줄만 세우면 본문이 오는 순간 회사 목록이 칩 줄 수만큼 통째로 내려갔다
 */
const COUNTRY_CHIPS = 83;
/** 칩 글자 폭(나라 이름 + 회사 수) — 실물 낱말 길이 몇 가지를 돌려 쓴다 */
const COUNTRY_W = ["w-14", "w-[60px]", "w-12", "w-[72px]", "w-[52px]", "w-[88px]", "w-16"] as const;

/** 국가 칩 띠 — 실물처럼 위아래 헤어라인 사이에 "전체"(고른 칩, 면) + 맨 글자 칩들 */
export function CountryChipsSkeleton() {
  return (
    <div aria-hidden className="flex flex-wrap gap-1.5 border-y border-line py-3">
      <ChipBone w="w-[46px]" />
      {repeat(COUNTRY_CHIPS, (i) => (
        <ChipTextBone key={i} w={COUNTRY_W[i % COUNTRY_W.length]} />
      ))}
    </div>
  );
}
