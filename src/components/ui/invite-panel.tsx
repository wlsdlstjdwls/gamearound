// 참여 권유 판 — 게임이 아직 몇 개 없는 화면(플레이테스트, 명예의 전당, 슈퍼루키, 모든 인디 게임) 아래에 서는 한 장(2026-11-16).
//
// 사용자 "아직 게임 없는 화면도 비어 보이지 않게, 회원들 유도도". 카드가 한두 장뿐인 화면은 아래가 텅 비어 고장처럼 읽혔다.
// 그 자리를 "여기에 당신 게임이 설 수 있다" 는 권유로 채운다: 그림 하나, 한 줄 제목, 한 줄 설명, 단추 둘(무료 가입, 해당 행동).
// 로그인 여부를 묻지 않는다 — 묻는 순간 캐시된 공개 화면이 요청마다 다시 그려진다. 가입한 사람이 "무료 가입" 을 누르면 가입 화면이 홈으로 돌려보낸다.
// 서버 컴포넌트다(상태 없음). 색은 강조 하나 — 판은 옅은 파랑 면, 단추만 채운 파랑이다.
// 좁은 화면에서도 그림은 글 옆에 선다(2026-11-20 사용자 "문구도 아이콘 옆으로 나오게 해서 높이 좀 줄이자"). 전에는 그림, 글, 단추가 세 층으로 쌓였다.
// 그림 칸은 그 폭에서 44px 로 줄인다. 단추 줄만 아래에 꽉 찬 폭으로 남는다
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export function InvitePanel({
  icon,
  eyebrow,
  title,
  body,
  primary,
  secondary,
  solid = false,
  className,
}: {
  icon: React.ReactNode;
  /** 제목 위 작은 이름표(인디게임 허브 "개발자이신가요?", 2026-11-30 목업 06) */
  eyebrow?: string;
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
  /** 채운 파랑 판(성장 사다리 화면, 기획안 v0.3 화면 3 의 6번). 글자는 흰색, 주 단추는 옅은 파랑으로 뒤집는다 */
  solid?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-[var(--radius-panel)] px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-7 sm:py-6",
        solid ? "bg-acc" : "bg-acc-soft",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-acc shadow-[var(--elev-card)] sm:size-14 sm:rounded-2xl max-sm:[&_svg]:size-[22px]">
          {icon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:gap-1">
          {eyebrow && <span className={cn("text-[12.5px] font-bold", solid ? "text-on-ink" : "text-acc")}>{eyebrow}</span>}
          <h2 className={cn("break-keep text-[16px] font-extrabold tracking-[-0.02em] sm:text-[18px]", solid ? "text-on-ink" : "text-ink")}>{title}</h2>
          <p className={cn("break-keep text-[13.5px] leading-[1.5] sm:text-[14px]", solid ? "text-on-ink/85" : "text-mut")}>{body}</p>
        </div>
      </div>
      <div className="flex w-full shrink-0 flex-wrap gap-2 sm:w-auto">
        {secondary && (
          <Link href={secondary.href} className={buttonClass({ variant: "secondary", size: "md", className: "flex-1 sm:flex-none" })}>
            {secondary.label}
          </Link>
        )}
        <Link href={primary.href} className={buttonClass({ variant: solid ? "tint" : "primary", size: "md", className: "flex-1 sm:flex-none" })}>
          {primary.label}
        </Link>
      </div>
    </section>
  );
}
