"use client";
// 출시예정의 달 탭 띠 — 머리띠 아래 붙어 서서 "어느 달이 있고, 지금 어디를 읽나" 를 말한다.
//
// 칩 줄에서 탭 띠로 바꾼 이유(2026-10-06, 사용자 지적: "상단에 날짜 나열만 되어있어서 불편",
// "가독성이랑 가시성이 떨어진다"). 옛 띠를 재어 보면 이유가 셋이었다:
//   1) 글자가 작고 옅었다. 달 12.5px, 건수 11.5px 회색, 연도는 11px 에 --dim-2(흰 판 대비 3.0:1)라
//      띠가 "누를 것" 이 아니라 각주처럼 읽혔다. 달을 15px 굵게, 건수를 그 아래 한 줄로 내렸다.
//   2) 지금 어느 달을 보고 있는지 띠가 말하지 않았다. 모든 칩이 같은 회색이라 스크롤하는 동안
//      띠는 그냥 날짜 나열이었다. 읽고 있는 달을 브랜드 보라 면으로 켠다(고른 칩과 같은 말, chip.tsx).
//   3) 연도 경계가 칩 사이 글자 하나로만 보였다. 연도를 진한 글자로 세우고 새 해 앞에 세로 선을 긋는다.
//
// 2026-10-07: 띠가 닻이 아니라 **달을 고르는 탭**이 됐다(사용자 지적: "한 화면에 모든 달의 게임을 뿌리는게 문제").
// 누르면 같은 화면이 그 달만 다시 세운다(?month=). 고른 탭은 응답을 기다리지 않고 바로 켠다 —
// 서버가 그 달을 그리는 동안 옛 탭이 켜져 있으면 "눌렀는데 안 먹었다" 로 읽힌다.
//
// 2026-10-27: 해를 한꺼번에 늘어놓지 않는다(사용자: "26년, 27년 다 보여 주는 UI 개선"). 두 해의 달 열몇 개가 한 띠에 서니
// 어디서 해가 바뀌는지 세로 선 하나로만 갈렸다. 이제 왼쪽에 해 고르기(두 해 이상일 때만 단추)가 서고, 띠에는 고른 해의 달만 선다.
// 해를 바꾸면 그 해의 첫 달로 간다 — 해만 바꾸고 달을 안 고르면 띠와 목록이 서로 다른 해를 말한다.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { byYear, upcomingAllHref, upcomingHref, upcomingMonthHref, type UpcomingFilter } from "@/lib/games/upcoming";
import { UPCOMING_MONTH_GROUP, UpcomingMonthStepper } from "@/components/upcoming-month-stepper";
import { useNavGroupGo } from "@/components/ui/nav-pending";
import { isPlainClick } from "@/components/ui/chip-nav";

/** 고른 칩 열쇠 중 "전체 보기" 자리. 달 열쇠(YYYY-MM)와 겹치지 않는다 */
const ALL_KEY = "all";

/**
 * all: 지금 전체 보기다. 좁은 화면은 보기 전환 칩을 걷고 이 띠가 그 일을 한다(2026-11-20 사용자
 * "출시 예정 날짜고르기, 필터링, 전체보기 월별보기, 너무 선택할 게 많고 복잡해") — 스테퍼 시트 맨 위 "전체", 전체 보기의 "다음" 이 첫 달.
 * 넓은 화면은 예전 그대로다 — 전체 보기에서는 띠째 숨는다(page 가 phoneOnly 를 준다).
 */
