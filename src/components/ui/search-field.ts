// 검색 입력칸의 겉모습 — 머리띠 전역 검색(components/search-box)과 목록 안 검색(game-filters/bar)이 같이 쓴다.
//
// 2026-12-29 사용자 "검색창은 또 헤더의 검색창이랑은 다르네, 통일 좀 해야". 목록 막대를 다시 짜며 목록 검색칸을
// 흰 면에 헤어라인(44px)으로 세웠더니, 바로 위 머리띠의 테두리 칸(40px, 바탕색 면)과 한 화면에서 서로 다른 입력칸이 됐다.
// 기준은 머리띠 쪽이다 — 어느 화면에서나 보이는 칸이다. 왜 이 모양인지(바탕색 면과 테두리, 포커스에서만 브랜드 색)는 search-box 의 주석에 있다.
// "use client" 가 아닌 파일인 이유: 서버 컴포넌트(뼈대)도 이 문자열을 읽는다(AGENTS 6장의 문자열 상수 규칙).

/** 칸 상자. 40px, 바탕색 면에 테두리. 포커스가 안에 들면 흰 면으로 뜨고 브랜드 테두리와 글로우가 켜진다 */
export const SEARCH_FIELD_CLASS =
  "tap flex h-10 items-center gap-2.5 rounded-xl border border-line-strong bg-bg pl-3.5 pr-2 transition-[border-color,box-shadow,background-color] duration-base ease-standard focus-within:border-acc focus-within:bg-surface focus-within:shadow-[0_0_0_3px_var(--acc-glow)]";

/** 안의 input. 글자 16px(iOS 확대 방지, 규약 6장) */
export const SEARCH_INPUT_CLASS =
  "min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-dim [&::-webkit-search-cancel-button]:appearance-none";

/** 돋보기 크기(px) */
export const SEARCH_ICON_SIZE = 15;
