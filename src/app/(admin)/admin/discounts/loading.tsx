// 프로모션등록 뼈대 — 머리(바뀐 값 안내, 요금 화면 열기, 되돌리기 단추), 조회조건 띠, 왼쪽 프로모션(검색 줄 달린) 그리드, 오른쪽 상세(묶음 + 미리 보기 기둥).
// 실물: components/admin/pricing-form(index 의 머리와 gap-5, promotions). 상세 판은 제목 띠가 없다(detailTitle 을 안 넘긴다).
import { SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton, MasterDetailSkeleton } from "@/components/admin/skeletons";

export default function AdminDiscountsLoading() {
  return (
    <SkeletonBody className="gap-5">
      <AdminHeadSkeleton width="w-28" actions={["w-24", "w-20"]} />
      <MasterDetailSkeleton band={3} cols={4} search detail={{ title: false, aside: true, sections: [[1, 2, 1, 1], [1, 2, 1, 2]] }} />
    </SkeletonBody>
  );
}
