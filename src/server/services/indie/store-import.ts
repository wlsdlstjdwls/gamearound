// 게임 등록의 "게임 찾기, 내 게임 확인"(2026-11-30 라운지 고도화 기획안 v0.3 화면 4, 목업 04_게임등록).
//   불러오기: 스토어 주소(스팀, 구글 플레이, 앱 스토어, itch.io)에서 이름, 설명, 개발자, 대표 그림을 가져와 폼을 채운다.
//   혹시 이 게임이세요?: 손전등이 이미 수집한 게임 중 그 스토어 게임을 찾는다. 스팀은 앱 번호로 정확히, 나머지는 제목으로.
//   내 게임 확인: 두 길 — 스토어가 공개한 개발자 메일로 숫자 코드 받기, 또는 스토어 소개글에 인증 코드 한 줄 넣기.
//     확인되면 "확인 증표" 를 폼에 실어 보내고, 저장할 때 카탈로그 게임 연결을 확인된 연결(game_link_verified_at)로 남긴다.
//     그래서 새 칸(마이그레이션)이 필요 없다 — 관리자가 하던 "연결 확인" 을 개발자 스스로 끝내는 길이다.
//
// 코드와 증표는 저장하지 않고 서명으로 만든다(HMAC). 같은 사람, 같은 게임, 같은 주소면 같은 코드가 나와 다시 불러도 바뀌지 않는다.
// 서명 열쇠는 CRON_SECRET 에 용도 이름을 섞어 쓴다 — 서버만 아는 값이 이미 그것 하나라 새 환경 변수를 늘리지 않는다.
// 스토어 주소가 그 카탈로그 게임의 스토어가 아니면 확인을 막는다 — 내 itch 페이지로 남의 유명 게임을 "내 게임" 으로 확인하지 못하게.
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { gameGenres, gamePlatforms, games, gameSourceRefs, genres } from "@/server/db/schema";
import { fetchHtmlStorePage, fetchSteamStorePage, fetchStoreImage, type StorePage } from "@/server/adapters/store-page";
import { sendMail } from "@/server/mail/send";
import { displayTitle } from "@/server/services/games/mappers";
import { searchShopGames } from "@/server/services/shop-games";
import { INDIE_TAGLINE_MAX, type IndieGenre, type IndiePlatform } from "@/lib/indie/constants";
import { indieGenresOf } from "@/lib/indie/genre-match";
import { normalizeGenre } from "@/lib/genres";
import { cleanStoreTitle, maskEmail, OWNER_CODE_PREFIX, OWNER_MAIL_CODE_LENGTH, STORE_PLATFORM, steamAppId, storeKindOf, taglineFrom, type StoreKind } from "@/lib/indie/store-import";
import { STORE_IMPORT_MESSAGES as M } from "@/lib/indie/store-import-messages";

/** "혹시 이 게임이세요?" 후보 한 장(목업 "새벽 강 / 개발자 정보 없음 | 플랫폼 정보 없음") */
export type CatalogCandidate = { id: string; title: string; coverUrl: string | null; publisher: string | null; exact: boolean };

export type StoreImportDto = {
  kind: StoreKind;
  storeUrl: string;
  platform: IndiePlatform;
  title: string | null;
  tagline: string | null;
  body: string | null;
  developer: string | null;
  /** 대표 그림(data: 주소). 폼이 파일로 바꿔 그림 칸에 넣는다 */
  image: { dataUrl: string; type: string } | null;
  /** 스토어가 공개한 개발자 메일을 가린 꼴. 없으면 메일 확인 길을 닫는다 */
  maskedEmail: string | null;
  candidate: CatalogCandidate | null;
  /** 폼이 미리 켤 인디 장르. 사람이 끄고 켤 수 있는 제안이다 */
  genres: IndieGenre[];
};

/** 카탈로그 게임의 장르 이름 */
async function catalogGenres(gameId: string): Promise<string[]> {
  const rows = await getDb().select({ name: genres.name }).from(gameGenres).innerJoin(genres, eq(genres.id, gameGenres.genreId)).where(eq(gameGenres.gameId, gameId));
  return rows.map((r) => r.name);
}

async function loadPage(url: string, kind: StoreKind): Promise<StorePage | null> {
  if (kind === "steam") {
    const id = steamAppId(url);
    return id ? fetchSteamStorePage(id) : null;
  }
  return fetchHtmlStorePage(url);
}

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
}

