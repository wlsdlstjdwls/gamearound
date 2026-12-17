// 알림함 목록의 틀(판, 줄 상자, 갈래 그림 원)과 그 스켈레톤. 실물(page.tsx), 다시 조회 중 자리(PendingRegion), loading.tsx 가 같이 쓴다.
// page.tsx 안에 두던 것을 뺀 이유: 라우트 page 파일은 컴포넌트를 내보낼 수 없어 loading.tsx 가 같은 뼈대를 못 빌렸고,
// 손으로 다시 그린 뼈대가 실물과 어긋났다(2026-12-17).
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/** 알림 판, 줄 상자, 갈래 그림 원 — 실물과 스켈레톤이 같은 틀을 쓴다 */
export const LIST = "flex flex-col divide-y divide-line-soft overflow-hidden rounded-[var(--radius-panel)] bg-surface shadow-hair";
export const ROW_BOX = "flex items-center gap-3.5 px-4 py-3.5 sm:px-5";
export const ICON_DOT = "grid size-9 shrink-0 place-items-center rounded-full";

/** 스켈레톤 줄 수 — 한 화면을 채울 만큼(줄 하나 약 72px) */
const SKELETON_ROWS = 8;

/** 알림 글 막대 폭 — 줄마다 달라야 실제 목록처럼 읽힌다 */
const BODY_W = ["w-[62%]", "w-[48%]", "w-[70%]", "w-[54%]", "w-[40%]", "w-[66%]"] as const;

/**
 * 알림 목록 자리. 같은 판, 같은 줄 상자에 36px 원 하나, 알림 글 막대(14px x 1.5 줄 안 가운데) 하나, 짧은 시각 막대 하나.
 * 글 막대는 실물처럼 줄마다 폭이 다르고 판 끝까지 가지 않는다 — 긴 막대가 로딩바처럼 보였다(2026-12-17 사용자)
 */
export function NotificationListSkeleton() {
  return (
    <ul className={LIST}>
      {repeat(SKELETON_ROWS, (i) => (
        <li key={i} className={ROW_BOX}>
          <Bone className={ICON_DOT} />
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Bone className={cn("my-[3px] h-[15px]", BODY_W[i % BODY_W.length])} />
            <Bone className="my-[3px] h-3 w-14" />
          </span>
        </li>
      ))}
    </ul>
  );
}
