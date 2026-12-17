// 내 활동 뼈대 — 실물(page.tsx)과 같은 차례: 제목(메뉴 화면이라 감춤), 프로필 판(좁은 폭 토큰: 큰 동그라미 사진 + 이름,
// "사진 변경" 단추, 크기 안내 한 줄, 도감 줄), 탭 칩 둘(내가 쓴 글, 저장한 글), 흰 판 안의 글 목록.
// 사진 되돌리기 단추는 사진을 올린 사람에게만 서서 단추 하나로 그린다.
// 글 목록은 다시 조회 중 자리와 같은 PostListSkeleton(bare) 이다 — 게시판 목록과 같은 머리 줄, 칸 격자, 줄 상자를 쓴다.
// 판 클래스는 page 의 LIST_PANEL 과 같다.
import { PostListSkeleton } from "@/components/community/post-list";
import { Bone, ChipsSkeleton, SkeletonPage } from "@/components/ui/skeleton";

const TABS = 2; // 내가 쓴 글, 저장한 글
const SKELETON_ROWS = 8; // 한 쪽 20줄 중 첫 화면에 보이는 만큼

export default function MeLoading() {
  return (
    <SkeletonPage gap={18}>
      <div className="max-w-[var(--page-w-tight)] rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair sm:p-5">
        {/* me/avatar-editor 와 같은 줄: 사진 96(넓으면 112) + 글 칸 */}
        <div className="flex items-center gap-5">
          <Bone className="size-24 shrink-0 rounded-full sm:size-28" />
          <div className="flex min-w-0 flex-col gap-2">
            <Bone className="my-[3px] h-5 w-28" />
            <Bone className="h-8 w-[84px] rounded-[9px]" />
            <Bone className="h-3 w-44 max-w-full" />
            <div className="flex items-center gap-2">
              <Bone className="h-3 w-56 max-w-full" />
              <Bone className="h-4 w-14" />
            </div>
          </div>
        </div>
      </div>
      {/* 실물은 칩 줄과 목록 판이 화면 간격(18)을 두고 따로 서고, 판이 mt-3 을 더 띄운다 */}
      <ChipsSkeleton count={TABS} />
      <div className="mt-3 flex flex-col gap-3 rounded-[var(--radius-md)] bg-surface p-3 shadow-hair sm:p-4">
        <PostListSkeleton bare rows={SKELETON_ROWS} />
      </div>
    </SkeletonPage>
  );
}
