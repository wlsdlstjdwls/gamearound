// 무대 크기에 맞춰 카드, 팩 배율과 자리를 정한다(스크롤 없이 한 화면에, 사용자 "불필요 스크롤").
// 위(건너뛰기 자리)와 아래(문구 두 줄)를 뺀 높이에 카드가 들어가게 줄이고, 그 가운데를 카드 중심으로 삼는다.
// 값은 CSS 변수로만 넘긴다 — 효과 층(stage.css)과 반짝이 위치(fx.cardOrbit)가 같은 값을 읽는다.
import { LAYOUT } from "@/components/crew/stage/constants";

/**
 * 큰 카드의 높이 ÷ 폭. 카드 그림이 붙기 전(팩 단계)에 쓰는 어림값이고, 카드가 붙으면 실제 높이를 잰다.
 * 280px 폭 카드를 재면 1.7~1.8 사이였다(설명 글 줄 수에 따라)
 */
export const CARD_RATIO = 1.76;

export function fitStage(st: HTMLElement, cardH = LAYOUT.cardW * CARD_RATIO) {
  const W = st.clientWidth;
  const H = st.clientHeight;
  if (!W || !H) return;
  const avail = Math.max(120, H - LAYOUT.top - LAYOUT.bottom - LAYOUT.captionH - LAYOUT.captionGap);
  const roomW = W - LAYOUT.side * 2;
  const k = Math.min(1, avail / (cardH * LAYOUT.spinGrow), roomW / LAYOUT.cardW);
  const pk = Math.min(1, avail / LAYOUT.packH, roomW / LAYOUT.packW);
  const cy = LAYOUT.top + avail / 2;
  const half = Math.max(cardH * k * LAYOUT.spinGrow, LAYOUT.packH * pk) / 2;
  const set = (n: string, v: string) => st.style.setProperty(n, v);
  set("--cs-cy", `${cy}px`);
  set("--cs-k", String(k));
  set("--cs-pk", String(pk));
  set("--cs-cap", `${cy + half + LAYOUT.captionGap}px`);
  set("--cs-hw", `${(LAYOUT.cardW * k) / 2}px`);
  set("--cs-hh", `${(cardH * k) / 2}px`);
  set("--cs-ch", `${cardH}px`);
  // 결과 모음 문구는 좁은 폰에서 두 줄로 접힌다(390px 실측) — 제목 한 줄 + 작은 글 두 줄 몫을 비워 둔다
  set("--cs-grid-foot", `${LAYOUT.captionH * 2 + LAYOUT.bottom}px`);
}

/** 붙은 카드들의 실제 높이 가운데 가장 큰 값(배율 전, 레이아웃 높이). 없으면 어림값 */
export function measureCards(root: ParentNode): number {
  const hs = [...root.querySelectorAll<HTMLElement>(".cs-front")].map((el) => el.offsetHeight).filter(Boolean);
  return hs.length ? Math.max(...hs) : LAYOUT.cardW * CARD_RATIO;
}
