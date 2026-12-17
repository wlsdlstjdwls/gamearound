// 매장 찾기(/shops), 매장 페이지(/shops/[slug]) 뼈대 — 두 화면의 loading 이 쓴다.
// 매장 찾기 loading 은 매장 페이지의 바깥 경계라 바깥에서 매장 페이지로 바로 들어오면 그쪽이 먼저 선다 — 그래서 경로를 보고 고르고(shops/loading),
// 두 모양을 한 파일에 둔다.
import { panelClass, sectionCardClass } from "@/components/ui/page";
import { Bone, PageHeadSkeleton, SectionHeadSkeleton, SkeletonPage, TextLinesSkeleton } from "@/components/ui/skeleton";

// 매장 찾기 뼈대 — 제목 행 오른쪽 검색칸, 그 아래 흰 카드 격자(좁은 화면 한 줄, sm 둘, lg 셋).
// 매장 카드는 이름 한 줄 + 주소, 전화 한 줄이라(다시 조회 중 자리 ShopListSkeleton 과 같은 막대) 게임 카드 격자를 빌리면 높이가 세 배로 튄다 — 본문과 같은 낮은 카드다.

const SKELETON_CARDS = 6; // 1, 2, 3열에서 모두 나눠떨어진다

export function ShopsSkeleton() {
  return (
    <SkeletonPage gap={26}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Bone className="h-[30px] w-32 sm:h-[37px]" />
        <div className="flex flex-1 gap-2 sm:flex-none">
          <Bone className="h-10 flex-1 rounded-xl sm:w-[220px] sm:flex-none" />
          <Bone className="h-10 w-[61px] rounded-[var(--radius-sm)]" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: SKELETON_CARDS }).map((_, i) => (
          <div key={i} className="card-panel flex flex-col gap-1.5 px-5 py-4">
            <Bone className="my-[3px] h-4 w-[55%]" />
            <Bone className="my-[3.5px] h-[13px] w-[78%]" />
          </div>
        ))}
      </div>
    </SkeletonPage>
  );
}

// 매장 페이지 뼈대 — 좁은 폭(tight), 매장 이름, 흰 마디 카드 둘(정보 줄과 소개, 상품 판 목록).
// 상품 줄은 56px 사진 + 이름 + 값이 회청 판(Panel) 위에 서므로 뼈대도 판 모양 그대로 둔다.

const FACT_ROWS = 4; // 주소, 전화, 영업시간, 누리집
const LISTING_ROWS = 4;

export function ShopSkeleton() {
  return (
    <SkeletonPage width="tight" gap={26}>
      <PageHeadSkeleton width="w-56" />

      <div className={sectionCardClass("flex flex-col gap-5")}>
        <div className="flex flex-col divide-y divide-line">
          {Array.from({ length: FACT_ROWS }).map((_, i) => (
            <div key={i} className="flex justify-between gap-4 py-[13px] first:pt-0 last:pb-0">
              <Bone className="h-4 w-14" />
              <Bone className="h-4 w-40" />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <SectionHeadSkeleton width="w-20" />
          <TextLinesSkeleton lines={2} />
        </div>
      </div>

      <div className={sectionCardClass("flex flex-col gap-3")}>
        <SectionHeadSkeleton width="w-24" />
        <div className="flex flex-col gap-2">
          {Array.from({ length: LISTING_ROWS }).map((_, i) => (
            <div key={i} className={panelClass("flex items-center gap-3 px-4 py-3")}>
              <Bone className="size-14 shrink-0 rounded-[var(--radius-sm)]" />
              <div className="flex flex-1 items-center justify-between gap-3">
                <Bone className="h-4 w-2/5" />
                <Bone className="h-4 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  );
}
