// 관리자 뼈대 — 조회조건 띠, 공통 그리드, 일괄 처리 띠. 실물은 components/admin/screen 의 layout(SearchBand), data-grid, approval.
//
// 실물 껍데기의 클래스(테두리, 면 색, 안쪽 여백, 칸 높이)를 그대로 옮겨 적는다 — 판 높이가 한 줄만 어긋나도 본문이 올 때 화면이 출렁인다.
// 휴대폰(기기로 가른다, server/device)은 실물이 다른 꼴이라(접힌 조회 띠, 카드 목록) 뼈대도 그 꼴을 따로 그린다.
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/** 넓은 화면 조회 띠 안 칸 — 마우스 기기 36px, 터치 기기 44px(SearchBand 의 pointer:fine 규칙) */
const BAND_FIELD = "h-11 [@media(pointer:fine)]:h-9";
/** 그리드 줄 — 실물 min-h-11, 마우스 기기 min-h-10(data-grid 의 줄) */
const GRID_ROW = "h-11 [@media(pointer:fine)]:h-10";
/** 조회 띠 이름표 폭을 돌려 쓴다 — 실물 이름표가 두세 글자에서 다섯 글자다 */
const LABEL_WIDTHS = ["w-12", "w-16", "w-10", "w-14"];
/** 칸 글자 폭을 돌려 쓴다 — 같은 폭이 줄줄이 서면 가로 막대 줄처럼 보인다 */
const CELL_WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-3/4", "w-1/3"];
/** 넘치는 몸통에 채워 둘 줄 수. 화면 바닥까지 맞춘 몸통(fill)은 이 줄을 잘라 보인다 */
const FILL_ROWS = 30;

/** 조회조건 띠 칸 폭 — 실물 SearchItem 의 고정 폭(sm:w-44). 기간 칸처럼 제 폭을 가진 칸은 widths 로 바꾼다 */
const BAND_ITEM_W = "sm:w-44";

