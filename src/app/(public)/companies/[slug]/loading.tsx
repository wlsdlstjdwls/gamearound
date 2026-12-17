// 회사 상세 스켈레톤 — 되돌아가기 링크, 큰 회사 이름과 정체 한 줄, 오른쪽 숫자 칸들, 회사 한눈에 보기 판, 역할 칩이 붙은 마디 제목, 4열 카드 격자.
//
// 실물(companies/[slug]/page)은 상세 셸(pad="detail", gap 40)이고 머리에 큰 제목(hero)과 숫자가 한 줄에 선다.
// 루트 스켈레톤은 홈 셸이라 위 여백부터 달랐고, 머리 없이 카드부터 떠서 본문이 올 때 격자가 통째로 내려갔다.
// 2026-12-17 다시 맞췄다: 설명 문단(위키데이터 설명이 있는 회사만, 드물다)을 걷고, 그 사이 생긴 "회사 한눈에 보기" 판(components/company-profile)을 세웠다.
// 글자 줄은 실물 글자 크기로 세운다(components/skeleton-parts).
import { GameGridSkeleton } from "@/components/game-card-skeleton";
import { ChipBone, ChipTextBone, TextBone } from "@/components/skeleton-parts";
import { SECTION_SIZE, sectionCardClass } from "@/components/ui/page";
import { Bone, SkeletonPage, repeat } from "@/components/ui/skeleton";
import { HOME_GRID_CLASS } from "@/lib/games/grid";

const STATS = 3; // 등록된 게임, 지금 할인 중, 공식 사이트
const PROFILE_ROWS = 4; // 활동, 주력 장르, 플랫폼, 개발작 | 배급작 — 판은 넓은 화면에서 두 칸으로 흐른다
const PROFILE_VALUE_W = ["w-24", "w-36", "w-52", "w-20"] as const;
const SKELETON_CARDS = 8; // 4열 두 줄

export default function CompanyDetailLoading() {
  return (
    <SkeletonPage pad="detail" gap={40}>
      <div className="flex flex-col gap-4">
        {/* 되돌아가기(ui/back-link) — 실물과 같은 음수 여백, 12.5px 글자 줄 */}
        <div className="-mb-3 -ml-2 -mt-[14px] flex">
          <span className="inline-flex items-center gap-1 px-2 py-0.5">
            <Bone className="size-[15px] rounded-full" />
            <TextBone text="text-[12.5px]" bone="h-3 w-[72px]" />
          </span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-col">
            {/* 제목(PageHead hero: 30px, 넓은 화면 40px) + 정체 한 줄(13.5px, mt-2) */}
            <TextBone text="text-[30px] font-extrabold leading-[1.1] sm:text-[40px] sm:leading-[1.08]" bone="h-7 w-32 sm:h-9 sm:w-40" />
            <TextBone text="mt-2 text-[13.5px]" bone="h-3 w-64 max-w-full" />
          </div>
          <div className="grid grid-cols-2 gap-x-7 gap-y-5 sm:grid-cols-3">
            {repeat(STATS, (i) => (
              <div key={i} className="flex flex-col">
                <TextBone text="text-[12px]" bone="h-2.5 w-14" />
                <TextBone text="mt-1 text-[22px] font-extrabold sm:text-[26px]" bone="h-5 w-14 sm:h-6" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={sectionCardClass()}>
        <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {repeat(PROFILE_ROWS, (i) => (
            <div key={i} className="flex min-w-0 gap-3 text-[13.5px]">
              <TextBone text="w-[96px] shrink-0" bone="h-3 w-14" />
              <TextBone text="min-w-0 flex-1" bone={`h-3 ${PROFILE_VALUE_W[i]}`} />
            </div>
          ))}
        </div>
      </div>

      <section className="flex flex-col gap-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div className="flex items-baseline gap-x-2.5">
            <TextBone text={SECTION_SIZE.section} bone="h-5 w-24 sm:h-6 sm:w-40" />
            <TextBone text="text-[13px]" bone="h-3 w-8 sm:w-10" />
          </div>
          {/* 역할 칩(sm 크기): 고른 "전체" 만 면, 나머지는 맨 글자 */}
          <div className="ml-auto flex gap-1.5">
            <ChipBone size="sm" w="w-12" />
            <ChipTextBone size="sm" w="w-9" />
            <ChipTextBone size="sm" w="w-9" />
          </div>
        </div>
        <GameGridSkeleton count={SKELETON_CARDS} gridClass={HOME_GRID_CLASS} />
      </section>
    </SkeletonPage>
  );
}
