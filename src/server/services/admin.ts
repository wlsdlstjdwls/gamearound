// 관리자 서비스 (§8 MVP: sync 대시보드, 매칭 검수 큐, 필드 정정). 모든 함수는 requireAdmin()으로 시작.
import { and, count, desc, eq, getTableColumns, gte, inArray, isNotNull, isNull, lt, or } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  dataCorrections,
  gamePlatforms,
  games,
  gameSourceRefs,
  sourceEnum,
  syncLogs,
  syncStatusEnum,
  type SourceName,
  type SyncStatus,
} from "@/server/db/schema";
import { requireAdmin } from "@/server/services/users";
import { DISPLAY_TIME_ZONE } from "@/lib/format";
import type { SyncRunHealth } from "@/lib/admin/sync-health";
import { RUNNING_GRACE_MINUTES } from "@/server/services/admin-activity";
import { SOURCE_PLATFORMS, SOURCE_REGION } from "@/server/sync/constants";
import { clearMatchRejection, recordMatchRejection } from "@/server/sync/match-rejections";

/**
 * 로그 한 줄에서 items(만진 게임 목록)는 뺀다. 한 줄에 수백 건이 실려 있어 로그 표 100줄이면
 * 수 MB 가 된다 — 그 목록은 "가져온 게임" 시트만 읽고, 시트는 따로 집는다(admin-activity).
 */
const syncLogColumns = (() => {
  const { items, ...rest } = getTableColumns(syncLogs);
  void items;
  return rest;
})();
export type SyncLogRow = Omit<typeof syncLogs.$inferSelect, "items">;
export type SourceRefRow = typeof gameSourceRefs.$inferSelect;
export type CorrectionRow = typeof dataCorrections.$inferSelect;

export const SOURCES: readonly SourceName[] = sourceEnum.enumValues;
export function isSourceName(v: unknown): v is SourceName {
  return typeof v === "string" && (SOURCES as readonly string[]).includes(v);
}

export const SYNC_STATUSES: readonly SyncStatus[] = syncStatusEnum.enumValues;
export function isSyncStatus(v: unknown): v is SyncStatus {
  return typeof v === "string" && (SYNC_STATUSES as readonly string[]).includes(v);
}

// ---------- sync 대시보드 ----------

export type SyncOverviewItem = { source: SourceName; latest: SyncLogRow | null; failedToday: number };

/** 표시 시간대(KST) 기준 오늘 0시. 서버는 UTC 라 로컬 자정을 쓰면 9시간 어긋난다 */
export function startOfTodayInDisplayZone(now: Date = new Date()): Date {
  const ymd = now.toLocaleDateString("en-CA", { timeZone: DISPLAY_TIME_ZONE }); // YYYY-MM-DD
  return new Date(`${ymd}T00:00:00+09:00`);
}

/** 소스별 최근 sync_logs 1건 + 오늘(KST 자정 이후) 실패 횟수 */
export async function getSyncOverview(): Promise<{ items: SyncOverviewItem[] }> {
  await requireAdmin();
  const db = getDb();
  const todayStart = startOfTodayInDisplayZone();

  const [latestRows, failedRows] = await Promise.all([
    db.selectDistinctOn([syncLogs.source], syncLogColumns).from(syncLogs).orderBy(syncLogs.source, desc(syncLogs.startedAt)),
    db
      .select({ source: syncLogs.source, n: count() })
      .from(syncLogs)
      .where(and(eq(syncLogs.status, "failed"), gte(syncLogs.startedAt, todayStart)))
      .groupBy(syncLogs.source),
  ]);

  const latestBySource = new Map(latestRows.map((r) => [r.source, r]));
  const failedBySource = new Map(failedRows.map((r) => [r.source, Number(r.n)]));
  const items = SOURCES.map((source) => ({
    source,
    latest: latestBySource.get(source) ?? null,
    failedToday: failedBySource.get(source) ?? 0,
  }));
  return { items };
}

