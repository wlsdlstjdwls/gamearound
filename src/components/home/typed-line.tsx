"use client";
// 이야기 홈의 말풍선 글 — 새 의견이 설 때 한 글자씩 써지듯 나타난다(2026-12-29 사용자 "텍스트 타이핑 효과를 주는 게 낫지 않을까").
// 말풍선 위로 빛이 스치고 별이 반짝이던 연출은 같은 날 걷었다("댓글에 반짝이 넣은 거 별로").
//
// 글자 수는 시간에서 계산한다(lib/home/talk 의 typedCount). 타이머로 하나씩 더하면 탭이 뒤에 가 있던 동안 밀려 한꺼번에 쏟아진다.
// 낭독기에는 처음부터 전체 글을 준다(sr-only) — 써지는 중간 글을 읽게 하지 않는다.
// 움직임 줄이기 설정에서는 첫 프레임에 전체를 세운다.
import { useEffect, useState } from "react";
import { typedCount } from "@/lib/home/talk";

export function TypedLine({ text }: { text: string }) {
  // 글자 단위로 자른다 — 그림 글자가 반으로 잘리지 않게
  const chars = Array.from(text);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = Array.from(text).length;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const next = still ? total : typedCount(now - start, total);
      setCount(next);
      if (next < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return (
    <>
      <span className="sr-only">{text}</span>
      {/* 빈 동안에도 줄 높이를 지킨다(폭 없는 글자) — 말풍선이 납작해졌다 커지지 않게 */}
      <span aria-hidden>{count > 0 ? chars.slice(0, count).join("") : "\u200b"}</span>
    </>
  );
}
