// 내 게임 등록 화면(find-panel, confirm-panel)이 같이 쓰는 모양 값. 클라이언트 파일이 아닌 모듈에 둔다(AGENTS 6장).

/**
 * 등록 화면 단추의 모서리. 공용 Button 은 --radius-sm(11px)인데 옆 입력 칸(TextField 의 rounded-xl, --radius-xl 4px)과
 * 나란히 서면 단추만 둥글게 튀었다(2026-12-03 사용자 "불러오기 버튼이 너무 둥글다"). 입력 칸과 같은 토큰으로 맞춘다
 */
export const REGISTER_BUTTON_CLASS = "rounded-xl";

/**
 * 폼을 담는 흰 판. 등록 3단계(소개 보완하고 제출)와 고치기 화면(/indie/mine/[id])의 이미지 판, 소개 판이 같이 쓴다 —
 * "다음에 할 일" 에서 건너간 고치기 화면이 등록 화면과 같은 문법으로 읽히게(2026-12-03 사용자 "내 게임 등록 화면처럼")
 */
export const REGISTER_PANEL_CLASS = "rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair sm:p-6";
