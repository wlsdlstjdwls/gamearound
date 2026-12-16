// 사람이(또는 데이터 점검기가) "이 게임에 이 상품은 아니다" 라고 판정한 짝.
//
// 왜 따로 두나(2026-12-16): 거절은 game_source_refs 를 none 으로 내리고 거절한 상품 번호를 그 줄에 남겼다. 그런데 none 줄은
// NONE_RETRY_DAYS 뒤 다시 검색되고, 재검색은 그 줄을 새 결과로 덮는다 — 같은 검색은 같은 후보를 데려오므로 거절한 상품이 다시
// pending 으로, 다른 게임이 그 상품을 놓았으면 auto 로 돌아왔다. 실제로 "Call of Duty" 행에서 뗀 PS 상품(지금은 모던 워페어 4)이
// 14일 뒤 같은 제목 1.00 으로 다시 붙을 참이었다. (게임, 소스)당 한 줄인 ref 에는 "아닌 것" 여러 개를 담을 자리가 없어서 표를 나눴다.
//
// discovery_ignores 와 다른 점: 그 표는 (소스, 상품) 하나를 발견에서 통째로 빼는 것이고, 이 표는 특정 게임과의 짝만 막는다.
// 같은 상품이 다른 게임에는 맞을 수 있다(The Midnight Walk 상품은 The Midnight Walkers 가 아닐 뿐 제 게임에는 맞다).
import { pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { auditColumns } from "./audit";
import { sourceEnum } from "./schema-enums";
import { games } from "./schema";

export const matchRejections = pgTable("match_rejections", {
  gameId: uuid("game_id").references(() => games.id, { onDelete: "cascade" }).notNull(),
  source: sourceEnum("source").notNull(),
  externalId: text("external_id").notNull(),
  ...auditColumns(),
}, (t) => [primaryKey({ columns: [t.gameId, t.source, t.externalId] })]);