/** 수집이력조회. 결과(status)로 거르면 "실패만 최근 100건" 처럼 정상 줄에 묻힌 실패를 더 멀리까지 본다 */
/**
 * 실행 상태(lib/admin/sync-health 의 SyncRunHealth)로 거르는 조건. 끝나지 않은 실행은 결과 값이 ok 로 남아 있어
 * 결과 값만으로 거르면 "정상" 에 도는 중, 끊김이 섞인다 — 끝난 때가 있는지와 시작한 지 얼마인지로 가른다.
 */
function runHealthWhere(health: SyncRunHealth, now: number) {
  const cutoff = new Date(now - RUNNING_GRACE_MINUTES * 60_000);
  if (health === "running") return and(isNull(syncLogs.finishedAt), gte(syncLogs.startedAt, cutoff));
  if (health === "stalled") return and(isNull(syncLogs.finishedAt), lt(syncLogs.startedAt, cutoff));
  return and(isNotNull(syncLogs.finishedAt), eq(syncLogs.status, health));
}

/**
 * 최근 실행 기록. asOf 는 거를 때 쓴 시각이다 — 화면이 줄을 도는 중, 끊김으로 가를 때 같은 시각을 써야
 * 경계의 실행이 "도는 중" 으로 걸러져 "끊김" 으로 그려지지 않는다.
 */
export async function listSyncLogs(opts: { limit?: number; source?: SourceName; health?: SyncRunHealth } = {}): Promise<{ rows: SyncLogRow[]; asOf: number }> {
  await requireAdmin();
  const limit = Math.min(Math.max(opts.limit ?? 100, 1), 500);
  const asOf = Date.now();
  const rows = await getDb()
    .select(syncLogColumns)
    .from(syncLogs)
    .where(and(opts.source ? eq(syncLogs.source, opts.source) : undefined, opts.health ? runHealthWhere(opts.health, asOf) : undefined))
    .orderBy(desc(syncLogs.startedAt))
    .limit(limit);
  return { rows, asOf };
}

// ---------- 매칭 검수 큐 (§4.2) ----------

export type PendingMatch = SourceRefRow & { game: { id: string; slug: string; titleKo: string | null; titleEn: string } };

/**
 * 한 화면에 띄울 검수 큐 길이. 회사, 상품 검수 큐와 같은 값이다 — 더 길면 사람이 훑지 못한다.
 * 상한이 없던 자리다. 지금은 45줄이라 티가 안 나지만 이 큐는 수집이 돌 때마다 자라고,
 * 전수를 그리면 관리자가 실제로 보는 건 앞의 몇 줄인데 화면은 그 전부를 실어 나른다.
 * 남은 수는 countPendingMatches() 로 따로 센다 — 화면이 상한에 걸렸다는 사실을 감추면
 * 관리자는 다 처리했다고 믿고 화면을 닫는다.
 */
export const PENDING_MATCHES_LIMIT = 60;

/** 판정을 기다리는 매칭 수. 화면이 싣는 수(PENDING_MATCHES_LIMIT)와 다를 수 있다 */
export async function countPendingMatches(): Promise<number> {
  await requireAdmin();
  const [row] = await getDb()
    .select({ n: count() })
    .from(gameSourceRefs)
    .where(eq(gameSourceRefs.matchedBy, "pending"));
  return Number(row?.n ?? 0);
}

export async function listPendingMatches(limit: number = PENDING_MATCHES_LIMIT): Promise<PendingMatch[]> {
  await requireAdmin();
  return getDb().query.gameSourceRefs.findMany({
    where: eq(gameSourceRefs.matchedBy, "pending"),
    orderBy: [desc(gameSourceRefs.confidence)],
    limit,
    with: { game: { columns: { id: true, slug: true, titleKo: true, titleEn: true } } },
  });
}

