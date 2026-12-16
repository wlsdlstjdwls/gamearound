-- 거절한 (게임, 소스, 상품) 짝. 왜 game_source_refs 와 따로인지는 db/schema-match 머리 주석.
-- 새 표를 만들고, 이미 거절된 짝을 옮겨 담는다. 기존 표는 바꾸지 않는다.
-- 옮겨 담는 기준: matched_by='none' 인데 상품 번호가 있고 confidence 가 비었다. 관리자 거절(rejectMatch)과
-- 데이터 점검의 연결 끊기(unlink_meta_ref)만 이 꼴을 남긴다 — 검색 탈락은 confidence 를, 후보 없음은 빈 번호를 남긴다.
-- 되돌리기: DROP TABLE "match_rejections";
CREATE TABLE IF NOT EXISTS "match_rejections" (
  "game_id" uuid NOT NULL REFERENCES "games"("id") ON DELETE CASCADE,
  "source" "source" NOT NULL,
  "external_id" text NOT NULL,
  "created_by" uuid,
  "created_source" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_by" uuid,
  "updated_source" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY ("game_id", "source", "external_id")
);
--> statement-breakpoint
INSERT INTO "match_rejections" ("game_id", "source", "external_id", "created_source", "updated_source")
SELECT "game_id", "source", "external_id", 'migration', 'migration'
FROM "game_source_refs"
WHERE "matched_by" = 'none' AND "confidence" IS NULL AND "external_id" <> ''
ON CONFLICT DO NOTHING;
