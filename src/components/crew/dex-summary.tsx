// 도감 머리 판(기획서 7.1). 왼쪽은 "지금 할 일" 인 팩 열기, 오른쪽은 모은 현황과 고르는 팩이다.
// 숫자 넷을 한 줄에 같은 크기로 세우던 때는 무엇을 눌러야 하는지가 안 읽혀서(2026-12-14 사용자 "보기 불편하고 가독성이 별로"),
// 팩 수를 가장 크게 두고 그 아래에 단추를 붙였다. 기한은 "|" 로 잇지 않고 문장 한 줄씩 쓴다 — "2027년 12월 14일까지 6개" 가 무엇의 기한인지 안 읽혔다.
// 꺼진 단추에는 왜 꺼졌는지를 바로 아래 글로 적는다(누를 수 없는 단추만 덩그러니 두지 않는다).
import { ShinyMark } from "@/components/crew/crew-card";
import { Button } from "@/components/ui/button";
import { CREW_TOTAL } from "@/lib/crew/catalog";
import { CREW_OPEN_MAX } from "@/lib/crew/constants";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";

/** 모은 비율. 한 장이라도 있으면 0% 로 적지 않는다 — 처음 받은 카드가 "0% 모았어요" 로 읽히면 김이 샌다 */
function percent(have: number): number {
  const p = Math.floor((have / CREW_TOTAL) * 100);
  return have > 0 ? Math.max(1, p) : 0;
}

/** 등급별 장 수 한 칸. 이름과 숫자를 한 줄에 둔다 — 이름, 숫자를 위아래로 쌓은 칸 넷이 2열로 흩어져 무엇이 무엇의 숫자인지 안 읽혔다(2026-12-15 사용자 "가독성 너무 별로") */
function GradeCount({ label, value, mark }: { label: string; value: number; mark?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 rounded-[var(--radius-xs)] bg-surface-2 px-3 py-2">
      <dt className="text-[13px] font-medium text-mut">
        {label}
        {mark && <ShinyMark className="ml-1" />}
      </dt>
      <dd className="text-[16px] font-extrabold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

export function DexSummary({
  owned,
  rare,
  epic,
  shiny,
  stars,
  packs: held,
  unlimited = false,
  notes,
  busy,
  onOpen,
  onUpgrade,
}: {
  owned: number;
  /** 레어 이상 장 수, 에픽 장 수, 시크릿 색 장 수(오리지널과 따로 센다) */
  rare: number;
  epic: number;
  shiny: number;
  stars: number;
  packs: number;
  /** 관리자: 팩 수와 상관없이 열 수 있다. 큰 숫자 대신 "무제한" 을 쓴다 */
  unlimited?: boolean;
  /** 팩 기한 안내 문장들(오늘의 팩, 가장 빠른 기한). 팩이 없으면 비운다 */
  notes: readonly string[];
  busy: boolean;
  onOpen: (count: number) => void;
  /** 등급 올리기 시트를 연다(fitin 별 조각 교환) */
  onUpgrade: () => void;
}) {
  // 관리자도 팩 수, 안내는 회원과 똑같이 보인다. 다른 점은 팩이 없어도 여는 단추가 남는 것뿐이다
  // (2026-12-15 사용자 "관리자도 똑같이 나오되 카드만 더 깔 수 있는 거야", 앞서 "무제한" 이라고 적던 것을 거뒀다)
  const canOpen = held > 0 || unlimited;
  const openAllCount = held > 1 ? Math.min(held, CREW_OPEN_MAX) : unlimited ? CREW_OPEN_MAX : 0;
  return (
    <section aria-label={M.summaryLabel} className="grid gap-5 rounded-[var(--radius-panel)] bg-surface p-5 shadow-hair md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-8 md:p-6">
      <div className="flex flex-col gap-3">
        <div>
          <h2 className="text-[13.5px] font-semibold text-mut">{M.statPacks}</h2>
          <p className={held > 0 ? "mt-1 text-[34px] font-extrabold leading-none tabular-nums text-acc" : "mt-1 text-[34px] font-extrabold leading-none tabular-nums text-dim"}>
            {fill(M.packsUnit, { 개수: held })}
          </p>
        </div>
        {held > 0 ? (
          <ul className="flex flex-col gap-0.5 text-[13.5px] leading-relaxed text-mut">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        ) : (
          <p className="text-[13.5px] leading-relaxed text-mut">{M.noPacks}</p>
        )}
        {canOpen && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button variant="primary" size="md" onClick={() => onOpen(1)} disabled={busy}>
              {M.open}
            </Button>
            {openAllCount > 1 && (
              <Button variant="soft" size="md" onClick={() => onOpen(openAllCount)} disabled={busy}>
                {fill(M.openAll, { 개수: openAllCount })}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* 오른쪽: 모은 현황(큰 숫자 하나 + 막대), 등급별 장 수(한 줄 셋), 별과 쓰는 곳(한 줄). 줄마다 하나의 이야기만 한다 */}
      <div className="flex flex-col gap-4 border-t border-line-soft pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[13.5px] font-semibold text-mut">{M.statNormal}</h2>
            <span className="text-[13px] tabular-nums text-dim">{fill(M.statPercent, { 퍼센트: percent(owned) })}</span>
          </div>
          <p className="text-[26px] font-extrabold leading-none tabular-nums text-ink">
            {owned}
            <span className="text-[16px] font-bold text-dim"> / {CREW_TOTAL}</span>
          </p>
          <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-ink" style={{ width: `${percent(owned)}%` }} />
          </div>
        </div>
        <dl className={shiny > 0 ? "grid grid-cols-3 gap-1.5" : "grid grid-cols-2 gap-1.5"}>
          <GradeCount label={M.statRare} value={rare} />
          <GradeCount label={M.statEpic} value={epic} />
          {shiny > 0 && <GradeCount label={M.statShiny} value={shiny} mark />}
        </dl>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[14px] text-mut">
            {M.statStars} <strong className="text-[18px] font-extrabold tabular-nums text-ink">{stars}</strong>
            {M.starsUnit}
          </p>
          <Button variant="secondary" size="md" onClick={onUpgrade}>
            {M.upgradeTitle}
          </Button>
        </div>
      </div>
    </section>
  );
}
