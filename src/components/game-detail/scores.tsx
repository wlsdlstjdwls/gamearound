// 상세 히어로의 숫자 두 묶음 — 평점 카드(목업 .critw)와 플레이타임 3칸(목업 .pt).
//
// 평점(2026-11-16 사용자): 평론 매체 셋(Metacritic, OpenCritic, IGN)만, 게임 설명 바로 아래 한 줄에 로고와 함께 나란히 선다.
// 유저 점수는 걷었다 — 스토어마다 재는 방식이 달라(긍정 비율, 별점) 한 줄에 평론 점수와 나란히 두면 같은 잣대로 읽혔다.
// 점수가 없어도 칸 셋은 늘 선다(2026-11-16 사용자). 없는 칸은 흐린 "-" 다 — 칸 수가 게임마다 달라지면 화면이 들쭉날쭉하다.
// IGN 은 2026-10-27 부터 오픈크리틱 리뷰 목록에서 뽑아 온다(adapters/opencritic).
//
// 플레이타임: 세 칸마다 고리 안에 숫자(2026-12-16, PlaytimeTiles 주석). 시간당 가격이 붙는 막대 카드(playtime-card)는 따로 남아 있다 —
// 시간당 가격(SHOW_PRICE_PER_HOUR)을 되살릴 때 그 카드가 다시 쓰인다.
import { DETAIL_MESSAGES as D } from "@/lib/games/detail-messages";
import { toPositiveNumber } from "@/lib/price-per-hour";
import { cn } from "@/lib/cn";
import { stagger } from "@/lib/motion";
import { ClockIcon } from "@/components/ui/icons";
import { CriticLogo, type CriticKey } from "@/components/game-detail/critic-logos";
import { scoreLines, type GameDetail, type PlaytimeDto } from "@/server/services/games";

/** 읽는 순서. scoreLines 는 오픈크리틱을 먼저 주지만 화면은 Metacritic 부터다 */
const CRITICS: readonly CriticKey[] = ["metacritic", "opencritic", "ign"];
/** 점수 없는 칸의 큰 글자. 낭독기에는 "점수 없음" 을 읽힌다 */
const NO_SCORE = "-";