/** 스팀 앱 번호로 카탈로그 게임 하나. 없으면 null */
async function gameBySteamId(appId: string): Promise<CatalogCandidate | null> {
  const [row] = await getDb()
    .select({ id: games.id, titleKo: games.titleKo, titleEn: games.titleEn, coverUrl: games.coverUrl, publisher: games.publisher })
    .from(gameSourceRefs)
    .innerJoin(games, eq(games.id, gameSourceRefs.gameId))
    .where(and(eq(gameSourceRefs.source, "steam"), eq(gameSourceRefs.externalId, appId)))
    .limit(1);
  return row ? { id: row.id, title: displayTitle(row), coverUrl: row.coverUrl, publisher: row.publisher, exact: true } : null;
}

async function gameByTitle(title: string): Promise<CatalogCandidate | null> {
  const [hit] = await searchShopGames(title, 1);
  if (!hit) return null;
  const [row] = await getDb().select({ coverUrl: games.coverUrl }).from(games).where(eq(games.id, hit.id)).limit(1);
  return { id: hit.id, title: hit.titleKo ?? hit.titleEn, coverUrl: row?.coverUrl ?? null, publisher: hit.publisher, exact: false };
}

/** 주소를 받아 폼을 채울 값과 카탈로그 후보를 돌려준다. 넷 밖의 주소, 못 읽은 페이지는 던진다(문구는 화면에 그대로) */
export async function importStorePage(rawUrl: string): Promise<StoreImportDto> {
  const url = rawUrl.trim();
  const kind = storeKindOf(url);
  if (!kind) throw new Error(M.badUrl);
  const page = await loadPage(url, kind).catch(() => null);
  if (!page || !page.title) throw new Error(M.loadFailed);
  const description = page.description ? stripHtml(page.description) : null;
  const cleaned = cleanStoreTitle(page.title, kind);
  const imageBytes = page.imageUrl ? await fetchStoreImage(page.imageUrl).catch(() => null) : null;
  const appId = kind === "steam" ? steamAppId(url) : null;
  const candidate = (appId ? await gameBySteamId(appId) : null) ?? (await gameByTitle(cleaned.title).catch(() => null));
  // 장르 제안(2026-12-03, 사용자 "장르가 자동으로 안 골라진다"): 스토어가 준 장르와, 스토어 주소로 정확히 찾은 카탈로그 게임의 장르를
  // 인디 장르 이름과 맞춘다(lib/indie/genre-match). 제목으로만 찾은 후보(exact 아님)의 장르는 안 쓴다 — 다른 게임일 수 있다
  const fromCatalog = candidate?.exact ? await catalogGenres(candidate.id).catch(() => []) : [];
  const suggested = indieGenresOf([...page.genres.map(normalizeGenre), ...fromCatalog]);
  return {
    kind,
    storeUrl: url,
    platform: STORE_PLATFORM[kind],
    title: cleaned.title,
    tagline: description ? taglineFrom(description, INDIE_TAGLINE_MAX) : null,
    body: description,
    developer: page.developer ?? cleaned.developer,
    image: imageBytes ? { dataUrl: `data:${imageBytes.contentType};base64,${Buffer.from(imageBytes.bytes).toString("base64")}`, type: imageBytes.contentType } : null,
    maskedEmail: page.supportEmail ? maskEmail(page.supportEmail) : null,
    candidate,
    genres: suggested,
  };
}

/** 제목으로만 후보 찾기 — 스토어에 아직 없는 게임(직접 입력)도 "혹시 이 게임이세요?" 를 받는다 */
export async function findCatalogCandidate(title: string): Promise<CatalogCandidate | null> {
  return title.trim() ? gameByTitle(title.trim()).catch(() => null) : null;
}

// ── 소유 확인 ──

function key(purpose: string): string {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) throw new Error(M.verifyUnavailable);
  return `${purpose}:${secret}`;
}

