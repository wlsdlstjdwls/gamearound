// 개발자가 붙여 넣은 스토어 주소의 페이지를 가져오기만 한다(2026-11-30 라운지 고도화 기획안 v0.3 화면 4 "스토어 주소 불러오기").
// DB 를 건드리지 않는다(AGENTS 1장). 받는 주소는 lib/indie/store-import 의 storeKindOf 를 지난 네 스토어뿐이다 — 부르는 쪽(services)이 먼저 거른다.
//
// 스팀은 상점 HTML 대신 appdetails JSON 을 쓴다: 나이 확인 화면이 HTML 을 가로막는 게임이 있고, 개발자 이름과 지원 메일(support_info.email)이
// 이 JSON 에만 정돈돼 있다. 나머지 셋은 페이지 머리의 공유 태그(og:*)를 읽는다(adapters/og-meta).
// 소유 확인(인증 코드 한 줄)은 페이지 본문 전체에서 코드를 찾아야 해서 HTML 원문도 돌려준다.
import { STEAM_APPDETAILS_URL } from "@/server/adapters/steam/constants";
import { parsePageMeta } from "@/server/adapters/og-meta";
import { firstMailto, jsonLdAuthor } from "@/lib/indie/store-import";
import { createHttpClient } from "./http";

/** 스토어가 늦으면 기다리지 않는다 — 등록 폼에서 사람이 단추를 누르고 기다리는 요청이다 */
const TIMEOUT_MS = 10_000;
/** 가져올 대표 그림 상한. 인디 그림 올리기 상한(Blob)과 같은 선에서 끊는다 */
export const STORE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const http = createHttpClient({ source: "steam", label: "스토어 페이지", timeoutMs: TIMEOUT_MS, headers: { "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8" } });

export type StorePage = {
  title: string | null;
  description: string | null;
  developer: string | null;
  imageUrl: string | null;
  /** 스토어가 공개한 개발자 연락 메일(스팀 support_info, 구글 플레이 mailto). 없으면 null */
  supportEmail: string | null;
  /** 소개글 원문(인증 코드 찾기). 스팀은 상세 설명 HTML, 나머지는 페이지 HTML */
  text: string;
  /** 스토어가 붙인 장르 이름(스팀은 한국어, l=koreana). 페이지 머리 태그로 읽는 스토어는 장르를 안 줘서 빈 목록이다 */
  genres: string[];
};

type SteamDetails = {
  name?: string;
  short_description?: string;
  detailed_description?: string;
  about_the_game?: string;
  developers?: string[];
  header_image?: string;
  support_info?: { email?: string };
  genres?: { id?: string; description?: string }[];
};

/** 스팀 앱 하나. 한국어 설명을 먼저 받는다(l=koreana) */
export async function fetchSteamStorePage(appId: string): Promise<StorePage | null> {
  const res = await http.raw(`${STEAM_APPDETAILS_URL}?appids=${encodeURIComponent(appId)}&l=koreana&cc=kr`);
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as Record<string, { success?: boolean; data?: SteamDetails }> | null;
  const d = json?.[appId]?.success ? json[appId].data : undefined;
  if (!d) return null;
  return {
    title: d.name ?? null,
    description: d.short_description ?? null,
    developer: d.developers?.[0] ?? null,
    imageUrl: d.header_image ?? null,
    supportEmail: d.support_info?.email?.trim() || null,
    text: `${d.detailed_description ?? ""}\n${d.about_the_game ?? ""}\n${d.short_description ?? ""}`,
    genres: (d.genres ?? []).flatMap((g) => (g.description?.trim() ? [g.description.trim()] : [])),
  };
}

/** 구글 플레이, 앱 스토어, itch.io — 페이지 머리 태그와 본문 */
export async function fetchHtmlStorePage(url: string): Promise<StorePage | null> {
  const res = await http.raw(url, { headers: { Accept: "text/html" } });
  if (!res.ok) return null;
  const html = await res.text();
  const meta = parsePageMeta(html, url);
  const mail = firstMailto(html);
  return { title: meta.title, description: meta.description, developer: jsonLdAuthor(html), imageUrl: meta.imageUrl, supportEmail: mail, text: html, genres: [] };
}

/** 대표 그림 바이트. 그림이 아니거나 너무 크면 null */
export async function fetchStoreImage(url: string): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  const res = await http.raw(url, { headers: { Accept: "image/*" } });
  if (!res.ok) return null;
  const type = res.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) return null;
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > STORE_IMAGE_MAX_BYTES) return null;
  const bytes = await res.arrayBuffer();
  return bytes.byteLength > STORE_IMAGE_MAX_BYTES ? null : { bytes, contentType: type.split(";")[0] };
}