export function CriticScores({ game }: { game: GameDetail }) {
  const lines = scoreLines(game.platforms);
  // 점수가 하나도 없어도 칸 셋은 그대로 선다(2026-11-16 사용자 "평점이 없더라도 해당 영역 표기 필요"). "출시 후 표시돼요" 같은 안내 문구는 걷었다
  return (
    // 보이는 이름표 "평론가 점수" 는 걷었다(2026-11-23 사용자 "문구 제거") — 칸마다 매체 로고와 이름이 선다. 낭독기에는 이름을 남긴다
    <section aria-label={D.scoresLabel} className="mt-auto flex flex-col gap-2">
      <dl className="grid grid-cols-3 gap-2">
        {CRITICS.map((key) => {
          const line = lines.find((l) => l.key === key) ?? null;
          return (
            <div key={key} className="flex min-w-0 flex-col gap-2.5 rounded-[var(--radius-md)] bg-surface px-2.5 py-3 shadow-[var(--elev-card)]">
              <dt className="flex min-w-0 flex-col items-start gap-1.5 sm:flex-row sm:items-center">
                <CriticLogo kind={key} size={18} />
                <span className="whitespace-nowrap text-[11px] font-extrabold text-ink-2 max-sm:text-[12px]">{D.scoreLabel[key]}</span>
              </dt>
              <dd className="flex items-baseline leading-none">
                <span className={cn("text-[26px] font-extrabold tracking-[-0.03em]", line ? "text-ink" : "text-dim-2")}>{line ? line.value : NO_SCORE}</span>
                {line?.suffix && <span className="ml-1 text-[12px] font-semibold text-dim">{line.suffix}</span>}
                {!line && <span className="sr-only">{D.scoreNone}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

const PLAYTIME_KEYS = ["mainStoryHours", "mainExtraHours", "completionistHours"] as const;

/** 이 시간부터는 소수를 떼고 천 단위 쉼표를 찍는다 — "1250.5시간" 은 칸을 넘기고, 100시간 넘는 게임에서 0.5시간은 정보가 아니다 */
const WHOLE_HOURS_FROM = 100;
/** 시간 숫자 — 소수 첫째 자리까지. HLTB 는 25.5 같은 반 시간을 준다 */
function hoursText(h: number): string {
  if (h >= WHOLE_HOURS_FROM) return Math.round(h).toLocaleString("ko-KR");
  return String(Math.round(h * 10) / 10);
}

/**
 * 바늘이 도는 작은 시계(빈 플레이타임 판의 문구 앞). 긴바늘은 한 바퀴 4초, 짧은바늘은 그 열두 배 — 실제 시계와 같은 비례다.
 * 움직임은 globals.css 의 .clock-hand 이고 움직임 줄이기 설정이면 전역 킬스위치가 멈춘다
 */
function PlaytimeClock() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round">
      <circle cx="12" cy="12" r="9.5" strokeWidth="2" />
      <line x1="12" y1="12" x2="12" y2="7.5" strokeWidth="2.4" className="clock-hand clock-hand-hour" />
      <line x1="12" y1="12" x2="12" y2="5" strokeWidth="2" className="clock-hand" />
    </svg>
  );
}

/** 천 시간 넘는 값(MMO)이 하나라도 있으면 숫자를 한 단계 작게 — 고리 안에서 "1,250" 이 넘친다 */
const LONG_HOURS_FROM = 1000;

/** 고리 한 변(px)과 굵기. 오른쪽 기둥의 세 칸(한 칸 약 96px)에 들어가는 크기 */
const RING_SIZE = 80;
const RING_STROKE = 6;
/** 가장 긴 값이 한 바퀴다. 값이 있으면 아주 짧아도 보이게 이만큼은 채운다 */
const RING_FULL = 100;
const RING_MIN = 6;
/**
 * 고리 색 — 한 색을 밝기로만 나눈다(playtime-card 의 막대와 같은 사다리). 길고 짧은 것은 좋고 나쁨이 아니라 값에 뜻을 붙이는 색은 쓰지 않는다
 */
const RING_STROKE_CLASS = { mainStoryHours: "stroke-acc", mainExtraHours: "stroke-acc-2", completionistHours: "stroke-acc-3" } as const;

/** 고리 하나. 그림은 보조 신호라 낭독기에서 숨기고, 값은 가운데 글자와 dd 가 말한다 */
function PlaytimeRing({ pct, strokeClass, index, children }: { pct: number; strokeClass: string; index: number; children: React.ReactNode }) {
  const r = RING_SIZE / 2 - RING_STROKE / 2;
  return (
    <div className="relative grid place-items-center" style={{ width: RING_SIZE, height: RING_SIZE }}>
      <svg width={RING_SIZE} height={RING_SIZE} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={r} fill="none" strokeWidth={RING_STROKE} className="stroke-surface-2" />
        {pct > 0 && (
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={r}
            fill="none"
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            pathLength={RING_FULL}
            className={cn("ring-grow", strokeClass)}
            style={{ ...stagger(index), "--ring-gap": RING_FULL - pct } as React.CSSProperties}
          />
        )}
      </svg>
      <span className="relative flex flex-col items-center leading-none">{children}</span>
    </div>
  );
}

/**
 * 플레이타임 — 세 칸 가로(메인 스토리 | 메인 + 서브 | 완전 정복). 2026-11-23 사용자: 세로 세 줄(이름, 막대, 시간)로 바꿨다가
 * "여전히 보기 그래, 이전처럼 3열이 나을 듯" — 큰 숫자 세 칸으로 되돌렸다. 숫자 밑 얇은 막대는 2026-12-15 걷었다(사용자 "플레이타임 바도 없애줘").
 * 2026-12-16 칸마다 숫자를 고리 안에 넣었다(사용자 "원형으로 된 차트처럼"). 세 칸 가로는 그대로다.
 * 고리는 가장 긴 값(대개 완전 정복)을 한 바퀴로 두고 그만큼 채운다 — 세 값은 몫이 아니라 겹쳐서(메인 < 메인 + 서브 < 완전 정복)
 * 파이로 나누면 합이 전체인 것처럼 읽힌다.
 * 값이 없으면 같은 세 칸에 빈 고리, 흐린 "-" 와 밑에 도는 시계와 문구
 */
export function PlaytimeTiles({ playtime, className }: { playtime: PlaytimeDto | null; className?: string }) {
  const values = PLAYTIME_KEYS.map((k) => ({ key: k, hours: toPositiveNumber(playtime?.[k]) }));
  const empty = values.every((v) => v.hours === null);
  const longHours = values.some((v) => v.hours !== null && v.hours >= LONG_HOURS_FROM);
  const max = Math.max(0, ...values.map((v) => v.hours ?? 0));
  const pctOf = (h: number | null) => (h === null || max <= 0 ? 0 : Math.max(RING_MIN, (h / max) * RING_FULL));
  return (
    // 글자 크기는 화면 폭이 아니라 이 판 폭으로 정한다(@container) — 옆 기둥에 서면 넓은 화면에서도 세 칸이 좁다(2026-11-10)
    <section aria-labelledby="playtime-heading" className={cn("@container flex flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-4 shadow-[var(--elev-card)]", className)}>
      <h2 id="playtime-heading" className="flex items-center gap-1.5 text-[15px] font-extrabold text-ink">
        <ClockIcon size={16} className="text-mut" />
        {D.playtimeTitle}
      </h2>
      <dl className="grid grid-cols-3 gap-1 border-t border-line pt-3.5">
        {values.map((v, i) => (
          <div key={v.key} className="flex min-w-0 flex-col items-center gap-2">
            {/* 이름표가 DOM 에서 먼저다(dl 규칙). 눈에는 고리 아래 선다(order) */}
            <dt className="order-2 max-w-full truncate text-[12px] leading-[1.4] text-mut">{D.playtimeItems[v.key]}</dt>
            <dd className="order-1">
              <PlaytimeRing pct={pctOf(v.hours)} strokeClass={RING_STROKE_CLASS[v.key]} index={i}>
                <span
                  className={cn(
                    "whitespace-nowrap font-extrabold tracking-[-0.03em]",
                    v.hours === null ? "text-dim-2" : "text-ink",
                    longHours ? "text-[15px]" : "text-[19px]",
                  )}
                >
                  {v.hours === null ? "-" : hoursText(v.hours)}
                </span>
                {v.hours !== null && <small className="mt-1 text-[11px] font-bold text-mut">{D.playtimeUnit}</small>}
              </PlaytimeRing>
            </dd>
          </div>
        ))}
      </dl>
      {empty && (
        <p className="flex items-center gap-1.5 text-[12.5px] text-dim">
          <PlaytimeClock />
          {D.playtimeEmpty}
        </p>
      )}
    </section>
  );
}