/** 검수 승인: matched_by=manual (크롤러가 덮어쓰지 않음) */
export async function approveMatch(gameId: string, source: SourceName): Promise<void> {
  await requireAdmin();
  const rows = await getDb()
    .update(gameSourceRefs)
    .set({ matchedBy: "manual" })
    .where(and(eq(gameSourceRefs.gameId, gameId), eq(gameSourceRefs.source, source)))
    .returning({ gameId: gameSourceRefs.gameId });
  if (rows.length === 0) throw new Error("해당 소스 매핑이 없습니다");
}

/**
 * 검수 거절: 행을 지우지 않고 "이 소스엔 없다"(none)로 기록한다.
 *
 * 지우면 그 게임은 다시 "ref 가 없는 게임" 이 돼 다음 실행의 큐 선두로 올라오고, 같은 검색이
 * 같은 후보를 데려와 같은 대기표를 또 만든다 — 사람이 거절할수록 큐가 그대로 차는 쳇바퀴다
 * (후보 0건을 기록하지 않아 hltb 큐 선두가 막혔던 것과 같은 머리막힘, match.ts NO_CANDIDATE_EXTERNAL_ID 참고).
 * none 으로 남기면 checked_at 이 갱신돼 NONE_RETRY_DAYS 동안 조용하고, 그 사이 판정 규칙이 좋아지면
 * 재검색 때 제대로 된 후보를 집는다. 거절한 후보 id 는 그대로 둔다 — 무엇을 보고 물렀는지가 남는다.
 *
 * 거절한 상품의 플랫폼 줄도 함께 지운다. 연결만 none 으로 바꾸면 그 줄은 다시 갱신되지 않은 채 화면에 남는다 —
 * 2026-11-17 실측으로 이렇게 남은 엉뚱한 상품 줄이 365개였다(데이터 점검 orphan_store_row 가 남은 것을 잡는다).
 */
export async function rejectMatch(gameId: string, source: SourceName): Promise<void> {
  const admin = await requireAdmin();
  const db = getDb();
  const rows = await db
    .update(gameSourceRefs)
    .set({ matchedBy: "none", confidence: null, checkedAt: new Date() })
    .where(and(eq(gameSourceRefs.gameId, gameId), eq(gameSourceRefs.source, source)))
    .returning({ externalId: gameSourceRefs.externalId });
  if (rows.length === 0) throw new Error("해당 소스 매핑이 없습니다");
  const rejected = rows[0].externalId;
  // none 줄의 번호는 다음 재검색이 덮는다 — 거절은 따로 적어야 오래 간다(db/schema-match)
  await recordMatchRejection(db, { gameId, source, externalId: rejected }, { source: "admin", userId: admin.id });
  // 스토어 소스만 플랫폼 줄이 있다(메타 소스 hltb, 위키데이터 등은 줄이 없다)
  const platforms = (SOURCE_PLATFORMS as Partial<Record<SourceName, readonly string[]>>)[source];
  if (rejected && platforms) {
    await db
      .delete(gamePlatforms)
      .where(
        and(
          eq(gamePlatforms.gameId, gameId),
          eq(gamePlatforms.storeExternalId, rejected),
          inArray(gamePlatforms.platform, platforms as typeof gamePlatforms.platform._.data[]),
          eq(gamePlatforms.region, SOURCE_REGION[source as keyof typeof SOURCE_REGION]),
        ),
      );
  }
}

/** 수동 매핑 upsert (game_id, source) 기준. confidence는 비움 */
export async function setManualRef(gameId: string, source: SourceName, externalId: string, url: string | null): Promise<void> {
  await requireAdmin();
  // 예전에 거절한 상품을 사람이 다시 붙이는 것이면 그 거절은 무른 것이다
  await clearMatchRejection(getDb(), { gameId, source, externalId });
  await getDb()
    .insert(gameSourceRefs)
    .values({ gameId, source, externalId, url, matchedBy: "manual", confidence: null })
    .onConflictDoUpdate({
      target: [gameSourceRefs.gameId, gameSourceRefs.source],
      set: { externalId, url, matchedBy: "manual", confidence: null },
    });
}

