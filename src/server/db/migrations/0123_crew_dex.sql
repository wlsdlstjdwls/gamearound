-- 도감(캐릭터 카드 뽑기, 2026-12-11, docs/기획_캐릭터카드_뽑기_도감_2026-12-11.md 8장). 표 셋을 새로 만들기만 한다 — 기존 표는 건드리지 않는다.
-- 캐릭터 목록은 코드 상수(lib/crew/catalog)라 표가 없다. 회원이 가진 카드, 받은 팩, 별만 적는다.
-- 적용 전에도 다른 화면은 그대로다. 도감 화면과 작성자 원은 읽기 실패를 "카드 없음" 으로 받는다(services/crew).
DO $$ BEGIN
	CREATE TYPE "public"."crew_pack_kind" AS ENUM('welcome', 'daily', 'sale', 'pick');
EXCEPTION WHEN duplicate_object THEN null;
END $$;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "crew_cards" (
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"code" text NOT NULL,
	"rare" boolean DEFAULT false NOT NULL,
	"via" text NOT NULL,
	"rare_at" timestamp with time zone,
	"created_by" uuid,
	"created_source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"updated_source" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "crew_cards_user_id_code_pk" PRIMARY KEY("user_id","code")
);--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "crew_packs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"kind" "crew_pack_kind" NOT NULL,
	"grant_key" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"opened_at" timestamp with time zone,
	"result_code" text,
	"result_rare" boolean,
	"result_stars" integer,
	"created_by" uuid,
	"created_source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"updated_source" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "crew_packs_grant_uq" ON "crew_packs" USING btree ("user_id","kind","grant_key");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "crew_packs_unopened_idx" ON "crew_packs" USING btree ("user_id","expires_at") WHERE "crew_packs"."opened_at" is null;--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "crew_wallets" (
	"user_id" uuid PRIMARY KEY NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"stars" integer DEFAULT 0 NOT NULL,
	"profile_code" text,
	"prefer_crew" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	"updated_source" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
