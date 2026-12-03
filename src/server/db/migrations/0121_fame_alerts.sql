-- 이번 달 순위 알림(2026-12-03, 라운지 고도화 기획안 v0.3 "이번 달 순위 알림: 월초 시작, 월말 마감 임박", services/indie/fame-alerts).
-- 알림 갈래를 따로 둔 이유: 알림함에서 트로피 그림으로 갈라 보이고, 같은 달에 두 번 보내지 않는 확인이 갈래와 링크로 선다.
-- 템플릿 행은 새 enum 값을 쓰지 않으므로(notify_medium 'web' 은 0097 에서 이미 있다) 같은 파일에 둔다.
ALTER TYPE "public"."notification_kind" ADD VALUE IF NOT EXISTS 'ranking';--> statement-breakpoint
INSERT INTO "notify_templates" ("code", "name", "category", "medium", "channel", "subject", "body", "system", "created_source", "updated_source") VALUES
  ('web.fame_start', '이번 달 순위 시작', 'member', 'web', NULL, NULL, $${월}월 명예의 전당 순위가 새로 시작됐어요. 이번 달 찜 {찜문턱}개부터 순위에 올라요$$, true, 'system', 'system'),
  ('web.fame_closing', '이번 달 순위 마감 임박', 'member', 'web', NULL, NULL, $${월}월 순위 확정까지 {남은날}일 남았어요. '{게임}' {지금자리}$$, true, 'system', 'system')
ON CONFLICT DO NOTHING;
