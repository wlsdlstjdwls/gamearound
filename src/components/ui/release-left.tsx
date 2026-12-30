"use client";
// 출시까지 남은 날("5일 뒤") — 출시 예정 카드의 큰 글자.
// 브라우저가 센다: 카드는 한 시간씩 캐시되는 서버 조각이라 서버가 세면 자정을 넘긴 뒤에도 어제의 수가 남는다(ui/release-today-mark 와 같은 이유).
// 그렇다고 비워 두었다 채우지는 않는다 — 서버가 센 값을 먼저 그리고(serverToday), 브라우저의 오늘이 다를 때만 갈아 끼운다. 대부분은 같은 값이라 깜빡이지 않는다.
import { useSyncExternalStore } from "react";
import { kstDateKey } from "@/lib/format";
import { releaseLeftText } from "@/lib/games/release-left";

/** 날이 바뀌는 순간을 듣지 않는다 — 화면을 연 채 자정을 넘기는 일은 드물고, 다음 이동 때 다시 센다 */
const subscribe = () => () => {};
const todayKey = () => kstDateKey(new Date());

export function ReleaseLeft({ day, serverToday, className }: { day: string; serverToday: string; className?: string }) {
  const today = useSyncExternalStore(subscribe, todayKey, () => serverToday);
  return <span className={className}>{releaseLeftText(day, today)}</span>;
}
