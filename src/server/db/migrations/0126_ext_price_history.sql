-- 바깥 가격 기록(IsThereAnyDeal) 두 표. 왜 price_snapshots 와 따로인지는 db/schema-ext-history 머리 주석.
-- 새 표만 만든다 — 기존 표를 건드리지 않는다.
-- 되돌리기: DROP TABLE "ext_price_points"; DROP TABLE "ext_price_refs";
CREATE TABLE IF NOT EXISTS "ext_price_points" (
  "game_platform_id" uuid NOT NULL REFERENCES "game_platforms"("id") ON DELETE CASCADE,
  "source" text NOT NULL,
  "captured_at" timestamp with time zone NOT NULL,
  "price" integer NOT NULL,
  "list_price" integer,
  "discount_pct" integer NOT NULL,
  "created_by" uuid,
  "created_source" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" uuid,
  "updated_source" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY ("game_platform_id", "source", "captured_at")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "epp_source_idx" ON "ext_price_points" ("source");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ext_price_refs" (
  "game_platform_id" uuid NOT NULL REFERENCES "game_platforms"("id") ON DELETE CASCADE,
  "source" text NOT NULL,
  "external_id" text,
  "fetched_at" timestamp with time zone NOT NULL,
  "points" integer NOT NULL,
  "created_by" uuid,
  "created_source" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" uuid,
  "updated_source" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY ("game_platform_id", "source")
);
