// 팩 열기, 고르는 팩, 등급 올리기(기획서 5장, 5.1, 2026-12-14 fitin 등급 사다리, 시크릿 색). 판정은 lib/crew/draw 가 하고 여기는 DB 에 반영만 한다.
// DB 가 neon-http 라 트랜잭션이 없다. 그래서 "먼저 차지하고 나중에 쓴다":
//   팩은 opened_at 이 비어 있을 때만 채우는 조건부 UPDATE 로 차지한다 — 두 번 눌러도 한 팩은 한 번만 열린다.
//   오늘의 팩은 근거 키 유일 제약이 걸린 INSERT 로 차지한다 — 하루 두 개를 넘지 않는다.
//   별은 stars >= 비용 일 때만 빼는 조건부 UPDATE 로 쓴다 — 음수가 되지 않는다.

import { and, eq, gte, inArray, isNull, like, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import type { CrewCode, CrewFamily, CrewRaceKey } from "@/lib/crew/catalog";
import { CREW_DAILY_PACKS, CREW_FAVORED_FAMILY, CREW_OPEN_MAX, CREW_PICK_COST, type CrewPackKind } from "@/lib/crew/constants";
import { applyResult, drawPack, drawPick, type Book, type DrawResult, type Rng } from "@/lib/crew/draw";
import { nextGrade, toGrade, type CrewGrade } from "@/lib/crew/grades";
import { crewDay, dailyGrantKey, dailyKeyPrefix, nextKstMidnight } from "@/lib/crew/time";
import { createdBy, updatedBy } from "@/server/db/audit";
import { getDb } from "@/server/db/client";
import { crewCards, crewPacks, crewWallets, type CrewPackKind as DbPackKind } from "@/server/db/schema-crew";
import { ensureCrew, readBook, unopenedPacks } from "@/server/services/crew/read";
import type { OpenedCardDto } from "@/server/services/crew/dto";

// lib 와 DB 의 팩 종류가 어긋나면 여기서 타입 오류가 난다(lib/crew/constants 주석).
const SAME_KINDS: [CrewPackKind, DbPackKind] extends [DbPackKind, CrewPackKind] ? true : never = true;
void SAME_KINDS;

type Claimed = { id: string; kind: CrewPackKind };

/**
 * 오늘의 팩부터 차지하고, 모자라면 받아 둔 팩을 기한 빠른 순으로 차지한다.
 * 왕복을 줄이려고 오늘 연 키와 안 연 팩을 먼저 한 번에 읽고, 두 차지를 나란히 보낸다(로컬에서 팩마다 한 번씩 보내니 3초 걸렸다).
 * 읽은 뒤 다른 탭이 먼저 열었으면 그 팩은 조건부 쓰기에서 빠지고 덜 열릴 뿐이다 — 두 번 열리지는 않는다.
 */
async function claimPacks(userId: string, want: number, now: number): Promise<Claimed[]> {
  const db = getDb();
  const day = crewDay(now), openedAt = new Date(now), expiresAt = nextKstMidnight(now);
  const [usedKeys, stored] = await Promise.all([
    db
      .select({ key: crewPacks.grantKey })
      .from(crewPacks)
      .where(and(eq(crewPacks.userId, userId), eq(crewPacks.kind, "daily"), like(crewPacks.grantKey, `${dailyKeyPrefix(day)}%`)))
      .then((rows) => new Set(rows.map((r) => r.key))),
    unopenedPacks(userId, now),
  ]);
  const dailyKeys = Array.from({ length: CREW_DAILY_PACKS }, (_, i) => dailyGrantKey(day, i + 1)).filter((k) => !usedKeys.has(k)).slice(0, want);
  const storedIds = stored.slice(0, Math.max(0, want - dailyKeys.length)).map((p) => p.id);
  const kindOf = new Map(stored.map((p) => [p.id, p.kind]));
  const [daily, opened] = await Promise.all([
    dailyKeys.length === 0
      ? []
      : db
          .insert(crewPacks)
          .values(dailyKeys.map((grantKey) => ({ userId, kind: "daily" as const, grantKey, expiresAt, openedAt, ...createdBy("user", userId) })))
          .onConflictDoNothing()
          .returning({ id: crewPacks.id }),
    storedIds.length === 0
      ? []
      : db
          .update(crewPacks)
          .set({ openedAt, ...updatedBy("user", userId) })
          .where(and(inArray(crewPacks.id, storedIds), isNull(crewPacks.openedAt)))
          .returning({ id: crewPacks.id }),
  ]);
  return [
    ...daily.map((r) => ({ id: r.id, kind: "daily" as const })),
    ...opened.map((r) => ({ id: r.id, kind: kindOf.get(r.id) ?? ("welcome" as const) })),
  ];
}

/**
 * 뽑은 결과를 카드, 별, 팩 기록에 쓴다. 등급은 오르기만 한다(greatest). 레어 열(rare)은 grade >= 1 과 같이 맞춘다.
 * 같은 묶음에 같은 카드가 두 번 나오면(새 카드 → 그 카드 업그레이드) 마지막 등급 하나로 모아 쓴다.
 */
async function persist(userId: string, results: { r: DrawResult; packId: string; kind: CrewPackKind }[]) {
  const db = getDb();
  const top = new Map<string, { code: string; shiny: boolean; grade: CrewGrade; via: CrewPackKind }>();
  for (const { r, kind } of results) {
    if (r.outcome === "star") continue;
    const key = `${r.code}|${r.shiny}`;
    const prev = top.get(key);
    top.set(key, { code: r.code, shiny: r.shiny, grade: Math.max(prev?.grade ?? 0, r.grade) as CrewGrade, via: prev?.via ?? kind });
  }
  const stars = results.reduce((s, { r }) => s + r.stars, 0);
  const writes: BatchItem<"pg">[] = [
    ...[...top.values()].map((v) =>
      db
        .insert(crewCards)
        .values({ userId, code: v.code, shiny: v.shiny, grade: v.grade, rare: v.grade >= 1, via: v.via, rareAt: v.grade >= 1 ? sql`now()` : null, ...createdBy("user", userId) })
        .onConflictDoUpdate({
          target: [crewCards.userId, crewCards.code, crewCards.shiny],
          set: {
            grade: sql`greatest(${crewCards.grade}, excluded.grade)`,
            rare: sql`${crewCards.rare} or excluded.rare`,
            rareAt: sql`coalesce(${crewCards.rareAt}, excluded.rare_at)`,
            ...updatedBy("user", userId),
          },
        })),
    ...results.map(({ r, packId }) =>
      db
        .update(crewPacks)
        .set({ resultCode: r.code, resultRare: r.grade >= 1, resultGrade: r.grade, resultShiny: r.shiny, resultStars: r.stars })
        .where(eq(crewPacks.id, packId))),
  ];
  if (stars > 0) {
    writes.push(db.update(crewWallets).set({ stars: sql`${crewWallets.stars} + ${stars}`, ...updatedBy("user", userId) }).where(eq(crewWallets.userId, userId)));
  }
  const [head, ...rest] = writes;
  if (head) await db.batch([head, ...rest]);
}

/**
 * 관리자 몫 팩: 가진 팩이 모자란 만큼 그 자리에서 만들어 연 채로 남긴다(2026-12-14 사용자 "관리자는 계속 깔 수 있게").
 * 팩 종류 enum 에 값을 더하면 마이그레이션이 들어서 종류는 첫 방문 팩(welcome, 계열 가중 없음)으로 두고,
 * 근거 키 앞머리(ADMIN_GRANT_PREFIX)로 가른다 — 오늘의 팩 셈(daily 키 앞머리)에도, 안 연 팩 셈(opened_at 비어 있음)에도 걸리지 않는다.
 */
const ADMIN_GRANT_PREFIX = "admin:";

async function mintAdminPacks(userId: string, n: number, now: number): Promise<Claimed[]> {
  if (n < 1) return [];
  const at = new Date(now);
  const rows = await getDb()
    .insert(crewPacks)
    .values(Array.from({ length: n }, (_, i) => ({
      userId, kind: "welcome" as const, grantKey: `${ADMIN_GRANT_PREFIX}${now}:${i + 1}`, expiresAt: at, openedAt: at, ...createdBy("user", userId),
    })))
    .onConflictDoNothing()
    .returning({ id: crewPacks.id });
  return rows.map((r) => ({ id: r.id, kind: "welcome" as const }));
}

/** 팩을 count 개(최대 9) 연다. 열 팩이 없으면 빈 목록. unlimited(관리자)면 모자란 만큼 만들어 연다 */
export async function openPacks(userId: string, count: number, now: number, rng: Rng = Math.random, opts: { unlimited?: boolean } = {}): Promise<OpenedCardDto[]> {
  await ensureCrew(userId, now, rng);
  const want = Math.max(1, Math.min(CREW_OPEN_MAX, Math.floor(count)));
  const [held, book0] = await Promise.all([claimPacks(userId, want, now), readBook(userId)]);
  const claimed = opts.unlimited ? [...held, ...(await mintAdminPacks(userId, want - held.length, now))] : held;
  let book: Book = book0;
  const results = claimed.map((p) => {
    const r = drawPack(book, CREW_FAVORED_FAMILY[p.kind] ?? null, rng);
    book = applyResult(book, r);
    return { r, packId: p.id, kind: p.kind };
  });
  await persist(userId, results);
  return results.map(({ r, kind }) => ({ ...r, pack: kind }));
}

/** 별을 cost 만큼 뺀다. 모자라면 false. */
async function spendStars(userId: string, cost: number): Promise<boolean> {
  const rows = await getDb()
    .update(crewWallets)
    .set({ stars: sql`${crewWallets.stars} - ${cost}`, ...updatedBy("user", userId) })
    .where(and(eq(crewWallets.userId, userId), gte(crewWallets.stars, cost)))
    .returning({ stars: crewWallets.stars });
  return rows.length > 0;
}

async function refundStars(userId: string, cost: number) {
  await getDb().update(crewWallets).set({ stars: sql`${crewWallets.stars} + ${cost}`, ...updatedBy("user", userId) }).where(eq(crewWallets.userId, userId));
}

export type PickOutcome = { ok: true; card: OpenedCardDto } | { ok: false; reason: "stars" | "done" };

/** 고르는 팩: 별 5개로 고른 종족, 계열에서 아직 없는 카드를 받는다. 후보가 없으면 별을 쓰지 않는다. */
export async function openPick(userId: string, race: CrewRaceKey, family: CrewFamily, now: number, rng: Rng = Math.random): Promise<PickOutcome> {
  await ensureCrew(userId, now, rng);
  const book = await readBook(userId);
  const r = drawPick(book, race, family, rng);
  if (!r) return { ok: false, reason: "done" };
  if (!(await spendStars(userId, CREW_PICK_COST))) return { ok: false, reason: "stars" };
  const [pack] = await getDb()
    .insert(crewPacks)
    .values({ userId, kind: "pick", grantKey: `pick:${now}:${r.code}`, expiresAt: new Date(now), openedAt: new Date(now), ...createdBy("user", userId) })
    .onConflictDoNothing()
    .returning({ id: crewPacks.id });
  if (!pack) {
    await refundStars(userId, CREW_PICK_COST);
    return { ok: false, reason: "done" };
  }
  await persist(userId, [{ r, packId: pack.id, kind: "pick" }]);
  return { ok: true, card: { ...r, pack: "pick" } };
}

export type UpgradeOutcome = { ok: true; from: CrewGrade; to: CrewGrade } | { ok: false; reason: "stars" | "notOwned" | "max" };

/**
 * 등급 올리기(fitin upgrade): 가진 카드를 한 칸 위로, 그 등급 비용(레어 5, 에픽 10)만큼 별을 쓴다. 시크릿 색 카드도 같은 값이다.
 * 오를 수 없으면 별을 쓰지 않는다. 등급은 "지금 등급일 때만" 바꾸는 조건부 UPDATE — 두 번 눌러도 한 칸만 오른다.
 */
export async function upgradeGrade(userId: string, code: CrewCode, shiny: boolean): Promise<UpgradeOutcome> {
  const db = getDb();
  const where = and(eq(crewCards.userId, userId), eq(crewCards.code, code), eq(crewCards.shiny, shiny));
  const [card] = await db.select({ grade: crewCards.grade }).from(crewCards).where(where);
  if (!card) return { ok: false, reason: "notOwned" };
  const from = toGrade(card.grade);
  const next = nextGrade(from);
  if (!next) return { ok: false, reason: "max" };
  if (!(await spendStars(userId, next.cost))) return { ok: false, reason: "stars" };
  const rows = await db
    .update(crewCards)
    .set({ grade: next.to, rare: true, rareAt: sql`coalesce(${crewCards.rareAt}, now())`, ...updatedBy("user", userId) })
    .where(and(where, eq(crewCards.grade, from)))
    .returning({ code: crewCards.code });
  if (rows.length === 0) {
    await refundStars(userId, next.cost);
    return { ok: false, reason: "notOwned" };
  }
  return { ok: true, from, to: next.to };
}

/**
 * 프로필 카드 정하기. 가진 카드만 받는다(시크릿 색은 그 시크릿 카드를 가져야). preferCrew 는 사진이 있어도 캐릭터를 앞세울지.
 * shiny 를 주지 않으면(내 활동의 "캐릭터 앞세우기" 토글) 시크릿 여부는 그대로 둔다 — 토글이 시크릿 프로필을 오리지널로 되돌리지 않게
 */
export async function setCrewProfile(userId: string, code: CrewCode | null, preferCrew: boolean, shiny?: boolean): Promise<boolean> {
  const db = getDb();
  if (code) {
    const [card] = await db
      .select({ code: crewCards.code })
      .from(crewCards)
      .where(and(eq(crewCards.userId, userId), eq(crewCards.code, code), shiny === undefined ? undefined : eq(crewCards.shiny, shiny)));
    if (!card) return false;
  }
  const rows = await db
    .update(crewWallets)
    .set({ ...(code ? { profileCode: code } : {}), ...(code && shiny !== undefined ? { profileShiny: shiny } : {}), preferCrew, ...updatedBy("user", userId) })
    .where(eq(crewWallets.userId, userId))
    .returning({ userId: crewWallets.userId });
  return rows.length > 0;
}

