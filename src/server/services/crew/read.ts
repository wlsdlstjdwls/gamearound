// 도감 읽기와 첫 방문 처리. 첫 방문이면 지갑을 만들고 첫 카드 1장, 첫 방문 팩 5개를 준다(기획서 4장, 5장).
// 지갑 줄 INSERT 가 "처음" 의 판정이다 — 같은 회원이 두 탭으로 동시에 열어도 ON CONFLICT 로 한 번만 지급된다.

import { and, asc, eq, gt, isNull, like, sql } from "drizzle-orm";
import { CREW_CARDS, isCrewCode, type CrewCode } from "@/lib/crew/catalog";
import { CREW_DAILY_PACKS, CREW_PACK_TTL_MS, CREW_WELCOME_PACKS } from "@/lib/crew/constants";
import type { Book } from "@/lib/crew/draw";
import { toGrade, type CrewGrade } from "@/lib/crew/grades";
import { crewDay, dailyKeyPrefix, welcomeGrantKey } from "@/lib/crew/time";
import { getDb } from "@/server/db/client";
import { createdBy } from "@/server/db/audit";
import { crewCards, crewPacks, crewWallets } from "@/server/db/schema-crew";
import type { DexDto } from "@/server/services/crew/dto";

type Rng = () => number;

/** 처음이면 지갑, 첫 카드, 첫 방문 팩을 만든다. 처음이었는지 돌려준다. */
export async function ensureCrew(userId: string, now: number, rng: Rng = Math.random): Promise<boolean> {
  const db = getDb();
  const first = CREW_CARDS[Math.min(CREW_CARDS.length - 1, Math.floor(rng() * CREW_CARDS.length))].code;
  const made = await db
    .insert(crewWallets)
    .values({ userId, profileCode: first, ...createdBy("user", userId) })
    .onConflictDoNothing()
    .returning({ userId: crewWallets.userId });
  if (made.length === 0) return false;
  const expiresAt = new Date(now + CREW_PACK_TTL_MS);
  await db.batch([
    db.insert(crewCards).values({ userId, code: first, via: "first", ...createdBy("user", userId) }).onConflictDoNothing(),
    db
      .insert(crewPacks)
      .values(Array.from({ length: CREW_WELCOME_PACKS }, (_, i) => ({
        userId, kind: "welcome" as const, grantKey: welcomeGrantKey(i + 1), expiresAt, ...createdBy("user", userId),
      })))
      .onConflictDoNothing(),
  ]);
  return true;
}

/** 가진 카드: 오리지널, 시크릿 색을 따로 코드마다 등급으로 */
export async function readBook(userId: string): Promise<Book> {
  const rows = await getDb()
    .select({ code: crewCards.code, grade: crewCards.grade, shiny: crewCards.shiny })
    .from(crewCards)
    .where(eq(crewCards.userId, userId));
  const orig = new Map<string, CrewGrade>(), shiny = new Map<string, CrewGrade>();
  for (const r of rows) (r.shiny ? shiny : orig).set(r.code, toGrade(r.grade));
  return { orig, shiny };
}

/** 오늘 열고 남은 오늘의 팩 수 */
export async function dailyLeft(userId: string, now: number): Promise<number> {
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)::int` })
    .from(crewPacks)
    .where(and(eq(crewPacks.userId, userId), eq(crewPacks.kind, "daily"), like(crewPacks.grantKey, `${dailyKeyPrefix(crewDay(now))}%`)));
  return Math.max(0, CREW_DAILY_PACKS - (row?.n ?? 0));
}

/** 받아 두고 아직 안 연 팩(기한 안), 기한 빠른 순 */
export async function unopenedPacks(userId: string, now: number) {
  return getDb()
    .select({ id: crewPacks.id, kind: crewPacks.kind, expiresAt: crewPacks.expiresAt })
    .from(crewPacks)
    .where(and(eq(crewPacks.userId, userId), isNull(crewPacks.openedAt), gt(crewPacks.expiresAt, new Date(now))))
    .orderBy(asc(crewPacks.expiresAt), asc(crewPacks.createdAt));
}

/** opts.now 는 시험용(기본은 지금). 화면에서 Date.now() 를 부르면 렌더 순수성 린트에 걸려 여기서 정한다 */
export async function readDex(userId: string, opts: { now?: number; unlimited?: boolean } = {}): Promise<DexDto> {
  const now = opts.now ?? Date.now();
  const justJoined = await ensureCrew(userId, now);
  const db = getDb();
  const [book, wallet, left, packs] = await Promise.all([
    readBook(userId),
    db.select().from(crewWallets).where(eq(crewWallets.userId, userId)).then((r) => r[0]),
    dailyLeft(userId, now),
    unopenedPacks(userId, now),
  ]);
  const soonestDay = packs[0] ? crewDay(packs[0].expiresAt.getTime()) : null;
  return {
    cards: [
      ...[...book.orig].map(([code, grade]) => ({ code, grade, shiny: false })),
      ...[...book.shiny].map(([code, grade]) => ({ code, grade, shiny: true })),
    ].filter((c): c is { code: CrewCode; grade: CrewGrade; shiny: boolean } => isCrewCode(c.code)),
    stars: wallet?.stars ?? 0,
    profileCode: wallet?.profileCode && isCrewCode(wallet.profileCode) ? wallet.profileCode : null,
    profileShiny: wallet?.profileShiny ?? false,
    preferCrew: wallet?.preferCrew ?? false,
    packs: left + packs.length,
    dailyLeft: left,
    soonest: soonestDay ? { day: soonestDay, count: packs.filter((p) => crewDay(p.expiresAt.getTime()) === soonestDay).length } : null,
    justJoined,
    today: crewDay(now),
    unlimited: Boolean(opts.unlimited),
  };
}

/** 열 수 있는 팩 수만(메뉴 배지). 지갑이 없는 회원도 오늘의 팩은 있으니 그 수를 센다. */
export async function countOpenablePacks(userId: string, now: number): Promise<number> {
  const [left, packs] = await Promise.all([dailyLeft(userId, now), unopenedPacks(userId, now)]);
  return left + packs.length;
}

export type { Book };
