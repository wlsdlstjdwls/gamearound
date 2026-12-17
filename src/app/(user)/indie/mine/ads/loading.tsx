// 광고 성과 뼈대 — 실물(page.tsx)과 같은 차례: 제목 + 오른쪽 "통계로" 링크 + 설명 한 줄, 광고마다 판 하나, 맨 아래 세는 법 한 줄.
// 판은 상태 딱지, 자리 딱지, 출처 글 | 글 제목 | 기간 한 줄, 선 아래 숫자 다섯 칸(넓은 화면 5열, 좁으면 2열)이다.
// 판 모양 값은 page 의 li(sectionCardClass)와 dl 격자를 따른다.
import { sectionCardClass } from "@/components/ui/page";
import { Bone, PageHeadSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const SKELETON_CARDS = 2; // 한 사람이 거는 광고는 몇 개 안 된다
const CELLS = 5; // 노출, 클릭, 클릭률 등 page 의 숫자 칸

export default function IndieAdsLoading() {
  return (
    <SkeletonPage gap={20}>
      <PageHeadSkeleton width="w-32" desc={1} action="w-14" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: SKELETON_CARDS }, (_, i) => (
          <div key={i} className={sectionCardClass("flex flex-col gap-3")}>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <Bone className="h-5 w-12 rounded-[5px]" />
                <Bone className="h-5 w-16 rounded-[5px]" />
                <Bone className="h-3 w-12" />
              </div>
              <Bone className="h-5 w-48" />
              <Bone className="h-3.5 w-56" />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 sm:grid-cols-5">
              {Array.from({ length: CELLS }, (_, j) => (
                <div key={j} className="flex flex-col gap-1.5">
                  <Bone className="h-3.5 w-12" />
                  <Bone className="h-6 w-14" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Bone className="h-3.5 w-72 max-w-full" />
    </SkeletonPage>
  );
}
