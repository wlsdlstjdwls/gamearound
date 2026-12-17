// 반씩 나눈 각진 탭(나눔 단추) 모양 하나. 로그인, 회원가입 탭(auth-card)과 찜 목록의 "찜한 게임 | 최근 본 게임" 탭이 같이 쓴다 — 두 곳에 생겨 뽑았다(규약 3).
// 2026-12-17 사용자 "탭 구분이 어렵고 각지지도 않았다", "각지게 구분되게": 칸을 똑같이 나눠 세우고(부모가 grid 로 나눈다),
// 모서리는 단추와 같은 4px, 고른 칸은 검정 면에 흰 글자, 안 고른 칸은 흰 면에 머리카락 테두리다. 가격 알림 팝업의 "받는 방법" 과 같은 말이다.
// 높이 44px 는 규약 6의 터치 타깃이다 — 탭이 붙어 있어 오탭이 곧 다른 화면으로 넘어가는 자리다.
// 서버 컴포넌트도 부르는 문자열 함수라 "use client" 파일에 두지 않는다(규약 6, 2026-10-12 푸터 사고).
import { cn } from "@/lib/cn";

/** 칸들을 감싸는 줄. 칸 수만큼 똑같이 나눈다 */
export const SEGMENT_ROW = "grid auto-cols-fr grid-flow-col gap-2";

export function segmentClass(active: boolean, className?: string): string {
  return cn(
    "press inline-flex h-11 items-center justify-center rounded-[4px] px-3 text-[14px] transition-colors duration-base",
    active ? "bg-ink font-bold text-on-ink" : "bg-surface font-medium text-ink-2 shadow-hair hover:text-ink",
    className,
  );
}
