// 할인 예측 판(기획서 v2.0 S-05). 계산은 lib/sales/forecast, 여기는 보여 주기만 한다.
//
// 2026-12-16 사용자 확정 시안으로 다시 그렸다. 판이 말하는 것은 셋이고, 무엇을 맨 위에 둘지는 상태가 정한다:
//   세일 중이면   지금 가격 > 다음 세일 > 이전 세일 최저가
//   세일 아니면   다음 세일(언제, 예상가) > 지금 가격 > 이전 세일 최저가
// 우선순위는 지금 가격, 다음 세일, 이전 세일 최저가 순이다(2026-12-16 사용자). 세일 중이 아니면 지금 가격은 정가라
// 할 말이 없어 다음 세일이 맨 위로 오르고, 이전 세일 최저가는 어느 상태에서나 맨 아래다.
// 맨 위는 띄운 큰 칸, 둘째는 흰 칸, 셋째는 회색 칸이다(사용자 "현재 세일 중이면 지금 가격이 맨 위에 포인트, 아니면 다음 세일 예측").
// 값은 서비스 값 줄 그대로 한 줄이다: 빨간 할인율, 굵은 값, 줄 그은 정가(game-card 의 값 줄, 사용자 "줄바꿈되고?").
// 사라, 기다려라는 말하지 않는다 — 이전 기록과 그것으로 본 예상만 적는다. 빨강은 할인율에만 쓴다.
// 옛 판(D-숫자, 아끼는 돈, 값 막대)은 걷었다 — 같은 숫자가 세 번 나오고 권유처럼 읽혔다.
// 예상가가 여럿이면(작년 같은 세일, 최근 세일, 비슷한 게임) 첫째를 크게, 나머지는 이름을 붙여 작게 둔다.
// 바깥 기록(IsThereAnyDeal)을 셈에 썼으면 바닥에 출처를 밝힌다 — 그쪽 이용 약관이 권한다.
import { formatPrice } from "@/lib/currency";
import { cn } from "@/lib/cn";
import { kstDateKey } from "@/lib/format";
import { DETAIL_MESSAGES as D } from "@/lib/games/detail-messages";
import type { Estimate, Forecast } from "@/lib/sales/forecast";
import { CalendarIcon } from "@/components/ui/icons";
import { DiscountText } from "@/components/ui/discount";
import { ITAD_SITE_URL } from "@/lib/sales/forecast";
import type { Currency } from "@/server/db/schema";

type Tier = 1 | 2 | 3;

/** 칸 단계. 1 은 그림자로 띄운 칸, 2 는 흰 칸, 3 은 회색 칸 */
const TIER_BOX: Record<Tier, string> = {
  1: "gap-1.5 bg-surface p-4 shadow-[var(--elev-cover)]",
  2: "gap-1 bg-surface px-3.5 py-3 shadow-[var(--elev-card)]",
  3: "gap-1 bg-surface-2 px-3.5 py-3",
};

const ymd = (iso: string) => kstDateKey(new Date(iso)).split("-");

/** 서비스 값 줄: 빨간 할인율, 굵은 값, 줄 그은 정가를 한 줄에. 접지 않는다 */
function PriceLine({ pct, price, list, currency, big }: { pct: number | null; price: number; list: number | null; currency: Currency; big: boolean }) {
  const discounted = pct !== null && pct > 0;
  return (
    <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap tabular-nums">
      {discounted && (
        <b className={cn("shrink-0 font-extrabold tracking-[-0.02em] text-danger", big ? "text-[20px]" : "text-[16px]")}>
          <DiscountText pct={pct} />
        </b>
      )}
      <b className={cn("shrink-0 font-black tracking-[-0.03em] text-ink", big ? "text-[24px]" : "text-[19px]")}>{formatPrice(price, currency)}</b>
      {discounted && list !== null && (
        <s className={cn("min-w-0 truncate text-dim-2", big ? "text-[13.5px]" : "text-[12.5px]")}>{formatPrice(list, currency)}</s>
      )}
    </span>
  );
}

