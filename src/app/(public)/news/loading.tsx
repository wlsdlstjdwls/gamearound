// 뉴스 목록 스켈레톤 — 제목 + 건수, 헤어라인 줄(72x48 썸네일, 제목, 요약 한 줄, 매체와 시각).
//
// 줄은 다시 조회 중 자리와 같은 뼈대(components/news-list 의 NewsListSkeleton)다. 2026-12-17 전에는 여기서 따로 그린 두 줄짜리였는데
// 실물은 요약 줄까지 세 줄이라 줄마다 14px 씩 짧았고, 제목 막대가 칸을 꽉 채워 로딩바처럼 읽혔다.
// 카드 격자로 기다리면 기사 줄이 올 때 높이가 전혀 다른 화면으로 바뀌었다.
import { NewsListSkeleton } from "@/components/news-list";
import { PageTitleBone } from "@/components/skeleton-parts";
import { SkeletonPage } from "@/components/ui/skeleton";

const NEWS_ROWS = 10; // 실물 한 장은 NEWS_PAGE_SIZE 30 — 첫 화면만 채운다

export default function NewsLoading() {
  return (
    <SkeletonPage gap={30}>
      <PageTitleBone width="w-28" note="w-14" />
      <NewsListSkeleton rows={NEWS_ROWS} />
    </SkeletonPage>
  );
}
