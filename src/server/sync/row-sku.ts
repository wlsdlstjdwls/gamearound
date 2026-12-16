// 갱신, 훑기가 물을 상품 번호를 고르는 SQL 조각. 기기 줄마다 상품이 따로인 소스(PLATFORM_SKU_SOURCES)는 줄의 번호를,
// 나머지는 ref 번호를 쓴다. store-targets 와 price-sweep 이 같은 식을 써야 한쪽만 스위치2 줄을 묻는 일이 없다.
//
// 줄이 없거나(ref 만 있는 게임) 줄 번호가 비었거나 그 소스의 상품 번호 꼴이 아니면 ref 번호로 물러선다 — 처음 받는 게임은 줄이 없다.
import { sql, type SQL } from "drizzle-orm";
import { gamePlatforms, gameSourceRefs } from "@/server/db/schema";
import type { StoreSource } from "@/server/adapters";
import { PLATFORM_SKU_ID_PATTERN, PLATFORM_SKU_SOURCES } from "./constants";

export function rowExternalId(source: StoreSource): SQL<string> {
  const pattern = PLATFORM_SKU_ID_PATTERN[source];
  if (!PLATFORM_SKU_SOURCES.includes(source) || !pattern) return sql<string>`${gameSourceRefs.externalId}`;
  return sql<string>`case when ${gamePlatforms.storeExternalId} ~ ${pattern} then ${gamePlatforms.storeExternalId} else ${gameSourceRefs.externalId} end`;
}
