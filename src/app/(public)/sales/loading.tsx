// 세일 일정 스켈레톤 — 제목 + 오른쪽 단추, 설명 한 문단, "예정" 꼬리표와 헤어라인 회차 줄, 회색 각주, 일정 없는 스토어 줄.
//
// 이 화면에는 카드가 하나도 없다. 루트 스켈레톤(카드 격자)을 빌려 쓰면 커버 열두 장이 떴다가
// 글자 줄 몇 개로 바뀌어, 기다리는 동안 본 모양이 아무것도 말해 주지 않았다.
// 2026-12-17 진행 중 회차의 큰 판을 걷었다 — 세일이 도는 날은 한 해의 몇 주뿐이라 대개 없는 판이 첫 화면 반을 먹었고(흔한 쪽에 맞춘다),
// 회차 줄은 실물처럼 이름 + 꼬리표 | 기간 | 오른쪽 "시작까지" 와 일, 시간, 분, 초 넷으로 세운다. 좁은 화면은 카운트다운이 기간 아래 한 줄로 내려간다.
import { PAGE_TITLE_TEXT, TextBone } from "@/components/skeleton-parts";
import { Bone, RowsSkeleton, SkeletonPage, repeat } from "@/components/ui/skeleton";

const SALE_ROWS = 5; // 실물 예정 회차는 겨울, 봄, 여름, 가을, 할로윈 정기 세일 다섯 안팎이다
const INACTIVE_ROWS = 2; // 일정이 없는 스토어 줄(실물 inactiveSales)
const COUNTDOWN_UNITS = 4; // 일, 시간, 분, 초

/** 카운트다운 한 벌(components/sales/countdown 의 row 크기: 18px 굵은 숫자 + 12px 단위) */
function CountdownSkeleton() {
  return (
    <span className="flex items-baseline gap-1.5">
      {repeat(COUNTDOWN_UNITS, (i) => (
        <span key={i} className="flex items-baseline gap-0.5">
          <TextBone text="text-[18px] font-extrabold" bone="h-4 w-6" />
          <TextBone text="text-[12px]" bone="h-2.5 w-3" />
        </span>
      ))}
    </span>
  );
}

export default function SalesLoading() {
  return (
    <SkeletonPage gap={30}>
      {/* 머리(PageHead): 제목 | 오른쪽 둥근 단추(h-10), 아래 설명 문단(13.5px x 1.7, 좁은 화면 두 줄) */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-4">
          <TextBone text={PAGE_TITLE_TEXT} bone="h-5 w-24 sm:h-6 sm:w-28" />
          <Bone className="h-10 w-[136px] rounded-full" />
        </div>
        <div className="flex w-full max-w-[620px] flex-col">
          <TextBone text="text-[13.5px] leading-[1.7]" bone="h-3 w-[92%] sm:w-[440px]" />
          <TextBone text="text-[13.5px] leading-[1.7]" bone="h-3 w-24" className="sm:hidden" />
        </div>
      </div>

      <section className="flex flex-col gap-3.5">
        <TextBone text="text-[12px] font-bold" bone="h-2.5 w-7" />
        <RowsSkeleton
          rows={SALE_ROWS}
          renderRow={() => (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-[15px]">
              <div className="flex min-w-0 flex-1 basis-[240px] flex-col gap-1">
                <div className="flex items-center gap-2">
                  <TextBone text="text-[15px] font-bold" bone="h-3.5 w-16" />
                  <Bone className="h-[22px] w-10 rounded-full" />
                </div>
                <TextBone text="text-[12.5px]" bone="h-3 w-56" />
              </div>
              <div className="flex shrink-0 items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
                <TextBone text="text-[12px]" bone="h-2.5 w-10" />
                <CountdownSkeleton />
              </div>
            </div>
          )}
        />
      </section>

      {/* 각주 판 — 실물과 같은 회색 바탕 칸에 문단 두 줄 */}
      <div className="flex max-w-[760px] flex-col rounded-xl bg-surface-2 px-[18px] py-4">
        <TextBone text="text-[12.5px] leading-[1.8]" bone="h-3 w-[92%]" />
        <TextBone text="text-[12.5px] leading-[1.8]" bone="h-3 w-2/5" />
      </div>

      <section className="flex flex-col gap-3">
        <TextBone text="text-[17px] font-extrabold sm:text-[18px]" bone="h-4 w-32" />
        <RowsSkeleton
          rows={INACTIVE_ROWS}
          renderRow={() => (
            <div className="flex flex-col gap-0.5 py-[13px]">
              <TextBone text="text-[14px] font-semibold" bone="h-3.5 w-20" />
              <TextBone text="text-[12.5px]" bone="h-3 w-48" />
            </div>
          )}
        />
      </section>
    </SkeletonPage>
  );
}