export function UpcomingMonthNav({ months, activeKey, filter, all = false, phoneOnly = false }: { months: { key: string; total: number }[]; activeKey: string; filter: UpcomingFilter; all?: boolean; phoneOnly?: boolean }) {
  const current = all ? ALL_KEY : activeKey;
  const [picked, setPicked] = useState(current);
  const [prevActive, setPrevActive] = useState(current);
  const navRef = useRef<HTMLDivElement>(null);
  // 넓은 화면 달 칩도 스테퍼와 같은 무리로 간다 — 맨 링크로 가면 틀(NavPendingScope)이 몰라 결과 자리가 흐려지지도, 스켈레톤이 서지도 않았다
  // (2026-12-17 사용자 "출시예정화면은 여전히 로딩바가 나오네": 달 칩을 누르면 옛 달 목록이 그대로 멈춰 있었다)
  const navGo = useNavGroupGo(UPCOMING_MONTH_GROUP);
  const firstKey = months[0]?.key;
  const years = byYear(months);

  // 서버가 다른 달을 세웠으면(뒤로가기, 주소 직접 입력) 그쪽을 따른다 — effect 가 아니라 렌더에서 맞춘다
  if (current !== prevActive) {
    setPrevActive(current);
    setPicked(current);
  }
  // 전체 보기에서 첫 달로 갈 때는 월별을 주소에 적는다 — 꼬리 없는 주소는 기억한 보기(쿠키)로 열려 전체 보기로 되돌아간다
  const monthHref = (key: string) => (all && key === firstKey ? upcomingHref({ monthView: true }, filter) : upcomingMonthHref(key, firstKey, filter));
  const allHref = upcomingAllHref(1, filter);

  // 켜진 탭이 띠 밖으로 밀려 있으면 띠만 가로로 민다. scrollIntoView 는 문서까지 세로로 움직여서 쓰지 않는다
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !tab) return;
    const left = tab.offsetLeft - nav.offsetLeft;
    if (left < nav.scrollLeft || left + tab.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: left - nav.clientWidth / 2 + tab.offsetWidth / 2, behavior: "smooth" });
    }
  }, [picked]);

  // 2026-11-20: 해 고르기를 걷고 달을 한 줄로 잇는다(사용자 "출시 예정화면 날짜 선택하는게 불편"). 해 단추와 달 칩이 두 단계로 갈려
  // 다음 해의 달을 보려면 해를 먼저 바꿔야 했고, 고른 달은 파랑 꽉 찬 큰 칸(52x43)으로 부풀어 띠에서 혼자 튀었다.
  // 이제 달 칩이 오늘부터 끝까지 이어 서고, 해가 바뀌는 첫 달 앞에만 작은 해 머리("2027년")가 선다 — 첫 해도 머리를 단다(어느 해인지 띠가 말한다).
  // 고른 달은 옅은 파랑 면 + 파랑 글자(바닥 탭바의 켜진 칸과 같은 말)로 절제한다. 건수는 달 옆 작은 회색 숫자다.
  // 같은 날 오후 좁은 화면은 이전/다음 스테퍼로 바꿨다(사용자 "음 여전히 날짜 선택이 불편한디") — 390 폭에서는 칩이 두세 개만 보여 한 줄의 장점이 없었다. 넓은 화면은 칩 줄 그대로
  // 좁은 화면은 이전/다음 스테퍼(upcoming-month-stepper, 2026-11-20 사용자 "여전히 날짜 선택이 불편"), 넓은 화면은 달 칩 한 줄이다.
  // 둘이 같은 sticky 띠 안에 서서 띠 높이(--month-nav-h)와 머리띠 아래 붙는 자리는 하나다. 가로 스크롤은 칩 줄 안에서만 일어난다
  return (
    <nav
      aria-label="달 고르기"
      className={cn(
        "sticky top-[var(--header-h)] z-20 -mx-5 flex h-[var(--month-nav-h)] items-center border-b border-line bg-bg/95 px-3 backdrop-blur sm:-mx-7 sm:px-7",
        phoneOnly && "sm:hidden",
      )}
    >
      <div className="w-full sm:hidden">
        <UpcomingMonthStepper months={months} current={activeKey} all={all} hrefOf={monthHref} allHref={allHref} />
      </div>
      <div ref={navRef} className="flex h-full w-full items-center gap-1.5 overflow-x-auto [scrollbar-width:none] max-sm:hidden">
      {years.map((g, i) => (
        // 둘째 해부터 앞 해와 조금 띄운다 — 해 머리가 앞 달 칩에 붙으면 그 달의 꼬리표로 읽힌다
        <div key={g.year} role="group" aria-label={`${g.year}년`} className={cn("flex shrink-0 items-center gap-1.5", i > 0 && "ml-2")}>
          <span aria-hidden className="shrink-0 pr-0.5 text-[12px] font-bold tabular-nums text-dim">
            {g.year}년
          </span>
          {g.months.map((m) => {
            const on = m.key === picked;
            return (
              <Link
                key={m.key}
                href={monthHref(m.key)}
                aria-current={on ? "page" : undefined}
                aria-label={`${g.year}년 ${m.month} ${m.total.toLocaleString("ko-KR")}개`}
                onClick={(e) => {
                  setPicked(m.key);
                  if (!navGo || !isPlainClick(e)) return;
                  e.preventDefault();
                  navGo(monthHref(m.key));
                }}
                className={cn(
                  "press tap-inset flex h-9 shrink-0 items-center gap-1 rounded-full px-3.5 leading-none transition-colors duration-base",
                  on ? "bg-acc-soft text-acc" : "text-ink-2 hover:bg-surface-2 hover:text-ink",
                )}
              >
                <span className={cn("text-[14.5px]", on ? "font-bold" : "font-semibold")}>{m.month}</span>
                {/* 건수는 달 옆 한 단 작게 — 고르는 값은 달이고 숫자는 그 달의 크기다 */}
                <span className={cn("text-[12px] font-medium tabular-nums", on ? "text-acc/80" : "text-dim")}>{m.total.toLocaleString("ko-KR")}</span>
              </Link>
            );
          })}
        </div>
      ))}
      </div>
    </nav>
  );
}