function sign(purpose: string, ...parts: string[]): string {
  return createHmac("sha256", key(purpose)).update(parts.join("|")).digest("hex");
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** 이 스토어 주소가 그 카탈로그 게임의 스토어인가. 스팀은 앱 번호, 나머지는 수집한 스토어 주소와 견준다 */
async function storeBelongsToGame(url: string, gameId: string): Promise<boolean> {
  const appId = steamAppId(url);
  if (appId) {
    const hit = await gameBySteamId(appId);
    return hit?.id === gameId;
  }
  const bare = url.replace(/[?#].*$/, "").replace(/\/+$/, "").toLowerCase();
  const rows = await getDb()
    .select({ u: gamePlatforms.storeUrl })
    .from(gamePlatforms)
    .where(and(eq(gamePlatforms.gameId, gameId), sql`lower(regexp_replace(${gamePlatforms.storeUrl}, '[?#].*$', '')) like ${`${bare}%`}`))
    .limit(1);
  return rows.length > 0;
}

/** 소개글에 넣을 인증 코드(목업 "인증 코드 한 줄 추가") */
export async function ownerCodeFor(userId: string, gameId: string, url: string): Promise<string> {
  if (!storeKindOf(url)) throw new Error(M.badUrl);
  if (!(await storeBelongsToGame(url, gameId))) throw new Error(M.notThisGame);
  return `${OWNER_CODE_PREFIX}${sign("indie-owner-code", userId, gameId, url).slice(0, 8).toUpperCase()}`;
}

/** 확인 증표 — 폼에 실려 저장 때 한 번 더 확인된다 */
function proofFor(userId: string, gameId: string): string {
  return sign("indie-owner-proof", userId, gameId);
}

export function isOwnerProofValid(userId: string, gameId: string | null, proof: string | null | undefined): boolean {
  if (!gameId || !proof) return false;
  try {
    return same(proofFor(userId, gameId), proof);
  } catch {
    return false;
  }
}

/** 스토어 소개글에서 코드를 찾는다. 찾으면 증표 */
export async function verifyOwnerByCode(userId: string, gameId: string, url: string): Promise<string> {
  const code = await ownerCodeFor(userId, gameId, url);
  const kind = storeKindOf(url)!;
  const page = await loadPage(url, kind).catch(() => null);
  if (!page) throw new Error(M.loadFailed);
  if (!page.text.includes(code)) throw new Error(M.codeNotFound);
  return proofFor(userId, gameId);
}

/** 메일 코드(숫자). 한국 날짜가 들어가 하루가 지나면 바뀐다 */
function mailCode(userId: string, gameId: string, email: string, day: string): string {
  const n = parseInt(sign("indie-owner-mail", userId, gameId, email.toLowerCase(), day).slice(0, 12), 16);
  return String(n % 10 ** OWNER_MAIL_CODE_LENGTH).padStart(OWNER_MAIL_CODE_LENGTH, "0");
}

function kstDay(offsetDays = 0): string {
  return new Date(Date.now() + 9 * 3_600_000 - offsetDays * 86_400_000).toISOString().slice(0, 10);
}

/** 스토어가 공개한 개발자 메일로 숫자 코드를 보낸다. 돌려주는 것은 가린 주소 */
export async function sendOwnerMail(userId: string, gameId: string, url: string): Promise<string> {
  const kind = storeKindOf(url);
  if (!kind) throw new Error(M.badUrl);
  if (!(await storeBelongsToGame(url, gameId))) throw new Error(M.notThisGame);
  const page = await loadPage(url, kind).catch(() => null);
  const email = page?.supportEmail;
  if (!email) throw new Error(M.noStoreEmail);
  const code = mailCode(userId, gameId, email, kstDay());
  await sendMail({ to: email, subject: M.mailSubject, text: M.mailText(code), html: M.mailHtml(code) });
  return maskEmail(email);
}

/** 받은 숫자 코드 확인. 자정을 넘긴 사람을 위해 어제 코드도 받는다 */
export async function verifyOwnerMailCode(userId: string, gameId: string, url: string, code: string): Promise<string> {
  const kind = storeKindOf(url);
  if (!kind) throw new Error(M.badUrl);
  const page = await loadPage(url, kind).catch(() => null);
  const email = page?.supportEmail;
  if (!email) throw new Error(M.noStoreEmail);
  const typed = code.replace(/\D/g, "");
  if (![kstDay(), kstDay(1)].some((d) => same(mailCode(userId, gameId, email, d), typed))) throw new Error(M.mailCodeWrong);
  return proofFor(userId, gameId);
}
