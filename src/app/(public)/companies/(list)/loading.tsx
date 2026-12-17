// 회사 목록 스켈레톤 — 제목 + 건수, 위아래 헤어라인 띠 안의 국가 칩, 1/2/3열로 흐르는 회사 이름 줄.
//
// 회사에는 커버가 없다(companies/page 주석: 카드를 줄로 바꿨다). 루트의 카드 격자로 기다리면
// 커버 열두 장이 떴다가 글자 줄로 바뀌어 높이가 절반 넘게 줄었다. 칩 띠와 줄 뼈대는 다시 조회 중 자리와 같은 ./skeletons 다.
// 2026-12-17 국가 칩을 실물 수(백 개 남짓)만큼 세운다 — 여덟 개 한 줄이었을 때 본문이 오면 목록이 칩 여덟 줄만큼 내려갔다.
// (list) 묶음 안인 이유(2026-12-17): companies/ 바로 밑이면 회사 상세(companies/[slug])까지 감싸,
// 상세로 들어갈 때 상세 뼈대보다 목록 뼈대(국가 칩 백 개, 회사 줄)가 먼저 떴다. (home) 과 같은 처리다.
import { CompanyListSkeleton, CountryChipsSkeleton } from "@/app/(public)/companies/skeletons";
import { PageTitleBone } from "@/components/skeleton-parts";
import { SkeletonPage } from "@/components/ui/skeleton";

export default function CompaniesLoading() {
  return (
    <SkeletonPage gap={26}>
      <PageTitleBone width="w-32" note="w-14" />
      <CountryChipsSkeleton />
      <CompanyListSkeleton />
    </SkeletonPage>
  );
}
