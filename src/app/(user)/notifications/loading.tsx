// 알림함 뼈대 — 실물(page.tsx)과 같은 차례: 머리(제목은 메뉴 화면이라 감추고 "알림 N건 | 새 알림 M건" 한 줄만 보인다), 흰 판 안 알림 줄.
// 줄은 다시 조회 중 자리와 같은 NotificationListSkeleton 이다(판, 줄 상자, 그림 원 값을 실물과 같이 쓴다).
// 알림이 있을 때 모양으로 그린다 — 건수 줄은 알림이 하나라도 있어야 선다.
import { NotificationListSkeleton } from "@/app/(user)/notifications/skeleton";
import { Bone, SkeletonPage } from "@/components/ui/skeleton";

export default function NotificationsLoading() {
  return (
    <SkeletonPage gap={22}>
      {/* 건수 줄: 13.5px 글자 한 줄(약 20px) */}
      <Bone className="my-[3px] h-3.5 w-36" />
      <NotificationListSkeleton />
    </SkeletonPage>
  );
}