// ---------- 게임 상세(관리자) ----------

export type AdminGame = typeof games.$inferSelect & {
  platforms: (typeof gamePlatforms.$inferSelect)[];
  sourceRefs: SourceRefRow[];
  corrections: CorrectionRow[];
};

export async function getGameForAdmin(id: string): Promise<AdminGame | null> {
  await requireAdmin();
  const db = getDb();
  const game = await db.query.games.findFirst({
    where: eq(games.id, id),
    with: { platforms: true, sourceRefs: true },
  });
  if (!game) return null;
  const platformIds = game.platforms.map((p) => p.id);
  const corrections = await db
    .select()
    .from(dataCorrections)
    .where(
      or(
        and(eq(dataCorrections.table, "games"), eq(dataCorrections.rowId, id)),
        platformIds.length > 0
          ? and(eq(dataCorrections.table, "game_platforms"), inArray(dataCorrections.rowId, platformIds))
          : undefined,
      ),
    )
    .orderBy(desc(dataCorrections.createdAt))
    .limit(100);
  return { ...game, corrections };
}

// ---------- 필드 정정 (§4.4 data_corrections lock) ----------

type FieldKind = "text" | "int" | "bool" | "date";
type FieldSpec = { kind: FieldKind; label: string };

/** 허용 테이블, 필드 화이트리스트. 키는 DB 컬럼명(snake_case) — 크롤러가 lock 비교에 쓰는 이름 */
export const CORRECTABLE_FIELDS = {
  games: {
    title_ko: { kind: "text", label: "한글 제목" },
    title_en: { kind: "text", label: "영문 제목" },
    description: { kind: "text", label: "설명" },
    cover_url: { kind: "text", label: "커버 이미지 URL" },
    developer: { kind: "text", label: "개발사" },
    publisher: { kind: "text", label: "배급사" },
    local_max_players: { kind: "int", label: "로컬 최대 인원" },
    online_max_players: { kind: "int", label: "온라인 최대 인원" },
    supports_solo: { kind: "bool", label: "싱글 지원" },
    supports_coop: { kind: "bool", label: "협동 지원" },
    supports_pvp: { kind: "bool", label: "PvP 지원" },
    is_retro: { kind: "bool", label: "레트로" },
  },
  game_platforms: {
    list_price: { kind: "int", label: "정가(KRW)" },
    current_price: { kind: "int", label: "현재가(KRW)" },
    discount_pct: { kind: "int", label: "할인율(%)" },
    current_version: { kind: "text", label: "현재 버전" },
    release_date: { kind: "date", label: "출시일" },
    metacritic_score: { kind: "int", label: "메타크리틱 점수" },
    opencritic_score: { kind: "int", label: "오픈크리틱 점수" },
  },
} as const satisfies Record<string, Record<string, FieldSpec>>;

export type CorrectableTable = keyof typeof CORRECTABLE_FIELDS;
export type CorrectableField<T extends CorrectableTable> = keyof (typeof CORRECTABLE_FIELDS)[T] & string;

/** DB 컬럼명 → drizzle 컬럼 키 매핑 */
const GAME_COLUMN_KEY: Record<CorrectableField<"games">, keyof typeof games.$inferSelect> = {
  title_ko: "titleKo",
  title_en: "titleEn",
  description: "description",
  cover_url: "coverUrl",
  developer: "developer",
  publisher: "publisher",
  local_max_players: "localMaxPlayers",
  online_max_players: "onlineMaxPlayers",
  supports_solo: "supportsSolo",
  supports_coop: "supportsCoop",
  supports_pvp: "supportsPvp",
  is_retro: "isRetro",
};
const PLATFORM_COLUMN_KEY: Record<CorrectableField<"game_platforms">, keyof typeof gamePlatforms.$inferSelect> = {
  list_price: "listPrice",
  current_price: "currentPrice",
  discount_pct: "discountPct",
  current_version: "currentVersion",
  release_date: "releaseDate",
  metacritic_score: "metacriticScore",
  opencritic_score: "opencriticScore",
};

