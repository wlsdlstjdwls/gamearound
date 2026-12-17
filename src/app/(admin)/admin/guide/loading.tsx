// 서비스안내서조회 뼈대 — 머리(올린 때, 새 창에서 열기 단추)와 화면 바닥까지 맞춘 문서 판 한 장. 실물: components/admin/guide-screen.
// 실물 문서 판은 높이를 재서 판 바닥에 맞춘다(useFitHeight). 뼈대는 그 합을 어림한다: 머리 60 + 사이 16 + 상태줄과 그 위 사이 49 = 125,
// 판 밖 68(본문 위아래 여백, 프로그램 탭 줄 — 탭 안 문서는 0). 휴대폰은 실물이 화면 높이에서 머리띠와 140px 을 뺀 높이다.
import { Bone, SkeletonBody } from "@/components/ui/skeleton";
import { AdminHeadSkeleton } from "@/components/admin/skeletons";
import { isMobileDevice } from "@/server/device";

export default async function AdminGuideLoading() {
  const mobile = await isMobileDevice();
  return (
    <SkeletonBody className="gap-4">
      <AdminHeadSkeleton width="w-40" note="w-36" actions={["w-28"]} mobile={mobile} />
      <Bone
        className={
          mobile
            ? "h-[calc(100svh-var(--header-h)-140px)] w-full rounded-xl"
            : "h-[calc(100svh-125px-var(--page-chrome))] w-full rounded-xl [--page-chrome:68px] [html[data-admin-frame]_&]:[--page-chrome:0px]"
        }
      />
    </SkeletonBody>
  );
}
