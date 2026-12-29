-- 목록 집계에 스팀 할인 종료 시각을 담는다(db/list-agg 의 steamSaleEndsAt 주석). 열 하나만 더한다 — 기존 열, 행은 바꾸지 않는다.
-- 값은 sync/list-stats 가 채운다. 처음에는 pnpm stats:list 로 한 번 채운다.
-- 되돌리기: ALTER TABLE "game_list_stats" DROP COLUMN "steam_sale_ends_at";
ALTER TABLE "game_list_stats" ADD COLUMN IF NOT EXISTS "steam_sale_ends_at" timestamp with time zone;
