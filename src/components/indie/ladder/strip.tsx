// 성장 사다리 한 줄 — 네 단계를 한 줄 카드로, 내 게임이 선 단계에 "내 게임 위치" 를 단다(기획안 v0.3 화면 1 의 2번).
// 라운지 홈과 내 게임 관리가 같이 쓴다. 서버 컴포넌트다(상태 없음).
// 강조는 내 단계 하나에만 옅은 파랑 면이다 — 네 칸에 색을 다 칠하면 어디가 내 자리인지 다시 안 읽힌다(사용자 "파랑 남발").
// 단계 사이 화살표 글자는 쓰지 않는다(AGENTS 4장). 순서는 "1단계" 이름표와 왼쪽에서 오른쪽 배치가 말한다.
import { HeadLink, NewsHead } from "@/components/community/news-blocks";
import { cn } from "@/lib/cn";
import { LADDER, type LadderStep } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";

export function LadderStrip({ current, showMore = true }: { current?: LadderStep | null; showMore?: boolean }) {
  return (
    <section aria-labelledby="ladder-strip-heading" className="flex flex-col gap-2.5">
      <NewsHead id="ladder-strip-heading" title={M.stripTitle} action={showMore ? <HeadLink href={ROUTES.loungeLadder}>{M.stripMore}</HeadLink> : undefined} />
      <ol className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {LADDER.map((s, i) => {
          const mine = s.key === current;
          return (
            <li
              key={s.key}
              aria-current={mine ? "step" : undefined}
              className={cn("enter-item flex min-w-0 flex-col gap-1 rounded-[var(--radius-md)] px-3.5 py-3 sm:px-4", mine ? "bg-acc-soft" : "bg-surface shadow-hair")}
              style={stagger(i)}
            >
              <span className="flex items-center justify-between gap-2">
                <span className={cn("text-[11.5px] font-bold", mine ? "text-acc" : "text-dim")}>{M.step(i + 1)}</span>
                {mine && <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-on-ink">{M.myPosition}</span>}
              </span>
              <span className="text-[15.5px] font-extrabold tracking-[-0.02em] text-ink">{s.name}</span>
              <span className="text-[12.5px] leading-snug text-mut">{s.short}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