/** 조회조건 띠. items: 이름표 | 칸 짝 수, widths: 칸마다 폭(넓은 화면, 없으면 BAND_ITEM_W) */
export function SearchBandSkeleton({ items, widths = [], children, mobile }: { items: number; widths?: string[]; children?: React.ReactNode; mobile: boolean }) {
  if (mobile) {
    // 휴대폰 조회 띠는 접힌 한 줄로 선다(screen/mobile-layout 의 MobileSearchBand, 처음엔 닫혀 있다)
    return (
      <div className="flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3">
        <Bone className="size-[15px]" />
        <Bone className="h-4 w-16" />
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 rounded-xl border border-line bg-surface-2 px-3 py-2">
      {Array.from({ length: items }, (_, i) => (
        <div key={i} className="flex w-full items-center gap-2 sm:w-auto">
          <Bone className={cn("h-3.5 shrink-0", LABEL_WIDTHS[i % LABEL_WIDTHS.length])} />
          <Bone className={cn("min-w-0 flex-1 sm:flex-none", widths[i] ?? BAND_ITEM_W, BAND_FIELD)} />
        </div>
      ))}
      {/* 칸 뒤에 서는 띠 안 단추(사용자별프로그램관리의 복사) */}
      {children}
    </div>
  );
}

/** 승인 화면 그리드 아래 처리 띠 — 대상 건수, 처리 고르기(132px), 사유 칸, 적용 단추(screen/approval 의 ApprovalBar) */
export function ApprovalBarSkeleton({ reason = true }: { reason?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2">
      <Bone className="h-3.5 w-[96px]" />
      <Bone className={cn("w-[132px]", BAND_FIELD)} />
      {reason && <Bone className={cn("min-w-0 flex-1 basis-[200px]", BAND_FIELD)} />}
      <Bone className="ml-auto h-8 w-14" />
    </div>
  );
}

export type GridSkeletonProps = {
  /** 보일 줄 수. fill 이면 화면 바닥까지 채우므로 쓰지 않는다 */
  rows?: number;
  /** 값 칸 수(번호 칸 제외) */
  cols?: number;
  /** 줄마다 체크 칸이 있나(승인 화면) */
  check?: boolean;
  /** 그리드 위 검색 줄(searchable) */
  search?: boolean;
  /** 바닥 줄에 쪽 크기 고르기가 서나(paging) — 바닥 줄이 26px 에서 44px 로 높아진다 */
  pager?: boolean;
  /**
   * 넓은 화면에서 몸통을 화면 바닥까지 채운다(실물 fit + FitFillContext). 값은 판 안에서 몸통 위아래에 쌓인 높이(px)다 —
   * 실물은 재서 맞추고(data-grid/fit) 뼈대는 그 합을 부르는 쪽이 넘긴다(skeletons/screens 의 fillOffset)
   */
  fill?: number;
  /** 몸통 최대 높이(실물 bodyMax). rows 줄이 이보다 길면 잘린다 */
  bodyMax?: string;
  mobile: boolean;
};

/** 공통 그리드(screen/data-grid). 테두리 친 상자 안에 (검색 줄) + 머리 줄 + 몸통 + 바닥 줄 */
export function GridSkeleton({ rows = 8, cols = 3, check = false, search = false, pager = false, fill, bodyMax, mobile }: GridSkeletonProps) {
  if (mobile) return <GridCardsSkeleton rows={Math.min(rows, MOBILE_CARDS)} cols={cols} pager={pager} />;
  const count = fill !== undefined ? FILL_ROWS : rows;
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface">
      {search && (
        <div className="flex justify-end border-b border-line bg-surface-4 px-2 py-1.5">
          <Bone className="h-9 w-[200px] max-w-full" />
        </div>
      )}
      <div className="flex h-[34px] items-center gap-3 border-b border-line-strong bg-surface-3 px-3">
        {check && <Bone className="size-4 shrink-0" />}
        <Bone className="h-3 w-5 shrink-0" />
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className="flex flex-1 justify-center">
            <Bone className="h-3 w-10" />
          </span>
        ))}
      </div>
      {/* 채우는 몸통 높이 = 화면 - 판 안에서 위아래에 쌓인 높이(--grid-fill) - 판 밖 높이(--page-chrome).
          판 밖 68px = 본문 위 여백 16 + 프로그램 탭 줄 36 + 본문 아래 여백 16(admin layout, program-shell 의 FRAME_HEIGHT).
          탭 안 문서(iframe, html[data-admin-frame])는 셋 다 걷혀 0 이다. 좁은 화면은 상세가 밑으로 쌓여 실물이 화면 높이의 6할을 준다(data-grid/fit 의 STACKED_SHARE) */}
      <div
        className={cn(
          "overflow-hidden",
          fill !== undefined && "max-lg:h-[60svh] lg:h-[calc(100svh-var(--grid-fill)-var(--page-chrome))] [--page-chrome:68px] [html[data-admin-frame]_&]:[--page-chrome:0px]",
        )}
        style={{ ...(fill !== undefined ? ({ "--grid-fill": `${fill}px` } as React.CSSProperties) : null), ...(bodyMax ? { maxHeight: bodyMax } : null) }}
      >
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={cn("flex items-center gap-3 border-b border-line-soft px-3 last:border-b-0", GRID_ROW, i % 2 === 1 && "bg-surface-2/40")}>
            {check && <Bone className="size-4 shrink-0" />}
            <Bone className="h-3 w-5 shrink-0" />
            {Array.from({ length: cols }, (_, c) => (
              <span key={c} className="flex min-w-0 flex-1">
                <Bone className={cn("h-3.5", CELL_WIDTHS[(i + c * 2) % CELL_WIDTHS.length])} />
              </span>
            ))}
          </div>
        ))}
      </div>
      <GridFootSkeleton pager={pager} />
    </div>
  );
}

/** 바닥 줄 — 건수 글, (쪽 크기 고르기) */
function GridFootSkeleton({ pager }: { pager: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-2 border-t border-line bg-surface-2/60 px-3", pager ? "py-1" : "h-[27px]")}>
      <Bone className="h-3 w-16" />
      {pager && <Bone className="h-9 w-[104px]" />}
    </div>
  );
}

/** 휴대폰 그리드에 세울 카드 수 — 한 화면에 들어오는 만큼 */
const MOBILE_CARDS = 5;

/** 휴대폰 그리드는 카드 목록이다(data-grid/cards). 카드: 번호 + 제목 한 줄, 아래 이름표 | 값 줄 */
function GridCardsSkeleton({ rows, cols, pager }: { rows: number; cols: number; pager: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {Array.from({ length: rows }, (_, i) => (
          <li key={i} className="rounded-xl border border-line bg-surface px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Bone className="h-3 w-4" />
              <Bone className={cn("h-[18px]", i % 2 ? "w-1/2" : "w-2/3")} />
            </div>
            <div className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5">
              {Array.from({ length: Math.max(1, cols - 1) }, (_, c) => (
                <div key={c} className="contents">
                  <Bone className="h-3 w-12" />
                  <Bone className={cn("h-3.5", CELL_WIDTHS[(i + c) % CELL_WIDTHS.length])} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <div className="overflow-hidden rounded-xl border border-line">
        <GridFootSkeleton pager={pager} />
      </div>
    </div>
  );
}
