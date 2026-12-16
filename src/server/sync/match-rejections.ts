// 거절한 (게임, 상품) 짝을 적고 읽는다. 표를 왜 따로 두는지는 db/schema-match 머리 주석.
//
// 적는 곳은 사람이 "아니다" 라고 한 자리 둘이다: 매칭 검수의 거절(services/admin rejectMatch)과 데이터 점검의 평점 연결 끊기
// (quality/apply unlinkMetaRef). 검색이 닮지 않았다고 떨어뜨린 none 은 적지 않는다 — 그건 판정이 아니라 그날의 검색 결과라서,
// 규칙이 좋아지면 다시 볼 수 있어야 한다.
import { and, eq } from "drizzle-orm";
import type { Db } from "@/server/db/client";
import { matchRejections, type SourceName } from "@/server/db/schema";
import { createdBy, type AuditSource } from "@/server/db/audit";
import type { SearchCandidate } from "@/server/adapters/types";

export async function recordMatchRejection(
  db: Db,
  input: { gameId: string; source: SourceName; externalId: string },
  actor: { source: AuditSource; userId?: string },
): Promise<void> {
  // 후보 없음 자리표시자(빈 번호)는 거절할 상품이 아니다
  if (!input.externalId) return;
  await db
    .insert(matchRejections)
    .values({ ...input, ...createdBy(actor.source, actor.userId) })
    .onConflictDoNothing();
}

/** 사람이 다시 이 상품을 붙였으면 거절 기록을 지운다 — 남겨 두면 이후 재검색이 맞는 짝을 버린다 */
export async function clearMatchRejection(db: Db, input: { gameId: string; source: SourceName; externalId: string }): Promise<void> {
  await db
    .delete(matchRejections)
    .where(and(eq(matchRejections.gameId, input.gameId), eq(matchRejections.source, input.source), eq(matchRejections.externalId, input.externalId)));
}

export async function rejectedExternalIds(db: Db, gameId: string, source: SourceName): Promise<Set<string>> {
  const rows = await db
    .select({ externalId: matchRejections.externalId })
    .from(matchRejections)
    .where(and(eq(matchRejections.gameId, gameId), eq(matchRejections.source, source)));
  return new Set(rows.map((r) => r.externalId));
}

/** 거절한 상품을 후보에서 뺀다. 빼고 나면 다음으로 닮은 후보가 최선이 된다(없으면 후보 없음) */
export function withoutRejected(candidates: SearchCandidate[], rejected: ReadonlySet<string>): SearchCandidate[] {
  return rejected.size === 0 ? candidates : candidates.filter((c) => !rejected.has(c.externalId));
}