export function isCorrectableTable(v: unknown): v is CorrectableTable {
  return v === "games" || v === "game_platforms";
}
export function isCorrectableField(table: CorrectableTable, v: unknown): v is CorrectableField<typeof table> {
  return typeof v === "string" && Object.hasOwn(CORRECTABLE_FIELDS[table], v);
}

export type CorrectionValue = string | number | boolean | null;

/** 문자열 입력을 필드 타입에 맞게 변환. 빈 문자열은 null(값 지움), bool은 "true"/"on"/"1"만 true */
export function coerceFieldValue(kind: FieldKind, raw: string): CorrectionValue {
  const s = raw.trim();
  switch (kind) {
    case "bool":
      return s === "true" || s === "on" || s === "1";
    case "int": {
      if (s === "") return null;
      if (!/^-?\d+$/.test(s)) throw new Error("정수만 입력할 수 있습니다");
      const n = Number(s);
      if (!Number.isSafeInteger(n)) throw new Error("정수 범위를 벗어났습니다");
      return n;
    }
    case "date": {
      if (s === "") return null;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(new Date(s).getTime())) throw new Error("날짜는 YYYY-MM-DD 형식이어야 합니다");
      return s;
    }
    case "text":
      return s === "" ? null : s;
  }
}

export type CorrectFieldInput = {
  table: CorrectableTable;
  rowId: string;
  field: string;
  after: CorrectionValue;
  lock: boolean;
};

/**
 * 필드 정정: 현재값 조회(before) → UPDATE → data_corrections INSERT (트랜잭션 없이 순차, neon-http 제약)
 * title_en은 NOT NULL이므로 null 정정 불가.
 */
export async function correctField(input: CorrectFieldInput): Promise<{ before: CorrectionValue }> {
  const admin = await requireAdmin();
  const db = getDb();
  if (!isCorrectableTable(input.table)) throw new Error("허용되지 않은 테이블입니다");
  if (!isCorrectableField(input.table, input.field)) throw new Error("허용되지 않은 필드입니다");

  let before: CorrectionValue;
  if (input.table === "games") {
    const field = input.field as CorrectableField<"games">;
    const key = GAME_COLUMN_KEY[field];
    if (field === "title_en" && input.after === null) throw new Error("영문 제목은 비울 수 없습니다");
    const row = await db.query.games.findFirst({ where: eq(games.id, input.rowId) });
    if (!row) throw new Error("게임을 찾을 수 없습니다");
    before = toJsonValue(row[key]);
    const set = { [key]: input.after, updatedAt: new Date() } as Record<string, unknown> as Partial<typeof games.$inferInsert>;
    await db.update(games).set(set).where(eq(games.id, input.rowId));
  } else {
    const field = input.field as CorrectableField<"game_platforms">;
    const key = PLATFORM_COLUMN_KEY[field];
    const row = await db.query.gamePlatforms.findFirst({ where: eq(gamePlatforms.id, input.rowId) });
    if (!row) throw new Error("플랫폼 행을 찾을 수 없습니다");
    before = toJsonValue(row[key]);
    const set = { [key]: input.after } as Record<string, unknown> as Partial<typeof gamePlatforms.$inferInsert>;
    await db.update(gamePlatforms).set(set).where(eq(gamePlatforms.id, input.rowId));
  }

  await db.insert(dataCorrections).values({
    adminUserId: admin.id,
    table: input.table,
    rowId: input.rowId,
    field: input.field,
    before,
    after: input.after,
    lockField: input.lock,
  });
  return { before };
}

function toJsonValue(v: unknown): CorrectionValue {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  return String(v);
}
