// 도감 카드, 칸, 팩 무대의 도트 글꼴(갈무리11, OFL-1.1, npm galmuri). 매끈한 본문 글꼴이 도트 그림 옆에서 도트 맛을 죽였다
// (2026-12-15 사용자 "도트감성이 약한듯"). 카드 쪽 뿌리 요소에 variable 클래스를 달고 crew.css 가 --font-crew-px 로 읽는다.
// preload 를 끈다: 도감을 열지 않은 화면에서는 받지 않는다. 경로는 next/font 규칙상 이 파일 기준 상대 경로여야 한다(@/ 를 못 쓴다).
import localFont from "next/font/local";

export const crewPixelFont = localFont({
  src: [
    { path: "../../../node_modules/galmuri/dist/Galmuri11.woff2", weight: "400", style: "normal" },
    { path: "../../../node_modules/galmuri/dist/Galmuri11-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-crew-px",
  preload: false,
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});
