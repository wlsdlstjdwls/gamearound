// 관리자 화면 머리 뼈대 — 실물은 components/admin/screen/head 의 AdminScreenHead.
//
// 실물 머리는 판(admin layout 의 흰 판) 위쪽에 붙어 판 너비를 다 쓰고(판 여백만큼 바깥으로 당긴다) 아래에 가는 선을 긋는다.
// 왼쪽은 20px 제목 + 메뉴 위치(묶음 > 화면) + 작은 글, 오른쪽은 화면만의 단추와 툴바(조회, 입력, 삭제, 저장, 엑셀 다섯 칸).
// 예전 뼈대는 제목 막대 하나만 세워 본문이 올 때 머리 띠와 툴바가 새로 생기며 아래가 20px 남짓 밀렸다.
// 휴대폰(기기로 가른다)은 실물이 제목 + 둥근 조회 단추 한 줄이라 그 꼴을 따로 그린다.
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { isMobileDevice } from "@/server/device";

/** 툴바 칸 수 — 조회, 입력, 삭제, 저장, 엑셀. 쓰지 않는 칸도 흐리게 서 있다(AdminScreenHead) */
const TOOL_COUNT = 5;

export type AdminHeadSkeletonProps = {
  /** 제목 막대 폭(제목 글자 수에 맞춘다) */
  width?: string;
  /** 메뉴 위치(묶음 > 화면) 글이 서나. 메뉴 표에 없는 화면(게임 수정, 대시보드)은 없다 */
  path?: boolean;
  /** 제목 옆 작은 글 막대 폭(건수, 기준 시각 등). 없으면 비운다 */
  note?: string;
  /** 툴바 왼쪽 화면만의 단추 폭들(sm 단추 32px 높이) */
  actions?: string[];
  /** 부르는 쪽이 이미 기기를 읽었으면 넘긴다 */
  mobile?: boolean;
};

export async function AdminHeadSkeleton({ width = "w-32", path = true, note, actions = [], mobile }: AdminHeadSkeletonProps) {
  const onPhone = mobile ?? (await isMobileDevice());
  if (onPhone) {
    return (
      <div className="-mx-4 -mt-4 flex flex-col gap-2 border-b border-line-soft px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Bone className={cn("h-[22px] max-w-full", width)} />
            {note && <Bone className={cn("h-3.5 max-w-full", note)} />}
          </div>
          <Bone className="size-11 shrink-0 rounded-full" />
        </div>
        {actions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {actions.map((w, i) => (
              <Bone key={i} className={cn("h-8", w)} />
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="-mx-4 -mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line-soft px-4 py-2 sm:-mx-5 sm:-mt-5 sm:px-5">
      {/* 제목 줄 높이는 20px 글자의 줄 높이(30px) + 위아래 4px 이다 */}
      <div className="flex min-h-[38px] min-w-0 flex-wrap items-center gap-x-2 py-1">
        <Bone className={cn("h-6", width)} />
        {path && <Bone className="h-3 w-28" />}
        {note && <Bone className={cn("h-3.5", note)} />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions.map((w, i) => (
          <Bone key={i} className={cn("h-8", w)} />
        ))}
        <div className="flex items-center rounded-xl bg-surface-2 p-0.5">
          {Array.from({ length: TOOL_COUNT }, (_, i) => (
            <div key={i} className="flex h-11 w-12 flex-col items-center justify-center gap-1 [@media(pointer:fine)]:h-10">
              <Bone className="size-[17px]" />
              <Bone className="h-2.5 w-6" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
