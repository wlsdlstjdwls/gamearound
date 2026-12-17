// 관리자 화면 꼴 단위 뼈대 — 여러 loading.tsx 가 같이 쓰는 덩어리.
//
// 관리 화면은 거의 다 같은 순서로 선다(screen/layout 머리 주석): 조회조건 띠, 왼쪽 그리드(승인 화면은 아래 처리 띠) + 구분선 + 오른쪽 상세 판.
// 화면마다 다른 것은 목록 폭, 칸 수, 처리 띠 유무, 상세 묶음 수뿐이라 그 값만 받는다. 값은 각 화면 부품(*-screen)에서 읽어 loading.tsx 에 적는다.
// 휴대폰은 상세가 바닥 시트로 빠지고 목록만 선다(screen/mobile-layout) — 뼈대도 상세를 그리지 않는다.
import { Bone } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { panelClass } from "@/components/ui/page";
import { isMobileDevice } from "@/server/device";
import { ApprovalBarSkeleton, GridSkeleton, SearchBandSkeleton } from "@/components/admin/skeletons/grid";
import { DetailNameSkeleton, PaneSkeleton, SectionsSkeleton, WithAsideSkeleton, type SectionSpec } from "@/components/admin/skeletons/form";

/**
 * 판 안에서 채우는 그리드 몸통 위아래에 쌓이는 높이(px). 실물은 재서 맞추고(data-grid/fit) 뼈대는 이 합으로 어림한다.
 * 머리 60(툴바 44 + 위아래 8) + 머리 밑 사이 16 + 그리드 테두리와 머리 줄 35 + 바닥 줄 28 + 상태줄과 그 위 사이 49(admin layout 의 판 gap-4 + 상태줄 33)
 */
const FILL_BASE = 188;
/** 조회조건 띠 54 + 그 밑 사이 12 */
const FILL_BAND = 66;
/** 그리드 위 검색 줄(searchable) */
const FILL_SEARCH = 49;
/** 쪽 크기 고르기가 서면 바닥 줄이 이만큼 높아진다(26 → 44) */
const FILL_PAGER = 18;
/** 처리 띠 54 + 그 위 사이 8 */
const FILL_APPROVAL = 62;

export type MasterDetailSkeletonProps = {
  /** 조회조건 띠 칸 수. 0 이면 띠가 없다(전시관리) */
  band?: number;
  /** 조회 띠 칸마다 폭(기간 칸처럼 제 폭을 가진 칸) */
  bandWidths?: string[];
  /** 실물 MasterDetail 의 listWidth(기본 400px) */
  listWidth?: string;
  /** 그리드 값 칸 수 */
  cols?: number;
  /** 승인 화면 — 줄마다 체크 칸, 그리드 아래 처리 띠 */
  approval?: boolean;
  /** 처리 띠에 사유 칸이 서나(반려, 숨김처럼 사유를 받는 처리가 있는 화면) */
  reason?: boolean;
  search?: boolean;
  pager?: boolean;
  /** 실물 그리드가 fit 이 아니면 화면 바닥까지 채우지 않고 이만큼만 선다 */
  rows?: number;
  /** 상세 판 */
  detail: DetailSkeletonProps;
  /** 이 꼴 위에 더 쌓인 높이(px) — 게임 수정처럼 묶음, 탭 아래에 목록이 서면 채우는 그리드가 그만큼 짧다 */
  extraFill?: number;
  mobile?: boolean;
};

export type DetailSkeletonProps = {
  title?: boolean;
  action?: boolean;
  name?: boolean;
  aside?: boolean;
  sections?: SectionSpec[];
  /** 묶음 사이에 그리드가 끼는 상세(공통코드관리)는 몸통을 통째로 넘긴다 */
  body?: React.ReactNode;
};

export async function MasterDetailSkeleton({ band = 2, bandWidths, listWidth = "400px", cols = 3, approval = false, reason = true, search = false, pager = false, rows, detail, extraFill = 0, mobile }: MasterDetailSkeletonProps) {
  const onPhone = mobile ?? (await isMobileDevice());
  const fill = rows === undefined ? extraFill + FILL_BASE + (band > 0 ? FILL_BAND : 0) + (search ? FILL_SEARCH : 0) + (pager ? FILL_PAGER : 0) + (approval ? FILL_APPROVAL : 0) : undefined;
  const list = (
    <div className="flex min-w-0 flex-col gap-2">
      <GridSkeleton rows={rows} cols={cols} check={approval} search={search} pager={pager} fill={fill} mobile={onPhone} />
      {approval && <ApprovalBarSkeleton reason={reason} />}
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      {band > 0 && <SearchBandSkeleton items={band} widths={bandWidths} mobile={onPhone} />}
      {onPhone ? (
        list
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[var(--master-w)_1.5rem_minmax(0,1fr)] lg:gap-0" style={{ "--master-w": listWidth } as React.CSSProperties}>
          {list}
          {/* 목록과 상세 사이 구분선(screen/split-handle) — 칸 가운데 1px 선 */}
          <div className="hidden justify-center self-stretch lg:flex">
            <div className="w-px bg-line" />
          </div>
          <DetailSkeleton {...detail} />
        </div>
      )}
    </div>
  );
}

