"use client";
// 다시 조회하는 동안의 결과 자리 — 옛 결과를 그대로 본뜬 뼈대(스켈레톤)를 세운다.
// 결과 자리 둘(ui/nav-pending 의 PendingRegion, game-filters/optimistic 의 PendingResults)이 같이 쓴다 — 두 곳이라 뽑았다(규약 3).
//
// 왜 본뜨나(2026-12-17 사용자 "스켈레톤이 모양이랑 달라"): 처음에는 뼈대를 세 꼴(게임 카드, 카드, 줄)로 미리 그려 두었는데,
// 뉴스 줄, 랭킹, 게시판처럼 실물과 생김새가 달랐다. 화면마다 따로 그리면 실물이 바뀔 때마다 또 어긋난다.
// 그래서 누른 순간 옛 결과의 글자 줄, 그림 자리를 재어(getClientRects) 그 자리에 반짝이는 막대를 세운다 — 카드 판, 구분선은 옛 결과의 것이 그대로 남는다.
//
// 순서: 누르면 옛 결과가 곧바로 흐려지고(빠른 이동에도 눌렸다는 표시), --skeleton-delay 를 넘겨 느릴 때만
// 글자와 그림이 걷히며(.pending-mask) 막대가 떠오른다(.skeleton-delay). 미리 받아 둔 주소처럼 한두 프레임에 끝나면 뼈대는 보이지 않는다.
// 타이머 없이 CSS 지연으로만 잇는다(규약 6). 기다린다는 사실은 aria-busy 가 낭독기에 말하고, 막대는 장식이라 숨긴다.
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Box = { x: number; y: number; w: number; h: number; img: boolean };

/** 막대 수 상한 — 긴 목록에서 재는 일이 한 프레임을 넘기지 않게. 한 화면 남짓(카드 24장의 줄들)이면 충분하다 */
const MAX_BOXES = 600;
/** 글자 줄 상자는 줄 높이 전체라 막대로 세우면 위아래가 붙는다 — 위아래로 이만큼(비율) 깎아 줄 사이를 띄운다 */
const TEXT_INSET = 0.18;

/**
 * 이 요소를 가리는 조상들(overflow 가 visible 이 아닌 것)의 겹친 영역. 줄 수로 자른 글자(line-clamp, 말줄임)와
 * 칸보다 크게 그린 그림(확대해 앉힌 표지)은 잘려 안 보이는 부분까지 재어진다 — 보이는 부분만 막대로 세우려고 자른다
 */
function clipOf(el: Element, root: HTMLElement, cache: Map<Element, DOMRect | null>): DOMRect | null {
  if (cache.has(el)) return cache.get(el)!;
  let clip: DOMRect | null = null;
  const parent = el.parentElement;
  if (parent && parent !== root && root.contains(parent)) clip = clipOf(parent, root, cache);
  const st = getComputedStyle(el);
  if (st.overflowX !== "visible" || st.overflowY !== "visible") {
    const r = el.getBoundingClientRect();
    clip = clip ? intersect(clip, r) : r;
  }
  cache.set(el, clip);
  return clip;
}

function intersect(a: DOMRect, b: DOMRect): DOMRect {
  const x = Math.max(a.left, b.left);
  const y = Math.max(a.top, b.top);
  return new DOMRect(x, y, Math.max(0, Math.min(a.right, b.right) - x), Math.max(0, Math.min(a.bottom, b.bottom) - y));
}

function measure(root: HTMLElement): Box[] {
  const base = root.getBoundingClientRect();
  // 잰 값(getBoundingClientRect)은 확대(html 의 zoom, globals.css)가 걸린 화면 크기이고, 막대의 left, width 는 확대 전 CSS 크기다.
  // 그대로 쓰면 막대가 확대 비율만큼 커지고 밀렸다(2026-12-17 실측 1.1배). 확대 전 폭과 잰 폭의 비로 되돌린다
  const k = base.width > 0 ? root.offsetWidth / base.width : 1;
  const out: Box[] = [];
  const cache = new Map<Element, DOMRect | null>();
  const push = (raw: DOMRect, owner: Element, img: boolean) => {
    const clip = clipOf(owner, root, cache);
    const r = clip ? intersect(raw, clip) : raw;
    if (r.width < 2 || r.height < 2 || out.length >= MAX_BOXES) return;
    const inset = img ? 0 : r.height * TEXT_INSET;
    out.push({ x: (r.left - base.left) * k, y: (r.top - base.top + inset) * k, w: r.width * k, h: (r.height - inset * 2) * k, img });
  };
  // 그림 자리: 사진만. 아이콘(svg)은 재지 않는다 — 그림이 없을 때 서는 자리 표시 아이콘이 회색 판 안에 작은 막대로 또 서서 두 겹이 됐다
  for (const el of root.querySelectorAll("img, video, canvas")) push(el.getBoundingClientRect(), el, true);
  // 글자 자리: 비지 않은 글자 마디의 줄 상자마다
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.textContent?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const range = document.createRange();
  for (let n = walker.nextNode(); n && out.length < MAX_BOXES; n = walker.nextNode()) {
    const owner = n.parentElement;
    if (!owner || owner.closest(".sr-only")) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) push(r, owner, false);
  }
  return joinLines(out);
}

/** 같은 줄에서 거의 붙은 글자 막대를 하나로 잇는다 — "액션, 어드벤처" 처럼 조각난 글자가 점점이 끊긴 막대로 서지 않게 */
const JOIN_GAP = 8;
function joinLines(boxes: Box[]): Box[] {
  const text = boxes.filter((b) => !b.img).sort((a, b) => a.y - b.y || a.x - b.x);
  const out: Box[] = boxes.filter((b) => b.img);
  for (const b of text) {
    const last = out[out.length - 1];
    if (last && !last.img && Math.abs(last.y - b.y) < 2 && Math.abs(last.h - b.h) < 3 && b.x - (last.x + last.w) <= JOIN_GAP && b.x >= last.x) {
      last.w = Math.max(last.w, b.x + b.w - last.x);
      continue;
    }
    out.push({ ...b });
  }
  return out;
}

export function PendingSwap({ pending, className, children }: { pending: boolean; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[] | null>(null);
  // 누른 순간 옛 결과를 잰다. 그리기 전에 재야 첫 프레임부터 자리가 맞는다
  useLayoutEffect(() => {
    setBoxes(pending && ref.current ? measure(ref.current) : null);
  }, [pending]);
  return (
    <div aria-busy={pending || undefined} className="relative">
      <div ref={ref} className={cn("transition-opacity duration-base", pending && "pending-out", className)}>
        {children}
      </div>
      {pending && boxes && (
        <div aria-hidden className="skeleton-delay pointer-events-none absolute inset-0">
          {boxes.map((b, i) => (
            <span
              key={i}
              className={cn("skeleton absolute", b.img ? "rounded-[var(--radius-sm)]" : "rounded-[4px]")}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
