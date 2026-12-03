// 글 높이만큼 늘어나는 입력 칸 — 관리자 업무 메모(admin/task-fields)와 인디 게임 소개 칸(indie/post-form)이 같이 쓴다(AGENTS 3장).
// CSS field-sizing: content 는 사파리가 아직 못 따라와 높이를 직접 잰다. DOM 을 만지므로 클라이언트 컴포넌트에서만 부른다.
/**
 * 글 높이에 칸을 맞춘다. 높이를 비운 뒤 재야 줄었을 때도 따라 줄어든다(rows 가 바닥이다).
 *
 * 잰 값이 0 이면 높이를 쓰지 않는다(2026-10-12): 카드 팝업은 닫힌 <dialog>(display: none) 안에서 먼저 마운트되고
 * showModal 은 그 뒤 effect 에서 불린다. 그 순간 재면 scrollHeight 가 0 이라 칸이 0px 로 박혀 메모가 잘린 채 열렸다.
 * 그럴 땐 rows 높이를 그대로 두고 한 프레임 뒤(팝업이 열린 뒤) 한 번만 다시 잰다 — 계속 기다리면 닫힌 채 남은 칸이 프레임마다 돈다.
 */
export function fitToContent(el: HTMLTextAreaElement | null, retry = true) {
  if (!el) return;
  if (el.getClientRects().length === 0) {
    if (retry) requestAnimationFrame(() => fitToContent(el, false));
    return;
  }
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}
