// 관리자 화면 뼈대 부품 — 관리자 loading.tsx 들이 같이 쓴다. 쪼갠 까닭: 머리, 그리드, 상세 폼, 화면 꼴이 한 파일에 모이면 300줄을 넘는다(AGENTS §4).
// 실물은 components/admin/screen/*(머리, 조회 띠, 그리드, 상세 판). 실물 껍데기 클래스를 바꾸면 여기 같은 이름의 뼈대도 같이 바꾼다.
export { AdminHeadSkeleton } from "@/components/admin/skeletons/head";
export { ApprovalBarSkeleton, GridSkeleton, SearchBandSkeleton } from "@/components/admin/skeletons/grid";
export { DetailNameSkeleton, FormSectionSkeleton, PaneSkeleton, SectionsSkeleton, WithAsideSkeleton, type SectionSpec } from "@/components/admin/skeletons/form";
export { DetailSkeleton, MasterDetailSkeleton, type DetailSkeletonProps, StatTilesSkeleton, StatsSkeleton, TrendChartSkeleton } from "@/components/admin/skeletons/screens";
