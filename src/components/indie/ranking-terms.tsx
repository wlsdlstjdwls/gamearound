// 순위 낱말 풀이 판 — 인디 허브, 명예의 전당, 슈퍼루키 화면이 같이 쓴다(2026-12-15 사용자 "랭킹 용어는 산정 방식 설명이 없다").
// 접어 둔다: 순위를 보러 온 사람에게 풀이가 먼저 펼쳐지면 목록이 밀린다. 궁금한 사람만 연다.
// 문구는 lib/indie/ladder 의 RANKING_TERMS 하나다 — 세 화면이 다른 말을 하지 않게.
import Link from "next/link";
import { Collapsible } from "@/components/ui/collapsible";
import { TEXT_LINK } from "@/components/ui/button";
import { RANKING_TERMS } from "@/lib/indie/ladder";
import { LADDER_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { ROUTES } from "@/lib/routes";
import { cn } from "@/lib/cn";

export function RankingTerms({ className }: { className?: string }) {
  return (
    <Collapsible title={M.termsTitle} size="sub" className={cn("rounded-[var(--radius-md)] bg-surface px-4 py-3 shadow-hair", className)}>
      <dl className="flex flex-col gap-3 pt-3">
        {RANKING_TERMS.map((t) => (
          <div key={t.term} className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
            <dt className="shrink-0 text-[13.5px] font-bold text-ink sm:w-28">{t.term}</dt>
            <dd className="text-[13.5px] leading-[1.6] text-mut">{t.body}</dd>
          </div>
        ))}
      </dl>
      <Link href={ROUTES.loungeLadder} className={cn(TEXT_LINK, "mt-3 w-fit text-[13px]")}>
        {M.termsMore}
      </Link>
    </Collapsible>
  );
}
