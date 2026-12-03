// 소식 블록 공통 조각 — 흰 판, 블록 머리, 빈 줄, 딱지 줄, 제목 줄. 줄 블록(lists)과 라운지 홈 블록(lounge/home-blocks)이 같이 쓴다.
// news-blocks 한 파일이 300줄을 넘어 폴더로 갈랐다(2026-11-18). 부르는 쪽 import 경로는 index.ts 가 지킨다.
import Link from "next/link";
import { PostTags } from "@/components/community/badges";
import { cn } from "@/lib/cn";
import { CATEGORY_LABEL } from "@/lib/community/constants";
import { COMMUNITY_MESSAGES as M } from "@/lib/community/messages";
import { formatAgo } from "@/lib/format";
import type { PostRowDto } from "@/server/services/community";

/** 소식 블록과 오른쪽 패널이 같이 쓰는 흰 판 */
export const NEWS_BOX = "overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-hair";

/** 블록 머리 — 제목, 한 줄 설명, 개수, 오른쪽 끝 링크가 한 줄에 선다(목업 .nsh) */
export function NewsHead({ id, title, note, count, action }: { id: string; title: string; note?: string; count?: number; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <h2 id={id} className="text-[17px] font-extrabold tracking-[-0.03em] text-ink">
        {title}
      </h2>
      {note && <span className="min-w-0 flex-1 text-[13px] text-dim">{note}</span>}
      {count !== undefined && count > 0 && <span className="text-[13px] font-semibold text-mut">{M.totalCount(count)}</span>}
      {action && <span className={cn(!note && "ml-auto")}>{action}</span>}
    </div>
  );
}

/**
 * 블록 머리 오른쪽의 작은 이동 링크("전체 글 보기", "개발 현황 보기", "자세히").
 * 늘 밑줄을 긋는다(2026-11-18 사용자 "클릭 가능한 버튼들은 밑줄 좀 쳐줘") — 회색 글자만으로는 누를 수 있는 말인지 안 읽혔다.
 * 색은 회색 그대로, 올리면 먹색으로 짙어진다(파랑 남발 금지)
 */
/** className: 화면 머리 오른쪽에 서는 되돌아가기 링크처럼 손가락 범위(tap)가 필요한 자리에서 덧붙인다 */
export function HeadLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("text-[13px] text-mut underline decoration-line-strong underline-offset-[3px] transition-colors hover:text-ink hover:decoration-ink", className)}>
      {children}
    </Link>
  );
}

export function EmptyRow({ title, lead }: { title: string; lead: string }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-5">
      <p className="text-[14px] font-bold text-ink">{title}</p>
      <p className="text-[12.5px] text-dim">{lead}</p>
    </div>
  );
}

/**
 * 딱지 줄 — 줄 성격 딱지, 관련 게임, 카테고리, 지난 시간(목업 hotRow, waitRow 의 "게임 이름 + 카테고리").
 * 게임 이름이 길면 그것만 잘린다 — 카테고리와 시간은 짧고 늘 읽혀야 한다.
 */
/** phoneQuiet: 좁은 화면에서 게임 이름도 회색 한 톤으로 내린다 — 급상승 줄은 그 폭에서 제목이 주인공이라 굵은 게임 이름이 제목과 다퉜다(lists 의 RisingBlock) */
/** step: 게임 이름 바로 뒤에 붙는 사다리 단계 딱지(라운지 급상승, 2026-11-30). 라운지 글은 관련 게임 대신 묶인 인디 게임 이름이 선다 */
export function MetaLine({ flag, post, now, phoneQuiet = false, step }: { flag?: React.ReactNode; post: PostRowDto; now: number; phoneQuiet?: boolean; step?: React.ReactNode }) {
  const game = post.game?.title ?? post.indie?.title ?? null;
  return (
    <span className="flex min-w-0 items-center gap-2 text-[12px] text-dim">
      {flag}
      {game && <span className={cn("min-w-0 truncate font-semibold text-ink-2", phoneQuiet && "max-sm:font-normal max-sm:text-dim")}>{game}</span>}
      {step}
      <span className={game ? "shrink-0" : "truncate"}>{CATEGORY_LABEL[post.category]}</span>
      <span className="shrink-0">{formatAgo(post.createdAt, now)}</span>
    </span>
  );
}

/** 제목 줄 — 스포, 홍보 유형 딱지가 제목 앞에 붙는다(카테고리는 딱지 줄이 이미 말한다) */
export function TitleLine({ post }: { post: PostRowDto }) {
  return (
    // 좁은 화면은 제목을 두 줄까지 편다(2026-11-20 사용자 "라운지 홈 모바일 가독성") — 한 줄로 자르면 390px 에서
    // "1인 개발 3개월 차, 전투 시스템 갈아엎은 ..." 처럼 글의 요점이 잘려 줄마다 무슨 글인지 안 읽혔다. 딱지는 첫 줄에 붙는다(items-start)
    <span className="flex min-w-0 items-start gap-1.5 sm:items-center">
      <PostTags post={post} showCategory={false} />
      <span className="line-clamp-2 min-w-0 text-[16px] font-bold sm:text-[15.5px] leading-[1.4] tracking-[-0.02em] text-ink group-hover:text-acc sm:line-clamp-1">{post.title}</span>
    </span>
  );
}
