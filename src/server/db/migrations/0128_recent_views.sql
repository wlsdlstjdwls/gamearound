-- 회원의 최근 본 게임(db/schema-recent-views 머리 주석). 새 표만 만든다 — 기존 표는 바꾸지 않는다.
-- 되돌리기: DROP TABLE "recent_views";
CREATE TABLE IF NOT EXISTS "recent_views" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,
  "ref_id" uuid NOT NULL,
  "viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY ("user_id", "kind", "ref_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "recent_views_user_viewed_idx" ON "recent_views" ("user_id", "viewed_at");
