-- 도감 등급 사다리(일반, 레어, 에픽)와 시크릿 색(2026-12-14, fitin-app 등급 개편을 옮겼다). 열을 더하고 기본 키만 넓힌다 — 지우는 열은 없다.
-- 기존 레어 카드는 grade 1 로 옮긴다. 시크릿 색 카드는 아직 없으니 기본 키를 (회원, 코드, 시크릿) 으로 바꿔도 겹치는 줄이 없다.
-- 배포 사이 다리(2026-12-14 손으로 만듦, 이 파일 밖): 옛 배포본은 ON CONFLICT (user_id, code) 라 그 두 열의 유일 색인이 있어야 돌아간다.
--   그래서 "crew_cards_user_code_legacy_uq" (user_id, code) 를 따로 만들어 두었다. 새 코드를 배포한 뒤 지운다 — 남아 있으면 시크릿 줄이 들어가지 못한다:
--   DROP INDEX IF EXISTS "crew_cards_user_code_legacy_uq";
-- 되돌리기: 시크릿 줄이 생기기 전이면 기본 키를 (user_id, code) 로 되돌리고 열 셋을 지우면 된다.
ALTER TABLE "crew_cards" ADD COLUMN IF NOT EXISTS "grade" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "crew_cards" ADD COLUMN IF NOT EXISTS "shiny" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "crew_cards" SET "grade" = 1 WHERE "rare" = true AND "grade" = 0;--> statement-breakpoint
ALTER TABLE "crew_cards" DROP CONSTRAINT IF EXISTS "crew_cards_user_id_code_pk";--> statement-breakpoint
ALTER TABLE "crew_cards" ADD CONSTRAINT "crew_cards_user_id_code_shiny_pk" PRIMARY KEY("user_id","code","shiny");--> statement-breakpoint
ALTER TABLE "crew_packs" ADD COLUMN IF NOT EXISTS "result_grade" smallint;--> statement-breakpoint
ALTER TABLE "crew_packs" ADD COLUMN IF NOT EXISTS "result_shiny" boolean;--> statement-breakpoint
UPDATE "crew_packs" SET "result_grade" = CASE WHEN "result_rare" THEN 1 ELSE 0 END, "result_shiny" = false WHERE "result_code" IS NOT NULL AND "result_grade" IS NULL;--> statement-breakpoint
ALTER TABLE "crew_wallets" ADD COLUMN IF NOT EXISTS "profile_shiny" boolean DEFAULT false NOT NULL;
