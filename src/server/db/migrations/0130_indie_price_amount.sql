-- 인디 게임 글의 금액(원). 가격 방식(price_model)이 유료 계열일 때만 뜻이 있고, 비우면 "유료" 로만 보인다.
-- 2026-12-31 사용자 "인디라고 다 무료는 아닐 거 아냐, 등록 폼에 금액 입력이 없나". 비워 둘 수 있는 칸 하나라 기존 줄은 그대로다.
ALTER TABLE "indie_posts" ADD COLUMN IF NOT EXISTS "price_amount" integer;