function Box({ tier, label, aside, children }: { tier: Tier; label: React.ReactNode; aside?: string | null; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col rounded-[var(--radius-panel)]", TIER_BOX[tier])}>
      <div className={cn("flex min-w-0 items-center justify-between gap-2 font-bold", tier === 1 ? "text-[13px] text-ink-2" : "text-[12.5px] text-mut")}>
        <span className="flex min-w-0 items-center gap-1.5">{label}</span>
        {aside && <span className="shrink-0 text-ink-2">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

/** 확정은 검은 면, 예상은 테두리만 — 색이 아니라 면으로 가른다 */
function SureMark({ basis }: { basis: NonNullable<Forecast["next"]>["basis"] }) {
  const sure = basis === "confirmed";
  return (
    <span className={cn("rounded-[var(--radius-sm)] px-1.5 py-px text-[11.5px] font-bold", sure ? "bg-ink text-on-ink" : "text-ink-2 ring-1 ring-line-strong ring-inset")}>
      {D.forecastSure[basis]}
    </span>
  );
}

/** 예상가 하나를 무엇으로 셈했는지 한 문장 */
function estimateSource(e: Estimate): string {
  if (e.basis === "same-sale") return D.forecastSameSaleSource(e.saleName, e.pct);
  if (e.basis === "recent") return D.forecastRecentSource(e.pct);
  return D.forecastPeersSource(e.count, e.pct);
}

const estimateLabel = (e: Estimate) =>
  e.basis === "same-sale" ? D.forecastEstimateLabel["same-sale"](e.saleName) : D.forecastEstimateLabel[e.basis];

/** 둘째부터의 예상가. 이름을 위에, 값 줄을 아래에 — 값 줄은 접지 않는다 */
function OtherEstimates({ estimates, currency }: { estimates: Estimate[]; currency: Currency }) {
  if (estimates.length === 0) return null;
  return (
    <ul className="mt-1 flex min-w-0 flex-col gap-1.5">
      {estimates.map((e) => (
        <li key={e.basis} className="flex min-w-0 flex-col">
          <span className="text-[12.5px] font-bold text-mut">{estimateLabel(e)}</span>
          <PriceLine pct={e.pct} price={e.price} list={e.list} currency={currency} big={false} />
        </li>
      ))}
    </ul>
  );
}

function NextBox({ tier, forecast, currency }: { tier: Tier; forecast: Forecast; currency: Currency }) {
  const { next, estimates } = forecast;
  const [main, ...others] = estimates;
  const big = tier === 1;
  const date = next ? ymd(next.startsAt) : null;
  // 비슷한 게임이 첫 할인까지 걸린 날은 날짜를 달리 말할 길이 없을 때만 붙인다. 일정표가 날짜를 말하는데 덧붙이면
  // 몇 해 전에 나온 게임(Factorio)에도 "출시 약 56일 뒤" 가 붙어 엉뚱하게 읽혔다(2026-12-16 실측)
  const peersDays = !next && main?.basis === "peers" ? main.days : null;
  const sources = [
    next ? (next.basis === "cycle" ? D.forecastCycleSource(next.cycleDays ?? 0) : D.forecastWhenSource[next.basis]) : null,
    main ? estimateSource(main) : null,
    peersDays !== null ? D.forecastPeersWhen(peersDays) : null,
  ].filter(Boolean);
  const when = date ? D.forecastStarts(Number(date[1]), Number(date[2])) : null;
  return (
    <Box tier={tier} label={<>{D.forecastNext}{next && <SureMark basis={next.basis} />}</>}>
      {big ? (
        <>
          {when ? (
            <div className="flex min-w-0 items-baseline justify-between gap-2">
              <b className="text-[24px] font-black tracking-[-0.03em] text-ink">{when}</b>
              <b className="shrink-0 text-[14px] text-ink-2">{D.forecastDaysUntil(next!.daysUntil)}</b>
            </div>
          ) : (
            <b className="text-[18px] text-dim">{D.forecastWhenUnknown}</b>
          )}
          {next?.name && <span className="text-[14px] font-bold text-ink-2">{next.name}</span>}
          <div className="mt-1.5 flex min-w-0 flex-col gap-0.5 border-t border-line-soft pt-2.5">
            {main ? (
              <>
                <span className="text-[12.5px] font-bold text-mut">{D.forecastExpectedLabel}</span>
                <PriceLine pct={main.pct} price={main.price} list={main.list} currency={currency} big />
                <OtherEstimates estimates={others} currency={currency} />
              </>
            ) : (
              <span className="text-[14px] text-mut">{D.forecastExpectedUnknown}</span>
            )}
          </div>
        </>
      ) : (
        <>
          {when ? (
            <b className="text-[16px] text-ink">
              {when}
              <span className="text-[13px] font-medium text-mut"> ({[next!.name, D.forecastDaysUntil(next!.daysUntil)].filter(Boolean).join(", ")})</span>
            </b>
          ) : (
            <b className="text-[15px] text-dim">{D.forecastWhenUnknown}</b>
          )}
          {main ? (
            <>
              <span className="flex min-w-0 items-baseline gap-1.5 text-[13px] text-mut">
                {D.forecastExpectedLabel}
                <PriceLine pct={main.pct} price={main.price} list={main.list} currency={currency} big={false} />
              </span>
              <OtherEstimates estimates={others} currency={currency} />
            </>
          ) : (
            <span className="text-[13px] text-mut">{D.forecastExpectedUnknown}</span>
          )}
        </>
      )}
      {sources.length > 0 && <p className="text-[12px] leading-[1.5] text-dim [word-break:keep-all]">{sources.join(" ")}</p>}
    </Box>
  );
}

function NowBox({ tier, forecast, currency }: { tier: Tier; forecast: Forecast; currency: Currency }) {
  const { running, current } = forecast;
  return (
    <Box tier={tier} label={D.forecastNow} aside={running ? D.forecastRunning(running.name, running.daysLeft) : null}>
      <PriceLine pct={current.pct} price={current.price} list={current.list} currency={currency} big={tier === 1} />
    </Box>
  );
}

function LowestBox({ tier, forecast, currency }: { tier: Tier; forecast: Forecast; currency: Currency }) {
  const { lowest, running, current } = forecast;
  if (!lowest) {
    return (
      <Box tier={tier} label={D.forecastNoSaleLabel}>
        <b className="text-[15px] font-extrabold text-dim-2">{D.forecastNoSale}</b>
      </Box>
    );
  }
  const [year, month] = ymd(lowest.at);
  const diff = current.price - lowest.price;
  const vs = running ? D.forecastVsNow(diff, formatPrice(Math.abs(diff), currency)) : null;
  return (
    <Box tier={tier} label={D.forecastLowest(year, lowest.saleName, Number(month))} aside={vs}>
      <PriceLine pct={lowest.pct} price={lowest.price} list={current.list} currency={currency} big={tier === 1} />
    </Box>
  );
}

export function DiscountForecast({
  forecast,
  currency,
  action,
}: {
  /** null 이면 날짜도 기록도 없다 — 같은 판에 두 줄만 말한다 */
  forecast: Forecast | null;
  currency: Currency;
  action?: React.ReactNode;
}) {
  const order = forecast?.running ? [NowBox, NextBox, LowestBox] : [NextBox, NowBox, LowestBox];
  return (
    // 판은 옆 가격 그래프 높이까지 늘어난다(부르는 쪽 격자가 늘이고, h-full 로 받는다). 단추와 고지는 바닥에 붙는다
    <section aria-labelledby="forecast-heading" className="flex h-full flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-5 shadow-[var(--elev-card)]">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-2 text-mut">
          <CalendarIcon size={20} />
        </span>
        <h2 id="forecast-heading" className="text-[17px] font-extrabold text-ink">
          {D.forecastTitle}
        </h2>
      </div>
      {forecast ? (
        <div className="flex min-w-0 flex-col gap-2">
          {order.map((Block, i) => (
            <Block key={i} tier={(i + 1) as Tier} forecast={forecast} currency={currency} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <p className="text-[17px] font-bold text-ink">{D.forecastEmpty[0]}</p>
          <p className="text-[13px] text-mut">{D.forecastEmpty[1]}</p>
        </div>
      )}
      <div className="mt-auto flex flex-col gap-3 pt-1">
        {action && <div className="flex w-full [&>*]:flex-1">{action}</div>}
        {forecast && <p className="text-[12px] leading-[1.6] text-mut">{D.forecastDisclaimer}</p>}
        {forecast?.external && (
          <p className="text-[12px] leading-[1.6] text-mut">
            {D.forecastCredit.before}
            <a href={ITAD_SITE_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {D.forecastCredit.link}
              <span className="sr-only"> {D.forecastNewWindow}</span>
            </a>
            {D.forecastCredit.after}
          </p>
        )}
      </div>
    </section>
  );
}
