// 바깥에서 받아 온 지난 가격 기록(IsThereAnyDeal, 2026-12-16).
//
// 왜 price_snapshots 에 섞지 않나: 그 표는 우리가 직접 본 값이고, 알림 발송, 가격 그래프, 끝난 할인 정리가 그 표를 "지금 본 값" 으로 읽는다.
// 남이 몇 년 전에 본 값이 거기 섞이면 알림이 옛 값으로 울리거나 그래프가 우리가 본 적 없는 구간을 그린다.
// 그래서 할인 예측(이전 세일, 다음 세일 예상가, 비슷한 게임 통계)만 이 표를 함께 읽는다.
//
// 우리 기록은 2026-09 부터라 같은 세일을 한 번밖에 못 봤다. 예상가가 이전 최저가와 늘 같은 숫자였던 이유다(사용자 "다른 사이트에서 가져와 보던가").
import { index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { auditColumns } from "./audit";
import { gamePlatforms } from "./schema";

/** 가격이 바뀐 순간 하나. 바깥 기록은 스냅샷이 아니라 바뀐 때만 남는 변경 기록이다 */
export const extPricePoints = pgTable("ext_price_points", {
  gamePlatformId: uuid("game_platform_id").references(() => gamePlatforms.id, { onDelete: "cascade" }).notNull(),
  /** 어디서 받았나. 지금은 itad 뿐이다 */
  source: text("source").notNull(),
  capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
  price: integer("price").notNull(),
  listPrice: integer("list_price"),
  discountPct: integer("discount_pct").notNull(),
  ...auditColumns(),
}, (t) => [
  // 같은 기록을 두 번 받아도 한 줄이다 — 백필을 끊었다 다시 돌려도 된다
  primaryKey({ columns: [t.gamePlatformId, t.source, t.capturedAt] }),
  index("epp_source_idx").on(t.source),
]);

/**
 * 플랫폼 행마다 바깥 기록을 물어본 결과. externalId 가 null 이면 그쪽에 이 게임이 없다는 뜻이다(다시 묻지 않는다).
 * fetchedAt 으로 백필을 이어 간다 — 물어본 행은 건너뛴다
 */
export const extPriceRefs = pgTable("ext_price_refs", {
  gamePlatformId: uuid("game_platform_id").references(() => gamePlatforms.id, { onDelete: "cascade" }).notNull(),
  source: text("source").notNull(),
  externalId: text("external_id"),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  points: integer("points").notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.gamePlatformId, t.source] })]);