/** 상세 판 하나 — 제목 띠, (이름 줄), 묶음들, (미리 보기 기둥) */
export function DetailSkeleton({ title = true, action = false, name = false, aside = false, sections = [], body }: DetailSkeletonProps) {
  // 이름 줄은 미리 보기 기둥 위에 판 폭으로 선다(pricing-form/catalog 의 상세) — 기둥 안 왼쪽 칸에 넣으면 기둥이 한 줄 내려간다
  const fields = body ?? <SectionsSkeleton sections={sections} />;
  return (
    <PaneSkeleton title={title} action={action}>
      {name && <DetailNameSkeleton />}
      {aside ? <WithAsideSkeleton>{fields}</WithAsideSkeleton> : fields}
    </PaneSkeleton>
  );
}

/** 숫자 칸 줄(components/admin/stat-tiles) — 넓으면 넷, 좁으면 둘씩. 칸: 이름표, 20px 값, 작은 설명 */
export function StatTilesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex min-w-0 flex-col gap-1.5 rounded-[var(--radius-md)] bg-surface px-4 py-3 shadow-hair">
          <Bone className="h-3.5 w-20" />
          <Bone className="h-6 w-24" />
          <Bone className="h-3 w-28 max-w-full" />
        </div>
      ))}
    </div>
  );
}

/** 추이 그래프 하나(stats/trend-chart) — 제목 한 줄 + 그래프 자리 */
export function TrendChartSkeleton({ height }: { height: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Bone className="ml-1 h-4 w-24" />
      <Bone className={cn("w-full", height)} />
    </div>
  );
}

/** 통계 조회 띠 — 기간 칸(날짜 둘, stats/period-band 의 380px)과 빠른 기간 고르기 */
const STATS_BAND_WIDTHS = ["sm:w-[380px]"];
/** 일별 표 몸통 상한(stats 화면의 DAY_TABLE_MAX) */
const DAY_TABLE_MAX = "440px";
/** 기간 하루하루가 줄이라 상한을 넘는다 — 넉넉히 세우고 상한에서 자른다 */
const DAY_ROWS = 14;

/**
 * 통계 화면(stats/sales-screen, usage-screen). 조회 띠(기간, 빠른 기간), 숫자 칸 넷, 그래프 판, 표.
 * 매출현황: 그래프 하나(180px) + 일별 표와 상품별 표(3:2). 이용현황: 그래프 셋(160px) + 유입, 인기 게임 표(반반) + 일별 표
 */
export async function StatsSkeleton({ kind }: { kind: "sales" | "usage" }) {
  const mobile = await isMobileDevice();
  return (
    <div className="flex flex-col gap-3">
      <SearchBandSkeleton items={2} widths={STATS_BAND_WIDTHS} mobile={mobile} />
      <StatTilesSkeleton />
      {kind === "sales" ? (
        <>
          <div className={panelClass("p-3")}>
            <TrendChartSkeleton height="h-[180px]" />
          </div>
          <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <GridSkeleton rows={DAY_ROWS} cols={4} bodyMax={DAY_TABLE_MAX} mobile={mobile} />
            <GridSkeleton rows={4} cols={3} mobile={mobile} />
          </div>
        </>
      ) : (
        <>
          <div className={panelClass("grid gap-4 p-3 lg:grid-cols-3")}>
            {[0, 1, 2].map((i) => (
              <TrendChartSkeleton key={i} height="h-[160px]" />
            ))}
          </div>
          <div className="grid items-start gap-3 xl:grid-cols-2">
            <GridSkeleton rows={5} cols={3} mobile={mobile} />
            <GridSkeleton rows={8} cols={3} mobile={mobile} />
          </div>
          <GridSkeleton rows={DAY_ROWS} cols={5} bodyMax={DAY_TABLE_MAX} mobile={mobile} />
        </>
      )}
    </div>
  );
}
