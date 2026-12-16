/*
 * 할인율 글자 — "-20%" 의 부호만 따로 들어 올린다.
 *
 * 왜 필요한가(2026-09-22 실측, Chromium canvas TextMetrics):
 * 붙임표(U+002D)의 **잉크 중심이 숫자 잉크 중심보다 아래**에 있다.
 *
 *   48px / weight 800 기준, 베이스라인 위 단위
 *   ┌────────────────┬──────────┬──────────┬──────────────┐
 *   │ 폰트           │ 숫자 중심 │ 붙임표 중심 │ 차이          │
 *   ├────────────────┼──────────┼──────────┼──────────────┤
 *   │ Pretendard 800 │   17.5   │   13.5   │ -4.0 = 0.083em│
 *   │ Segoe UI 800   │   17.0   │   12.5   │ -4.5 = 0.094em│
 *   └────────────────┴──────────┴──────────┴──────────────┘
 *
 * 숫자는 베이스라인에서 cap 까지 꽉 차는 라이닝 피겨고, 붙임표는 소문자 사이(x-o-x)에 놓이도록
 * x-height 기준으로 그려진다. 둘의 광학 중심이 애초에 다르다 — 폰트 결함이 아니라 설계 의도라
 * 폰트를 갈아도 그대로 남는다. 12px 배지에서 약 1px 처지고, 그게 "미세하게 안 맞는" 정체다.
 *
 * 흔한 처방 둘은 실측으로 버렸다:
 * - 수학 빼기표(U+2212)로 교체: Pretendard 는 붙임표와 **완전히 같은 높이**(13.5)라 0 개선,
 *   Segoe UI 도 13.0 으로 0.01em 뿐이다. (Arial 이었으면 들었다 — 폰트마다 다르다.)
 * - tabular-nums 의심: 무죄다. Segoe UI 는 숫자가 이미 등폭(0 과 2 모두 28.76)이라 이 속성이
 *   붙임표 자리를 건드리지 않는다. 다만 Pretendard 800 은 숫자 폭이 제각각(0=32.74, 2=29.70)이라
 *   body 의 tabular-nums 가 "-11%" 와 "-80%" 의 폭을 맞춰 주는 값은 한다 — 떼면 안 된다.
 *
 * 올리는 값은 두 폰트의 가운데를 잡아 0.085em 으로 둔다(둘과의 오차는 12px 에서 0.1px 미만이라
 * 눈에 닿지 않는다). transform 은 자리를 차지하지 않으므로 배지 폭과 줄 위치는 그대로다.
 *
 * 글자를 막대(span)로 바꿔 그리지 않은 이유: "-20%" 는 복사되고 낭독되는 값이다.
 * 부호를 도형으로 만들면 둘 다 잃는다.
 *
 * OG 이미지(satori)는 이 컴포넌트를 쓰지 못한다 — 거기는 lib/format 의 formatDiscount 문자열 그대로다.
 */
import { formatDiscount } from "@/lib/format";
import { cn } from "@/lib/cn";
import { GAME_MESSAGES } from "@/lib/games/messages";

/** 붙임표를 숫자 광학 중심에 맞춰 올리는 폭. 근거는 파일 상단 표 */
const SIGN_LIFT = "-0.085em";

/**
 * 할인율 배지 — 채운 파랑 면에 흰 글자(게임 목록 카드의 모양, 2026-10-07 사용자 선택).
 * 2026-10-27 상세 가격 카드, 스크롤 머리바, 찜 카드가 저마다 다른 모양(연파랑 알약, 파랑 글자만)이라 이것 하나로 모았다
 * (사용자: "뱃지 배경색도 게임 목록 카드의 뱃지 형태로", "최저가 카드가 연파랑으로 칠해져 있어 배지가 티가 안 난다").
 * md 는 카드의 값 옆, sm 은 줄 안(머리바, 찜 카드의 플랫폼 줄)이다.
 */
