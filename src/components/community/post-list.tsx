// 게시판 목록 줄(기획서 v2.0 5.2 "목록 행"). 한 줄에 제목 하나로 압축해 많은 글을 보여 준다 —
// 말머리, 관련 게임, 제목, 댓글 수가 왼쪽, 작성자, 날짜, 조회, 좋아요가 오른쪽. 좁은 화면에서는 딱지 줄, 제목, 값 줄 세 줄로 선다.
// 말머리는 갈래가 섞인 목록(전체 글)에서만 세운다. 갈래 하나짜리 게시판(개발일지, 질문/피드백)은 2026-11-30 사용자 "태그가 너무 많다,
// 질문/피드백 태그는 필요 없다" 로 걷었다(post-board 가 showCategory 를 넘긴다). 댓글 수는 먹색이다(같은 날 "댓글 숫자는 검은색으로").
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/cn";
import { AuthorName, CategoryTag, PostTags } from "@/components/community/badges";
import { COMMUNITY_MESSAGES as M } from "@/lib/community/messages";
import { formatPostDate } from "@/lib/format";
import { stagger } from "@/lib/motion";
import { GamepadIcon } from "@/components/ui/icons";
import { AWAITING_ANSWER_MAX_COMMENTS } from "@/lib/community/constants";

/** 질문 글이 아직 답을 기다리나(답변 대기 문턱, lib/community/constants) */
const awaitingAnswer = (p: PostRowDto) => p.category === "qna" && p.commentCount <= AWAITING_ANSWER_MAX_COMMENTS;
import type { PostRowDto } from "@/server/services/community";

/**
 * rankFrom: 순위 번호의 시작값. 쪽을 넘겨도 순위가 1부터 다시 세지 않게 목록이 앞 쪽의 글 수를 넘긴다.
 * bare: 이미 흰 판 안에 서는 목록(게시판 목록, 내 활동) — 판을 한 겹 더 두르지 않고 줄 사이 선만 긋는다.
 * 홍보 게시판 위 유료 고정 글은 이 줄이 아니라 카드 묶음으로 선다(components/promo/promo-pins, 2026-10-29).
 */
/** quiet: 내 활동 화면 차림 — 말머리 딱지 회색, 댓글 수 빨강, 제목 hover 밑줄, 줄 hover 는 딱지보다 옅은 면(2026-11-23 사용자) */
export function PostList({ posts, rank = false, rankFrom = 1, showCategory = true, empty, bare = false, quiet = false }: { posts: PostRowDto[]; rank?: boolean; rankFrom?: number; showCategory?: boolean; empty?: { title: string; description?: string; action?: { href: string; label: string } }; bare?: boolean; quiet?: boolean }) {
  if (posts.length === 0) return <EmptyState title={empty?.title ?? M.emptyTitle} description={empty?.description ?? M.emptyLead} action={empty?.action} />;
  return (
    <ul className={cn("divide-y divide-line-soft", bare ? "-mx-1" : "overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-hair")}>
      {posts.map((p, i) => {
        const row = (
          // quiet 에서는 줄 hover 면을 회색 딱지(surface-2)보다 옅은 면으로 — 같은 면이면 마우스를 올린 줄의 딱지가 바탕에 묻혔다(2026-11-23 사용자 "뱃지가 구분이 안 된다")
          <Link href={p.href} className={cn("row-beam group flex min-h-[var(--touch-target)] flex-col gap-1.5 py-3.5 transition-colors sm:flex-row sm:items-center sm:gap-4 sm:py-3", quiet ? "hover:bg-surface-4" : "hover:bg-surface-2", bare ? "rounded-lg px-1" : "px-4")}>
            {/* 좁은 화면은 세 줄이다: 딱지 줄 | 제목(두 줄까지) | 값 줄. 한 줄에 말머리, 상태, 게임 딱지와 제목을 다 세우면
                390px 에서 제목이 "유니티 2..." 로 잘려 글이 하나도 안 읽혔다(2026-11-20 사용자 "글도 하나도 눈에 안들어온다").
                넓은 화면은 딱지 줄이 contents 로 풀려 예전처럼 한 줄에 선다 */}
            <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <span className="flex min-w-0 items-center gap-1.5 empty:hidden sm:contents">
                {rank && <span className="w-6 shrink-0 text-center text-[13px] font-bold tabular-nums text-acc">{rankFrom + i}</span>}
                {/* quiet(내 활동)은 말머리 딱지 하나만 — 스포 여부, 답변 대기, 관련 게임 딱지까지 한 줄에 2~3개씩 서 지저분했다(2026-11-23 사용자) */}
                {quiet ? (
                  showCategory && <CategoryTag category={p.category} quiet />
                ) : (
                  // 게임 이름과 "답변 기다리는 중" 은 딱지가 아니라 제목 위 줄이다(아래, 2026-11-30 사용자 "게임 이름을 글 타이틀 위에", "답변 기다리는 중이 제목 앞이라 불편")
                  <PostTags post={p} showCategory={showCategory} awaiting={false} />
                )}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
              {!quiet && ((p.game ?? p.indie) || awaitingAnswer(p)) && (
                // 게임 이름은 게임패드 그림과 진한 글자로 제목과 가른다(같은 날 "구분이 안 된다")
                <span className="flex min-w-0 items-center gap-2 text-[12px]">
                  {(p.game ?? p.indie) && (
                    <span className="inline-flex min-w-0 items-center gap-1 font-bold text-ink-2">
                      <GamepadIcon size={13} className="shrink-0 text-dim" aria-hidden />
                      <span className="truncate">{(p.game ?? p.indie)!.title}</span>
                    </span>
                  )}
                  {awaitingAnswer(p) && <span className="shrink-0 rounded-md border border-line px-1.5 py-[1px] font-semibold text-mut">{M.awaitingAnswer}</span>}
                </span>
              )}
              <span className="flex min-w-0 items-baseline gap-1.5">
                {/* 제목은 보통 굵기(2026-11-30 사용자 "글제목은 굵기 빼주고"). 내 활동(quiet)은 11-23 모양 그대로 */}
                <span className={cn("line-clamp-2 min-w-0 text-[15px] leading-[1.4] text-ink sm:line-clamp-1 sm:text-[14.5px]", quiet ? "font-semibold underline-offset-4 group-hover:underline" : "font-normal group-hover:text-acc")}>{p.title}</span>
                {/* 댓글 수: quiet(내 활동)은 빨강(2026-11-23 사용자 "댓글 수량은 빨간색"), 게시판은 먹색(2026-11-30 사용자) */}
                {p.commentCount > 0 && <span className={cn("shrink-0 text-[12.5px] font-bold", quiet ? "text-danger" : "text-ink")}>[{p.commentCount}]</span>}
              </span>
              </span>
            </span>
            <span className="flex min-w-0 shrink-0 items-center gap-2.5 text-[12px] tabular-nums text-dim sm:gap-3 sm:text-[12.5px]">
              <AuthorName post={p} className="max-w-[120px] truncate" />
              <span>{formatPostDate(p.createdAt)}</span>
              <span>
                {M.views} {p.viewCount.toLocaleString("ko-KR")}
              </span>
              <span>
                {M.likes} {p.likeCount.toLocaleString("ko-KR")}
              </span>
            </span>
          </Link>
        );
        return (
          <li key={p.id} className="enter-item" style={stagger(i)}>
            {row}
          </li>
        );
      })}
    </ul>
  );
}
