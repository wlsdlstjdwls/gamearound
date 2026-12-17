// 화면 머리 문장 — 기획서 목업이 화면 맨 위에 세우는 큰 한 문장, 설명, 오른쪽 단추(2026-11-30 라운지 고도화 기획안 v0.3).
// 메뉴 이름 제목(PageHead menuScreen 이 감추는 h1)과 다르다: "출시 전 게임, 먼저 해보고 의견을 남겨요" 처럼 화면이 무엇을 하는 곳인지 말하는 문장이라
// 메뉴 띠와 같은 말을 되풀이하지 않는다. 문구는 기획서 문장을 그대로 받는다(부르는 쪽 messages).
// h1 은 PageHead 가 sr-only 로 이미 세우므로 여기는 h2 다.
import { cn } from "@/lib/cn";

/** eyebrow: 제목 위 작은 이름표(목업의 "성장 사다리" 처럼 화면 이름, 2026-11-30 사용자 "작은 글자 왜 빼니") */
export function ScreenIntro({ eyebrow, headline, lead, action, className }: { eyebrow?: string; headline: string; lead?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6", className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        {/* 이름표는 파랑(2026-11-30 사용자 "성장 사다리는 다시 색상 넣어줘") */}
        {eyebrow && <span className="text-[12.5px] font-bold text-acc">{eyebrow}</span>}
        <h2 className="break-keep text-[21px] font-extrabold leading-[1.25] tracking-[-0.04em] text-ink sm:text-[26px]">{headline}</h2>
        {lead && <p className="max-w-[720px] break-keep text-[14px] leading-[1.6] text-mut">{lead}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/**
 * 화면 머리 문장의 뼈대 — 실물과 같은 세 층(이름표 12.5, 제목 21/26, 설명 14px 줄 22.4)과 오른쪽 단추(36).
 * 이 꼴을 쓰는 화면의 loading 이 같이 쓴다(뼈대는 실물과 같게).
 * narrowLeadLines: 좁은 화면(640 미만)에서 설명이 꺾이는 줄 수. 인디, 명예의 전당, 슈퍼루키 설명은 390px 에서 두 줄이다(2026-12-17 실측).
 *   넓은 화면은 한 줄이다(max-w 720 안에 들어간다)
 */
export function ScreenIntroSkeleton({ action = true, narrowLeadLines = 2 }: { action?: boolean; narrowLeadLines?: number }) {
  return (
    <div aria-hidden className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="skeleton block h-[18px] w-20 rounded" />
        <span className="skeleton block h-[26px] w-[min(420px,85%)] rounded sm:h-[33px]" />
        <span className="flex flex-col">
          {Array.from({ length: narrowLeadLines }, (_, i) => (
            <span key={i} className={cn("flex h-[22.4px] items-center", i > 0 && "sm:hidden")}>
              <span className={cn("skeleton block h-3.5 rounded", i === 0 ? "w-full sm:w-[min(560px,95%)]" : "w-1/2")} />
            </span>
          ))}
        </span>
      </div>
      {action && <span className="skeleton block h-9 w-[108px] shrink-0 rounded-[var(--radius-sm)]" />}
    </div>
  );
}