const BADGE_SIZE = {
  md: "px-1.5 py-0.5 text-[15px] sm:text-[14px]",
  sm: "px-1.5 py-[3px] text-[12px]",
} as const;

export function DiscountBadge({ pct, size = "md", className }: { pct: number | null | undefined; size?: keyof typeof BADGE_SIZE; className?: string }) {
  if (!pct || pct <= 0) return null;
  return (
    // self-center: 값과 baseline 으로 맞추면 면이 위로 떠 보인다(글자 크기가 다르다)
    // 채운 빨강(2026-11-23 사용자 "모든 목록의 게임 카드 할인율 배지는 빨간색으로") — 가격 비교 카드의 DiscountRate 와 같은 색이다
    <span className={cn("inline-flex shrink-0 items-center self-center rounded-[var(--radius-xs)] bg-danger font-extrabold leading-none tracking-[-0.02em] text-on-ink", BADGE_SIZE[size], className)}>
      <DiscountText pct={pct} />
    </span>
  );
}

/** 빨간 할인율 글자 크기. lg 는 가격 비교 카드(값 22~24px), sm 은 합친 카드의 줄(값 18~19px) — 값보다 한 단계 작게 */
const RATE_SIZE = {
  lg: "text-[18px] sm:text-[20px]",
  sm: "text-[15px] sm:text-[16px]",
} as const;

/**
 * 값 앞에 서는 빨간 할인율 글자(플랫폼별 가격 비교, 2026-11-23 사용자 "할인율이 금액 앞에, 빨간색으로").
 * 2026-12-16 채운 배지에서 글자로 바꿨다(사용자 "할인율 뱃지 말고 그냥 빨간 숫자로"). 게임 카드, 할인 예측의 값 줄과 같은 모양이다.
 * 값과 글자 기준선을 맞추므로 부르는 쪽은 items-baseline 으로 세운다
 */
export function DiscountRate({ pct, size = "lg", className }: { pct: number | null | undefined; size?: keyof typeof RATE_SIZE; className?: string }) {
  if (!pct || pct <= 0) return null;
  return (
    <b className={cn("shrink-0 font-extrabold leading-none tracking-[-0.02em] text-danger tabular-nums", RATE_SIZE[size], className)}>
      <DiscountText pct={pct} />
    </b>
  );
}

/**
 * 역대 최저가 배지. 할인율 배지(채운 파랑) 옆에 서서 같은 높이를 쓰되 연한 면으로 한 단계 낮춘다 —
 * 두 배지가 같은 채운 면이면 어느 것이 값인지 눈이 고르지 못한다. 초록은 쓰지 않는다(관리자, 사용자 화면 공통 색 규칙)
 */
export function HistoricLowBadge({ show, size = "md", className }: { show: boolean | null | undefined; size?: keyof typeof BADGE_SIZE; className?: string }) {
  if (!show) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center self-center whitespace-nowrap rounded-[var(--radius-xs)] bg-acc-soft font-bold leading-none tracking-[-0.02em] text-acc", HISTORIC_LOW_SIZE[size], className)}>
      {GAME_MESSAGES.historicLowLabel}
    </span>
  );
}

/** 역대 최저가 배지 크기. 할인율 배지(BADGE_SIZE)보다 글자를 작게 — 숫자가 아니라 말이라 같은 크기면 더 커 보인다 */
const HISTORIC_LOW_SIZE = {
  md: "px-1.5 py-[3px] text-[12px]",
  sm: "px-1.5 py-[3px] text-[11px]",
} as const;

export function DiscountText({ pct }: { pct: number | null | undefined }) {
  const text = formatDiscount(pct);
  if (!text) return null;
  // formatDiscount 는 늘 "-" 로 시작한다. 그 한 글자만 떼어 올린다
  return (
    <>
      <span className="inline-block" style={{ transform: `translateY(${SIGN_LIFT})` }}>
        {text.slice(0, 1)}
      </span>
      {text.slice(1)}
    </>
  );
}
