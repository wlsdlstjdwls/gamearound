-- 인디 글의 가격 방식(선택 칸, 2026-12-15 사용자 "무료인지 체험판인지 등 입력 받으면 안되나, 선택사항으로").
-- 값은 lib/indie/constants 의 INDIE_PRICE_MODELS(free, free_iap, paid, paid_demo). null 은 적지 않은 것이다.
-- 글자 열로 둔다 — 방식을 더하거나 빼도 열 정의를 바꾸지 않게. 화면이 모르는 값은 적지 않은 것으로 읽는다(asIndiePriceModel).
-- 되돌리기: ALTER TABLE "indie_posts" DROP COLUMN "price_model";
ALTER TABLE "indie_posts" ADD COLUMN IF NOT EXISTS "price_model" text;
