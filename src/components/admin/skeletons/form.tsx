// 관리자 뼈대 — 상세 판(Pane), 접히는 묶음(FormSection), 칸(Field). 실물은 components/admin/screen/layout.
//
// 상세를 회색 판 한 장으로 세우면 본문이 올 때 판 안이 통째로 바뀌어 "다른 화면" 으로 읽힌다 — 그래서 판 머리 띠, 묶음 머리, 이름표 | 칸 줄을 실물 그대로 쌓는다.
// 묶음 안 줄은 Row 로 적는다: 1 은 한 줄을 다 쓰는 칸(wide), 2 는 반 칸 둘(넓은 묶음에서 나란히, 좁으면 위아래로 접힌다 — 실물과 같은 @container 규칙).
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { FULL_ROW } from "@/components/admin/screen/form-grid";

export type FieldRow = 1 | 2;
/** 묶음 하나의 줄들 */
export type SectionSpec = FieldRow[];

/** 칸 값 높이 — 실물 입력, ReadValue 가 터치 기기 44px, 마우스 기기 40px */
const FIELD_VALUE = "h-11 [@media(pointer:fine)]:h-10";
/** 이름표 폭을 돌려 쓴다 — 실물 이름표가 두 글자에서 여섯 글자다 */
const LABEL_WIDTHS = ["w-10", "w-14", "w-12", "w-16"];
/** 묶음 제목 폭 */
const TITLE_WIDTHS = ["w-20", "w-24", "w-16"];

function FieldSkeleton({ wide, i }: { wide: boolean; i: number }) {
  return (
    <div className={cn("grid items-center gap-x-2 gap-y-1 @min-[300px]:grid-cols-[72px_minmax(0,1fr)]", wide && FULL_ROW)}>
      <Bone className={cn("h-3.5 @min-[300px]:justify-self-end", LABEL_WIDTHS[i % LABEL_WIDTHS.length])} />
      <Bone className={cn("w-full", FIELD_VALUE)} />
    </div>
  );
}

/** 접히는 묶음 — 머리 띠(접기 꺾쇠 + 제목) 아래 칸 격자 */
export function FormSectionSkeleton({ rows, index = 0 }: { rows: SectionSpec; index?: number }) {
  // 줄을 칸으로 편다 — wide 칸 하나, 또는 반 칸 둘
  const fields = rows.flatMap((r) => (r === 1 ? [true] : [false, false]));
  return (
    <div className="@container overflow-hidden rounded-xl border border-line">
      <div className="flex min-h-10 items-center gap-1.5 border-b border-line bg-surface-2 px-3.5">
        <Bone className="size-[15px]" />
        <Bone className={cn("h-4", TITLE_WIDTHS[index % TITLE_WIDTHS.length])} />
      </div>
      <div className="grid gap-x-4 gap-y-2 py-2.5 pl-1.5 pr-3 @min-[420px]:grid-cols-2">
        {fields.map((wide, i) => (
          <FieldSkeleton key={i} wide={wide} i={i} />
        ))}
      </div>
    </div>
  );
}

/** 묶음 여러 개를 위에서 아래로 */
export function SectionsSkeleton({ sections }: { sections: SectionSpec[] }) {
  return (
    <>
      {sections.map((rows, i) => (
        <FormSectionSkeleton key={i} rows={rows} index={i} />
      ))}
    </>
  );
}

/** 상세 판 위 이름 한 줄(굵은 이름 + 작은 꼬리) — 멤버십회원관리, 상품등록 상세가 묶음 앞에 세운다 */
export function DetailNameSkeleton() {
  return (
    <div className="flex items-center gap-2 px-1">
      <Bone className="h-5 w-40" />
      <Bone className="h-3.5 w-12" />
    </div>
  );
}

/** 상세 옆 따라오는 미리 보기 기둥(WithAside). 상세 판이 480px 이상이면 오른쪽, 좁으면 아래 */
export function WithAsideSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="@container">
      <div className="grid items-start gap-3 @min-[480px]:grid-cols-[minmax(0,1fr)_clamp(210px,34%,330px)]">
        <div className="flex min-w-0 flex-col gap-3">{children}</div>
        <Bone className="h-[420px] w-full" />
      </div>
    </div>
  );
}

/**
 * 테두리 친 판 + 제목 띠(Pane). title 이 없으면 띠 없이 판만 — 실물도 detailTitle 을 안 넘긴 화면은 띠가 없다.
 * action: 제목 띠 오른쪽 글자 단추(공개 화면 열기 등)
 */
export function PaneSkeleton({ title = true, action = false, className, children }: { title?: boolean; action?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0 rounded-xl border border-line bg-surface-4", className)}>
      {title && (
        <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line bg-surface px-3.5 py-1.5">
          <Bone className="h-4 w-40" />
          {action && <Bone className="h-3.5 w-20" />}
        </div>
      )}
      <div className="flex flex-col gap-2.5 p-2.5">{children}</div>
    </div>
  );
}
