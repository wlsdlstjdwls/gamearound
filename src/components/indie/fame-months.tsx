"use client";
// 명예의 전당의 달 줄 — 달마다 1위 그림 한 칸, 누르면 아래 순위가 그 달로 바뀐다(2026-12-30 사용자가 고른 시안 H3).
//
// 전에는 같은 순위로 가는 길이 둘이었다: "이번 달 주목작" 탭의 달 넘기기(이전, 다음)와 "역대 선정작" 탭의 목록에서 달을 눌러 여는 TOP 10 표.
// 두 길이 같은 순위를 다른 모양으로 보여 줘 어느 쪽이 그 달 순위인지 헷갈렸고, 순위가 빈 달에는 화면이 안내 한 줄뿐이었다.
// 이 줄 하나가 탭, 달 넘기기, 역대 목록을 대신한다 — 지난 달 1위가 늘 화면 위에 서 있어 빈 달에도 볼 것이 있다.
// 순서는 최신 달부터다(이번 달이 맨 왼쪽). 달이 쌓여 줄이 옆으로 길어져도 처음 보이는 칸이 지금과 가까운 달이다.
// 고른 칸은 누른 순간 켜진다(ui/nav-pending 의 무리 "month", AGENTS 6장). 표시는 먹색 테두리 하나다 — 색 줄, 색 면은 쓰지 않는다.
// 좁은 화면은 이 줄만 가로로 밀린다. 지난 달 주소로 바로 들어오면 고른 칸이 보이는 자리까지 줄을 민다.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { isPlainClick } from "@/components/ui/chip-nav";
import { FadeImage } from "@/components/ui/fade-image";
import { TrophyIcon } from "@/components/ui/icons";
import { useNavGroupGo, useNavPicked } from "@/components/ui/nav-pending";
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

/** 달 고르기 무리 이름(ui/nav-pending). 화면에 고르는 줄이 이것 하나다 */
const GROUP = "month";

/** 한 칸: 폭 148(그림 132 + 안쪽 여백) — 달 이름과 "이번 달" 꼬리표가 한 줄에 선다. 390 폭에서 두 칸 남짓 보여 옆으로 더 있다는 것이 읽힌다 */
const CELL = "flex w-[148px] shrink-0 flex-col gap-1.5 rounded-[var(--radius-md)] bg-surface p-2 text-left";
const COVER = "relative block aspect-[460/215] w-full overflow-hidden rounded-[var(--radius-cover)] bg-surface-3";
const ROW = "flex gap-2 overflow-x-auto pb-1";

export type FameMonthCell = {
  ym: string;
  href: string;
  /** "2026년 11월" */
  label: string;
  /** 달 이름 옆 꼬리표("이번 달"). 순위가 아직 움직이는 달임을 말한다 */
  tag?: string;
  /** 그 달 1위 게임 이름. 이번 달에 1위가 아직 없으면 그 사실을 적는다 */
  caption: string;
  /** 그 달 1위 그림. 없으면(이번 달에 1위가 아직 없다, 지워진 게임) 그림 자리에 트로피 그림이 선다 — 글자를 적으면 빈 그림 상자처럼 읽혔다 */
  cover: string | null;
};

export function FameMonths({ cells, current, label }: { cells: readonly FameMonthCell[]; current: string; label: string }) {
  const go = useNavGroupGo(GROUP);
  const picked = useNavPicked(GROUP);
  const row = useRef<HTMLOListElement>(null);
  const on = (c: FameMonthCell) => (picked !== undefined ? picked === c.href : c.ym === current);

  // 고른 칸이 줄 밖(오른쪽)에 있으면 줄만 민다. scrollIntoView 는 문서까지 세로로 움직일 수 있어 쓰지 않는다
  useEffect(() => {
    const box = row.current;
    const cell = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !cell) return;
    const over = cell.offsetLeft + cell.offsetWidth - (box.scrollLeft + box.clientWidth);
    if (over > 0) box.scrollLeft += over;
    else if (cell.offsetLeft < box.scrollLeft) box.scrollLeft = cell.offsetLeft;
  }, [current]);

  return (
    <nav aria-label={label}>
      <ol ref={row} className={cn(ROW, "relative")}>
        {cells.map((c) => {
          const active = on(c);
          return (
            <li key={c.ym} className="shrink-0">
              <Link
                href={c.href}
                scroll={false}
                aria-current={active ? "page" : undefined}
                onClick={(e) => {
                  if (!go || !isPlainClick(e)) return;
                  e.preventDefault();
                  go(c.href);
                }}
                className={cn("press transition-shadow", CELL, active ? "[box-shadow:inset_0_0_0_2px_var(--ink)]" : "shadow-hair hover:shadow-[var(--elev-2)]")}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className={cn("text-[12px] tabular-nums", active ? "font-bold text-ink" : "font-semibold text-mut")}>{c.label}</span>
                  {c.tag && <span className="rounded-[var(--radius-xs)] bg-acc-soft px-1 text-[10.5px] font-bold leading-[16px] text-acc">{c.tag}</span>}
                </span>
                {c.cover ? (
                  <span className={COVER}>
                    <FadeImage src={c.cover} alt="" fill sizes="132px" className="object-cover" />
                  </span>
                ) : (
                  <span aria-hidden className={cn(COVER, "grid place-items-center bg-surface-2 text-dim")}>
                    <TrophyIcon size={22} strokeWidth={1.7} />
                  </span>
                )}
                <span className={cn("truncate text-[12.5px]", active ? "font-bold text-ink" : "text-ink-2")}>{c.caption}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** 첫 화면 뼈대(hall-of-fame/loading) — 칸 수는 모르고 서야 해서 넓은 화면 한 줄을 채울 만큼만 그린다 */
const SKELETON_CELLS = 6;

export function FameMonthsSkeleton() {
  return (
    <ol aria-hidden className={cn(ROW, "overflow-hidden")}>
      {repeat(SKELETON_CELLS, (i) => (
        <li key={i} className={cn(CELL, "shadow-hair")}>
          <Bone className="my-[3px] h-3 w-16" />
          <Bone className="aspect-[460/215] w-full rounded-[var(--radius-cover)]" />
          <Bone className="my-[3.5px] h-3 w-20" />
        </li>
      ))}
    </ol>
  );
}
