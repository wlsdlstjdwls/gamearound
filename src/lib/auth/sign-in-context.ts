// 로그인 화면, 로그인 팝업이 "왜 로그인하라는지" 를 고르는 순수 함수.
//
// 2026-12-15 사용자: "내 게임 등록하기" 를 누른 사람이 찜, 할인 알림 이야기만 하는 로그인 화면에 닿아 맥락이 끊겼다.
// 찜이나 알림 단추도 설명 없이 같은 팝업 제목을 띄웠다. 새 주소 조건(reason=)을 만들지 않고 이미 실려 오는 값에서 읽는다 —
// 로그인 화면은 돌아갈 주소(next)를, 팝업은 동작 이름(login-gate 의 gate 첫 인자)을 이미 안다.
import { ROUTES } from "@/lib/routes";

export type SignInContext = "indie" | "default";

/** 돌아갈 주소가 인디 등록, 내 인디 게임 관리 쪽이면 등록하러 온 사람이다 */
export function signInContextOf(next: string): SignInContext {
  const path = next.split(/[?#]/)[0];
  const under = (base: string) => path === base || path.startsWith(`${base}/`);
  return under(ROUTES.indieNew) || under(ROUTES.indieMine) ? "indie" : "default";
}

export type GateReason = "wish" | "alert" | "comment" | "like" | "follow" | "write" | "playtest" | "default";

/**
 * 로그인 팝업을 연 동작 이름 → 이유. 이름은 부르는 쪽이 정한 "종류:대상" 꼴이다(wishlist-button 의 `wish:${gameId}` 등).
 * 모르는 종류는 default(할인 소식) — 새 단추가 이름을 여기 안 적어도 팝업은 선다
 */
export function gateReasonOf(action: string | null): GateReason {
  const kind = action?.split(":")[0] ?? "";
  switch (kind) {
    case "wish":
    case "wish-card":
    case "indie-like":
      return "wish";
    case "alert":
      return "alert";
    case "comment":
    case "reply":
      return "comment";
    case "like":
    case "save":
      return "like";
    case "indie-follow":
      return "follow";
    case "write":
      return "write";
    case "playtest":
      return "playtest";
    default:
      return "default";
  }
}
