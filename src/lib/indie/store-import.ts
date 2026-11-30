// 스토어 주소 불러오기와 소유 확인의 순수 규칙(2026-11-30 라운지 고도화 기획안 v0.3 화면 4, 목업 04_게임등록).
//   "Steam, Google Play, App Store, itch.io 주소를 붙여넣으면 이름, 설명, 이미지를 가져와요."
//   "혹시 이 게임이세요?" — 손전등이 이미 수집한 게임 중 내 게임이 있으면 연결하고 인증한다.
//   "내 게임이 맞는지 확인해요" — 스토어 개발자 이메일로 인증, 또는 스토어 소개글에 인증 코드 한 줄 추가.
// 받는 주소를 네 스토어로 묶는 이유: 아무 주소나 받으면 서버가 남의 내부 주소까지 대신 열어 준다(SSRF). 화면 문구도 이 넷만 말한다.
import type { IndiePlatform } from "@/lib/indie/constants";

export const STORE_KINDS = ["steam", "googleplay", "appstore", "itch"] as const;
export type StoreKind = (typeof STORE_KINDS)[number];

/** 스토어 종류와 그 스토어 게임이 서는 플랫폼(등록 폼의 플랫폼 칩) */
export const STORE_PLATFORM: Record<StoreKind, IndiePlatform> = { steam: "pc", googleplay: "mobile", appstore: "mobile", itch: "pc" };

/** 주소의 스토어 종류. 넷 밖이거나 https 가 아니면 null */
export function storeKindOf(raw: string): StoreKind | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const h = u.hostname.toLowerCase();
  if (h === "store.steampowered.com" && /^\/app\/\d+/.test(u.pathname)) return "steam";
  if (h === "play.google.com" && u.pathname.startsWith("/store/apps/details") && u.searchParams.get("id")) return "googleplay";
  if (h === "apps.apple.com" && /\/id\d+/.test(u.pathname)) return "appstore";
  if ((h === "itch.io" || h.endsWith(".itch.io")) && h !== "itch.io" && u.pathname.length > 1) return "itch";
  return null;
}

/** 스팀 앱 번호(store.steampowered.com/app/<번호>/...). 카탈로그 게임과 정확히 맞추는 열쇠다 */
export function steamAppId(raw: string): string | null {
  const m = /store\.steampowered\.com\/app\/(\d+)/i.exec(raw);
  return m ? m[1] : null;
}

/** 페이지 본문에서 첫 메일 주소(mailto:). 구글 플레이는 개발자 연락처를 mailto 로 싣는다 */
export function firstMailto(html: string): string | null {
  const m = /mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/.exec(html);
  return m ? m[1] : null;
}

/** 소개 한 줄 칸(INDIE_TAGLINE_MAX)에 맞게 첫 문장 쪽으로 자른다 */
export function taglineFrom(description: string, max: number): string {
  const one = description.replace(/\s+/g, " ").trim();
  if (one.length <= max) return one;
  const cut = one.slice(0, max);
  // 상한 안의 마지막 문장 끝(. ! ?)
  const ends = [...cut.matchAll(/[.!?](?=\s|$)/g)].map((m) => (m.index ?? 0) + 1);
  const stop = ends.length > 0 ? ends[ends.length - 1] : 0;
  return (stop > 0 ? cut.slice(0, stop) : cut.slice(0, max - 1)).trim();
}

/** 인증 코드 꼴 "SJD-XXXXXXXX"(손전등 앞 글자). 스토어 소개글에 그대로 붙여 넣는 한 줄이다 */
export const OWNER_CODE_PREFIX = "SJD-";
/** 메일로 보내는 숫자 코드 자리 수 */
export const OWNER_MAIL_CODE_LENGTH = 6;

/** 메일 주소 가운데를 가린다(화면에 "a***@studio.com 으로 보냈어요") */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 1)}***@${domain}`;
}

/**
 * 스토어가 공유 제목에 붙이는 꼬리를 뗀다 — "클래시 오브 클랜 - Google Play 앱", "Game on the App Store", "Game by Studio"(itch).
 * itch 의 "by 이름" 은 개발자 이름이라 따로 돌려준다
 */
export function cleanStoreTitle(raw: string, kind: StoreKind): { title: string; developer: string | null } {
  let t = raw.replace(/^‎/, "").trim();
  if (kind === "googleplay") t = t.replace(/\s*-\s*(Google Play 앱|Apps on Google Play|Google Play)$/i, "");
  if (kind === "appstore") t = t.replace(/\s+(on the App Store|- App Store|App Store에서 제공하는.*)$/i, "");
  if (kind === "itch") {
    const m = /^(.*?)\s+by\s+(.+)$/i.exec(t);
    if (m) return { title: m[1].trim(), developer: m[2].trim() };
  }
  return { title: t.trim(), developer: null };
}

/** 페이지의 구조화 데이터(JSON-LD)에서 만든 사람 이름(구글 플레이의 author.name) */
export function jsonLdAuthor(html: string): string | null {
  const m = /"author"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"/.exec(html);
  return m ? m[1] : null;
}
