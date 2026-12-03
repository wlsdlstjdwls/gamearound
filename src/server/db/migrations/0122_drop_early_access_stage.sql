-- 인디 개발 단계에서 앞서 해보기(early_access)를 걷는다(2026-12-03, 사용자 "앞서 해보기 없애기로 했었음").
-- 그 단계였던 글(공개 중 3건)은 사용자 결정대로 데모 공개(demo)로 옮긴다 — 완성 전이라는 뜻을 살리고, 해 볼 수 있는 단계 배지도 그대로다.
-- Postgres 는 enum 값을 지우는 문법이 없어 타입을 새로 만들어 갈아 끼운다. 기본값이 옛 타입을 물고 있어 먼저 떼고 다시 단다.
-- 스팀 태그 "앞서 해보기"(lib/genres, 수집한 게임의 판매 형태)는 다른 것이라 건드리지 않는다.
UPDATE "indie_posts" SET "stage" = 'demo' WHERE "stage" = 'early_access';--> statement-breakpoint
ALTER TABLE "indie_posts" ALTER COLUMN "stage" DROP DEFAULT;--> statement-breakpoint
ALTER TYPE "public"."indie_stage" RENAME TO "indie_stage_old";--> statement-breakpoint
CREATE TYPE "public"."indie_stage" AS ENUM('in_development', 'demo', 'released');--> statement-breakpoint
ALTER TABLE "indie_posts" ALTER COLUMN "stage" SET DATA TYPE "public"."indie_stage" USING "stage"::text::"public"."indie_stage";--> statement-breakpoint
ALTER TABLE "indie_posts" ALTER COLUMN "stage" SET DEFAULT 'in_development';--> statement-breakpoint
DROP TYPE "public"."indie_stage_old";
