// 홈 스켈레톤 — 홈의 마디 순서를 그대로 세운다: 히어로 판, 오늘의 할인 넷, 출시 예정 넷, 인디 소개 줄.
// 2026-10-27 홈에서 인기 순위, 곧 할인 마감, 뉴스, 스토어 차이 줄을 걷으며(page.tsx) 뼈대도 같이 걷었다 —
// 남겨 두면 불러오는 동안만 없는 마디가 서서, 본문이 오는 순간 화면이 반 넘게 줄어든다.
//
// 왜 루트(app/loading)가 아니라 여기인가(2026-10-08): 루트에 홈 모양을 두었더니 제 뼈대가 없는 화면이
// 전부 홈 카드 격자를 빌려 썼다(사용자: "다 똑같아"). 이제 화면마다 제 loading.tsx 가 있고,
// 루트는 인증 화면처럼 뼈대가 따로 없는 곳의 무난한 폴백만 맡는다.
//
// (public) 바로 밑이 아니라 (home) 묶음 안인 이유(2026-11-11): (public)/loading 이면 공개 화면 전체의 바깥 경계라,
// 목록, 출시 예정처럼 제 뼈대가 있는 화면으로 넘어갈 때도 그 뼈대가 도착하기 전까지 홈 뼈대가 먼저 떴다(개발 서버는 미리 받기가 없어 늘,
// 운영도 미리 받기 전에 누르면). 사용자 "페이지 이동할 때도 다르다". 이제 홈 뼈대는 "/" 에만 걸린다
import { GameCardSkeleton } from "@/components/game-card-skeleton";
import { IndieCardSkeleton } from "@/components/indie/indie-card";
import { TextBone } from "@/components/skeleton-parts";
import { Bone, SectionHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { RAIL_ITEM_CLASS, RAIL_TRACK_CLASS } from "@/lib/rail";
import { HOME_FOUR_GRID_CLASS, HOME_FOUR_ITEM_CLASS } from "@/lib/games/grid";

/** 할인, 출시 예정 마디의 칸 수 — 실물(page.tsx)이 넷씩이다 */
const FOUR = 4;
/** 히어로 제목, 설명 글자 — home/hero 의 h1, p 와 같은 크기와 줄 간격 */
const HERO_TITLE_TEXT = "text-[30px] font-extrabold leading-[1.18] sm:text-[40px]";
const HERO_BODY_TEXT = "text-[15px] leading-[1.6] sm:text-[17px]";

export default function HomeLoading() {
  return (
    <SkeletonPage pad="home" gap={48}>
      {/* 히어로 판(home/hero) — 판 여백, 제목(30/40px), 설명(15/17px), 검색 상자(입력 h-11 + 검색 단추)를 실물 클래스 그대로 세운다.
          좁은 화면은 실물 제목과 설명이 두 줄씩 꺾인다(2026-12-17 390 실측). 높이를 맞춰야 본문이 와도 아래 마디가 밀리지 않는다 */}
      <div className="flex flex-col items-center rounded-[var(--radius-panel)] bg-surface px-5 py-7 shadow-2 sm:px-8 sm:py-9">
        <TextBone text={HERO_TITLE_TEXT} bone="h-7 w-[220px] sm:h-9 sm:w-[470px]" className="justify-center" />
        <TextBone text={HERO_TITLE_TEXT} bone="h-7 w-[180px]" className="justify-center sm:hidden" />
        <div className="mt-2 flex w-full flex-col items-center">
          <TextBone text={HERO_BODY_TEXT} bone="h-3.5 w-[260px] sm:h-4 sm:w-[440px]" className="justify-center" />
          <TextBone text={HERO_BODY_TEXT} bone="h-3.5 w-[150px]" className="justify-center sm:hidden" />
        </div>
        {/* data-hero-search: 뼈대가 서 있는 동안에도 머리띠 검색칸을 걷는다(globals.css) — 실물 히어로(home/hero)와 같은 표시 */}
        <div data-hero-search className="mt-5 flex w-full max-w-[560px] items-center gap-2 rounded-2xl bg-bg p-1.5 pl-4 shadow-hair">
          <Bone className="size-[19px] shrink-0 rounded-full" />
          <TextBone text="h-11 flex-1 text-[16px]" bone="h-3.5 w-28" />
          <Bone className="h-11 w-[68px] shrink-0 rounded-xl" />
        </div>
      </div>

      {[0, 1].map((section) => (
        <section key={section} className="flex flex-col gap-4">
          <SectionHeadSkeleton width={section === 0 ? "w-32" : "w-28"} action />
          <div className={HOME_FOUR_GRID_CLASS}>
            {Array.from({ length: FOUR }).map((_, i) => (
              <div key={i} className={HOME_FOUR_ITEM_CLASS}>
                <GameCardSkeleton />
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <SectionHeadSkeleton width="w-52" action />
        {/* 줄 모양은 ui/rail 과 같다(lib/rail 의 RAIL_TRACK_CLASS, RAIL_ITEM_CLASS) — 좁은 화면 80%(다음 칸이 비친다), sm 셋, lg 넷.
            칸은 인디 카드 뼈대다(components/indie/indie-card) — 게임 카드 뼈대를 세웠더니 커버 아래 줄 모양이 실물(장르 알약, 소개, 만든 사람)과 달랐다 */}
        <div className={cn(RAIL_TRACK_CLASS, "overflow-hidden sm:-mx-3 sm:-my-6 sm:px-3 sm:py-6")}>
          {Array.from({ length: FOUR }).map((_, i) => (
            <div key={i} className={cn(RAIL_ITEM_CLASS, "sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]")}>
              <IndieCardSkeleton />
            </div>
          ))}
        </div>
      </section>
    </SkeletonPage>
  );
}
