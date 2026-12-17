// 게시판 목록 줄(기획서 v2.0 5.2 "목록 행").
// 2026-12-03 사용자 시안 K 확정("밋밋하고 싸 보인다, 딱지, 아이콘이 지저분하다", 참고 클리앙, 에펨코리아).
//   꾸밈을 걷고 글자 굵기와 회색 단계로만 나눈다: 말머리 알약, 게임 딱지 면, 게임패드, 눈, 하트 그림을 모두 뺐다.
//   넓은 화면은 칸 격자다 — 머리 줄이 칸 이름을 한 번만 말하고, 값 칸은 숫자만 가운데 정렬로 선다(그림이 없으니 머리 줄이 뜻을 맡는다).
//   제목 칸: 게임 이름은 제목 위 작은 회색 글자(따로 칸을 주면 자리를 너무 먹고, 제목 뒤에 붙이면 잘렸다), 댓글 수는 먹색 [5].
//   글쓴이 칸: 왼쪽 정렬(가운데면 이름 길이마다 시작점이 흔들렸다). 개발자, 도움왕 같은 표시는 이름 위 아주 작은 굵은 글자 — 딱지, 색 없이.
//   마우스를 올리면 줄 면이 옅게 깔리고 제목이 파랑 + 밑줄, 이름 위 표시(개발자 등)도 파랑(2026-12-03 사용자).
// 좁은 화면은 칸이 다 안 들어가 세 줄로 선다: 말머리 | 게임 줄, 제목, 글쓴이 | 날짜 | 조회 | 추천 값 줄.
// 말머리 칸은 갈래가 섞인 목록(전체 글)에서만 세운다(post-board 가 showCategory 를 넘긴다, 2026-11-30 사용자 "태그가 너무 많다").
import Link from "next/link";
import { CrewAvatar } from "@/components/crew/crew-avatar";
import { EmptyState } from "@/components/empty-state";
import { ChatIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { CATEGORY_LABEL, PROMO_TYPE_LABEL } from "@/lib/community/constants";
import { COMMUNITY_MESSAGES as M } from "@/lib/community/messages";
import { formatPostDate } from "@/lib/format";
import { stagger } from "@/lib/motion";
import { PAID_PRODUCTS_ON } from "@/lib/payments/flags";
import { MAKER_BADGE_MESSAGES } from "@/lib/indie/stats-messages";
import type { PostRowDto } from "@/server/services/community";
import { Bone, repeat } from "@/components/ui/skeleton";

/** 추천이 이만큼이면 숫자를 진하게 — 인기 글이 값 칸에서 저절로 튄다(라운지 급상승 글이 대개 두 자릿수 추천이다) */
const HOT_LIKES = 10;

/** 판(bare 가 아닐 때), 줄 묶음, 줄 상자 — 실물과 스켈레톤이 같은 틀을 쓴다 */
const LIST_PANEL = "overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-hair";
const LIST_ROWS = "divide-y divide-line-soft";
const ROW_BOX = "flex min-h-[60px] flex-col gap-1 px-4 py-3 sm:py-2.5";

/** 칸 폭. 순위, 말머리 칸은 켜질 때만 붙는다. 글쓴이 132px 는 한글 닉네임 8자, 날짜 56px 는 "10.26" 과 "3분 전" 이 든다 */
function gridCols(rank: boolean, category: boolean) {
  return cn(
    "sm:grid sm:items-center sm:gap-x-3",
    rank && category && "sm:grid-cols-[36px_88px_minmax(0,1fr)_132px_56px_56px_48px]",
    rank && !category && "sm:grid-cols-[36px_minmax(0,1fr)_132px_56px_56px_48px]",
    !rank && category && "sm:grid-cols-[88px_minmax(0,1fr)_132px_56px_56px_48px]",
    !rank && !category && "sm:grid-cols-[minmax(0,1fr)_132px_56px_56px_48px]",
  );
}

/** 말머리 옆에 붙던 곁딱지(리뷰 스포 여부, 홍보 유형)는 말머리 아래 작은 글자로. 스포만 빨강 — 읽기 전에 알아야 하는 경고다 */
function SubLabel({ p }: { p: PostRowDto }) {
  if (p.category === "review") return <span className={cn("text-[11px]", p.spoiler ? "font-bold text-danger" : "text-dim")}>{p.spoiler ? M.spoilerOn : M.spoilerOff}</span>;
  if (p.category === "promo" && p.promoType) return <span className="text-[11px] text-dim">{PROMO_TYPE_LABEL[p.promoType]}</span>;
  return null;
}

/** 이름 위에 얹는 표시들. 메이커는 유료 상품을 숨긴 동안 세우지 않는다(lib/payments/flags) */
function authorMarks(p: PostRowDto): string[] {
  const marks: string[] = [];
  if (p.authorIsDeveloper) marks.push(M.developerBadge);
  if (p.authorIsHelper) marks.push(M.helperBadge);
  if (PAID_PRODUCTS_ON && p.authorIsMaker) marks.push(MAKER_BADGE_MESSAGES.label);
  return marks;
}

function Author({ p }: { p: PostRowDto }) {
  const marks = authorMarks(p);
  return (
    // 좁은 화면은 값 한 줄 안이라 표시가 이름 뒤로 들어간다(row-reverse). 넓은 화면은 이름 위
    <span className="inline-flex min-w-0 max-w-full flex-row-reverse items-baseline gap-1 sm:flex-col sm:items-start sm:gap-0.5">
      {marks.length > 0 && <span className="text-[9.5px] font-extrabold leading-none text-ink-2 transition-colors duration-fast group-hover:text-acc">{marks.join(" | ")}</span>}
      {/* 작성자 원(도감 캐릭터나 사진, 2026-12-11 기획서 7.4). 줄 높이를 늘리지 않게 글자 높이에 맞춘 20px */}
      <span className="inline-flex max-w-full items-center gap-1.5">
        <CrewAvatar avatar={p.authorAvatar} name={p.authorName} className="size-5 text-[10px]" />
        <span className="min-w-0 truncate text-ink-2">{p.authorName}</span>
      </span>
    </span>
  );
}

/** 칸 이름 머리 줄 — 넓은 화면에서만. 낭독기는 줄마다 숨은 칸 이름을 읽으므로 머리 줄을 건너뛴다. 스켈레톤도 같은 머리 줄을 세운다 */
function ListHead({ rank, showCategory }: { rank: boolean; showCategory: boolean }) {
  const H = M.listHead;
  return (
    <div aria-hidden className={cn(gridCols(rank, showCategory), "hidden h-10 border-b border-line px-4 text-center text-[12px] font-medium text-dim sm:grid")}>
      {rank && <span>{H.rank}</span>}
      {showCategory && <span>{H.category}</span>}
      <span>{H.title}</span>
      <span>{H.author}</span>
      <span>{H.date}</span>
      <span>{H.views}</span>
      <span>{H.likes}</span>
    </div>
  );
}

/**
 * rankFrom: 순위 번호의 시작값. 쪽을 넘겨도 순위가 1부터 다시 세지 않게 목록이 앞 쪽의 글 수를 넘긴다.
 * bare: 이미 흰 판 안에 서는 목록(게시판 목록, 내 활동) — 판을 한 겹 더 두르지 않는다.
 * quiet: 내 활동 차림 — 댓글 수 빨강(2026-11-23 사용자 "댓글 수량은 빨간색"). 나머지는 게시판과 같다.
 * 홍보 게시판 위 유료 고정 글은 이 줄이 아니라 카드 묶음으로 선다(components/promo/promo-pins, 2026-10-29).
 */
export function PostList({ posts, rank = false, rankFrom = 1, showCategory = true, empty, bare = false, quiet = false }: { posts: PostRowDto[]; rank?: boolean; rankFrom?: number; showCategory?: boolean; empty?: { title: string; description?: string; action?: { href: string; label: string } }; bare?: boolean; quiet?: boolean }) {
  if (posts.length === 0) return <EmptyState icon={<ChatIcon size={22} />} title={empty?.title ?? M.emptyTitle} description={empty?.description ?? M.emptyLead} action={empty?.action} />;
  const cols = gridCols(rank, showCategory);
  const H = M.listHead;
  return (
    <div className={cn(!bare && LIST_PANEL)}>
      <ListHead rank={rank} showCategory={showCategory} />
      <ul className={LIST_ROWS}>
        {posts.map((p, i) => {
          const g = p.game ?? p.indie;
          const sub = showCategory && <SubLabel p={p} />;
          return (
            <li key={p.id} className="enter-item" style={stagger(i)}>
              <Link href={p.href} className={cn(cols, ROW_BOX, "group text-left transition-colors duration-fast hover:bg-surface-4 sm:text-center")}>
                {rank && <span className="hidden text-[13px] font-bold tabular-nums text-acc sm:block">{rankFrom + i}</span>}
                {showCategory && (
                  <span className="hidden flex-col items-center gap-0.5 text-[13px] text-mut sm:flex">
                    {CATEGORY_LABEL[p.category]}
                    {sub}
                  </span>
                )}
                <span className="flex min-w-0 flex-col gap-0.5 text-left">
                  {/* 좁은 화면은 순위, 말머리가 게임 이름 줄 앞으로 들어온다 */}
                  {(g || showCategory || rank) && (
                    <span className={cn("flex min-w-0 items-center gap-1.5 text-[12px] text-mut", !g && "sm:hidden")}>
                      {rank && <span className="font-bold tabular-nums text-acc sm:hidden">{rankFrom + i}</span>}
                      {showCategory && <span className="shrink-0 sm:hidden">{CATEGORY_LABEL[p.category]}</span>}
                      {showCategory && g && <span aria-hidden className="h-2.5 w-px shrink-0 bg-line sm:hidden" />}
                      {g && (
                        <span className="truncate">
                          <span className="sr-only">{M.gameTagLabel}</span>
                          {g.title}
                        </span>
                      )}
                    </span>
                  )}
                  <span className="flex min-w-0 items-baseline gap-1.5">
                    {/* pb 는 말줄임(overflow hidden)이 hover 밑줄을 잘라 먹지 않게 둔 자리다 */}
                    <span className="line-clamp-2 pb-[3px] text-[15px] font-normal leading-[1.4] tracking-[-0.01em] text-ink underline-offset-[3px] transition-colors duration-fast group-hover:text-acc group-hover:underline sm:line-clamp-1">{p.title}</span>
                    {p.commentCount > 0 && <span className={cn("shrink-0 text-[12.5px] font-bold tabular-nums", quiet ? "text-danger" : "text-ink")}>[{p.commentCount}]</span>}
                  </span>
                </span>
                {/* 좁은 화면은 값 넷이 한 줄로. 넓은 화면은 contents 로 풀려 각자 칸에 선다 */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[12.5px] tabular-nums text-dim sm:contents sm:text-[13px]">
                  <span className="flex min-w-0 text-left sm:text-[13px]">
                    <Author p={p} />
                  </span>
                  <span>
                    <span aria-hidden className="mr-2 text-line sm:hidden">|</span>
                    {formatPostDate(p.createdAt)}
                  </span>
                  <span>
                    <span className="sm:sr-only">{H.views} </span>
                    {p.viewCount.toLocaleString("ko-KR")}
                  </span>
                  <span className={cn(p.likeCount >= HOT_LIKES && "font-bold text-ink")}>
                    <span className="sm:sr-only">{H.likes} </span>
                    {p.likeCount.toLocaleString("ko-KR")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 제목 막대 폭 — 줄마다 달라야 실제 글 목록처럼 읽힌다 */
const TITLE_W = ["w-[58%]", "w-[44%]", "w-[66%]", "w-[50%]", "w-[62%]", "w-[40%]", "w-[54%]"] as const;
/** 게임 이름 줄 막대 폭 — 제목보다 짧게, 줄마다 다르게 */
const GAME_W = ["w-28", "w-36", "w-24", "w-32"] as const;

/**
 * 다시 조회 중 PostList 자리(ui/nav-pending 의 PendingRegion). 실물과 같은 판, 머리 줄, 칸 격자, 줄 상자(min-h 60, 헤어라인)에
 * 칸마다 막대 하나씩만 세운다: 제목은 실물 글줄(15px x 1.4 + 밑줄 자리 3px) 안 가운데, 글쓴이는 20px 원 + 이름, 값 칸은 숫자 폭 막대.
 * 좁은 화면은 실물처럼 머리 줄(말머리, 게임) | 제목 | 값 한 줄의 세 단으로 선다. 넓은 화면도 제목 위 게임 이름 줄을 세운다(실측 줄 71)
 */
export function PostListSkeleton({ rank = false, showCategory = true, bare = false, rows = 10 }: { rank?: boolean; showCategory?: boolean; bare?: boolean; rows?: number }) {
  const cols = gridCols(rank, showCategory);
  return (
    <div className={cn(!bare && LIST_PANEL)}>
      <ListHead rank={rank} showCategory={showCategory} />
      <ul className={LIST_ROWS}>
        {repeat(rows, (i) => (
          <li key={i}>
            <div className={cn(cols, ROW_BOX)}>
              {rank && <Bone className="mx-auto hidden h-[13px] w-4 sm:block" />}
              {showCategory && <Bone className="mx-auto hidden h-[13px] w-10 sm:block" />}
              <span className="flex min-w-0 flex-col gap-0.5">
                {/* 게임 이름 줄(12px) — 게임에 묶인 글이 대부분이라 넓은 화면에도 세운다(좁은 화면은 말머리, 순위도 이 줄에 든다) */}
                <Bone className={cn("my-[3px] h-3", GAME_W[i % GAME_W.length])} />
                <Bone className={cn("mb-[6px] mt-[3px] h-[15px]", TITLE_W[i % TITLE_W.length])} />
              </span>
              <span className="flex min-w-0 items-center gap-x-2 sm:contents">
                <span className="flex items-center gap-1.5">
                  <Bone className="size-5 shrink-0 rounded-full" />
                  <Bone className="h-3 w-14" />
                </span>
                <Bone className="h-3 w-10 sm:mx-auto" />
                <Bone className="h-3 w-8 sm:mx-auto" />
                <Bone className="h-3 w-6 sm:mx-auto" />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
