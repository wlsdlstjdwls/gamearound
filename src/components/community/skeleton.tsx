// 게시판 화면 뼈대 — 목록(post-board), 글 상세(post-detail), 글쓰기(post-form)의 loading.tsx 가 같이 쓴다.
//
// 게시판 목록은 리뷰, 공략, 홍보, 전체 글, 라운지 셋이 한 틀(post-board)을 쓰니 뼈대도 한 벌이다. 화면마다 따로 그리면
// 틀이 바뀔 때 일곱 곳 중 몇 곳만 따라가 "이 게시판만 뼈대가 다르다" 가 생긴다. 다른 점(왼쪽 메뉴 칸 수, 홍보 유형 칩)만 값으로 받는다.
// 줄 높이는 실물 클래스를 그대로 옮겼다 — 상세 판 p-5/sm:p-8, 칸 46. 목록 줄은 post-list 의 스켈레톤이 실물 줄 상자를 같이 쓴다.
import { cn } from "@/lib/cn";
import { FieldSkeleton, SegmentedSkeleton, TextareaSkeleton } from "@/components/ui/form-skeleton";
import { PostListSkeleton } from "@/components/community/post-list";
import { Bone, PageHeadSkeleton, repeat, SkeletonPage } from "@/components/ui/skeleton";

/** 보조 메뉴 칸 이름 막대 폭 — 전체 글, 리뷰, 공략, 홍보 순(글자 수가 달라 같은 폭이면 표로 읽힌다) */
const MENU_LABEL_W = ["w-10", "w-7", "w-7", "w-7"];

/** 목록 첫 화면 줄 수 — 한 쪽은 20줄(POSTS_PAGE_SIZE)이지만 첫 화면에 보이는 만큼만 세운다 */
const BOARD_SKELETON_ROWS = 10;

/**
 * 게시판 목록 한 벌(post-board) — 머리(제목, 설명, 글쓰기 단추), 왼쪽 보조 메뉴 판(이름표, 칸 이름 + 글 수, 이용 안내 줄),
 * 오른쪽 흰 판(판 이름 + 글 수 | 범위 고르기, 검색 칸, 검색 단추 | 전체글, 인기글 네모 칩 | 글 목록), 맨 아래 각주.
 * 글 목록은 다시 조회 중 자리와 같은 뼈대(post-list 의 PostListSkeleton)다 — 2026-12-03 칸 격자 표로 바뀐 실물(머리 줄, 제목 칸, 글쓴이 원, 값 칸)을
 *   옛 한 줄 목록 뼈대가 못 따라가 2026-12-17 바꿨다. 화면 틀은 실물처럼 board-square(모서리 작게)다.
 * menu: 보조 메뉴 칸 수(전체 글 + 카테고리 수). promoTabs: 홍보 게시판의 유형 칩(전체 + PROMO_TYPES) 자리.
 * showCategory: 갈래가 섞인 목록(전체 글)이면 말머리 칸이 선다(post-board 가 PostList 에 넘기는 값과 같다).
 * menuScreen: 라운지 게시판 — 머리를 걷고 글쓰기 단추가 판 머리 줄로 내려온다. 좁은 폭은 판 두 겹을 걷는다(post-board 주석)
 */
export function PostBoardSkeleton({
  menu,
  promoTabs = 0,
  menuScreen = false,
  showCategory = false,
  leadLines = 1,
}: {
  menu: number;
  promoTabs?: number;
  menuScreen?: boolean;
  showCategory?: boolean;
  leadLines?: number;
}) {
  return (
    <SkeletonPage gap={20} className="board-square">
      {!menuScreen && <PageHeadSkeleton width="w-28" desc={1} action="w-28" leadRow leadLines={leadLines} />}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[176px_minmax(0,1fr)] lg:gap-5">
        <div className={cn("min-w-0 rounded-[var(--radius-md)] bg-surface p-2 shadow-hair", menuScreen && "max-sm:-mx-1 max-sm:bg-transparent max-sm:p-0 max-sm:shadow-none")}>
          <Bone className="mx-3 mb-1.5 mt-2 hidden h-3 w-10 lg:block" />
          <div className="flex gap-1 overflow-hidden lg:flex-col">
            {repeat(menu, (i) => (
              <div key={i} className="flex min-h-10 shrink-0 items-center justify-between gap-3 rounded-lg px-3">
                <Bone className={cn("h-3.5", MENU_LABEL_W[i % MENU_LABEL_W.length])} />
                <Bone className="h-3 w-4" />
              </div>
            ))}
          </div>
          {/* 맨 아래 "게시판 이용 안내" 줄(lounge/board-guide 의 menu). 게시판은 좁은 폭에서도 칸 줄 아래 서고, 라운지 메뉴 화면은 각주 위로 내려간다 */}
          <div className={cn("mt-1 min-h-10 items-center justify-between border-t border-line-soft px-3 pt-1", menuScreen ? "hidden lg:flex" : "flex")}>
            <Bone className="h-3.5 w-20" />
            <Bone className="size-3.5" />
          </div>
        </div>
        <div className={cn("flex min-w-0 flex-col gap-4 rounded-[var(--radius-md)] bg-surface p-4 shadow-hair sm:p-5", menuScreen && "max-sm:bg-transparent max-sm:p-0 max-sm:shadow-none")}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <span className="flex min-w-0 flex-1 items-center gap-3">
                <Bone className="h-4 w-24" />
                <Bone className="h-3 w-10" />
                {menuScreen && <Bone className="ml-auto h-11 w-[104px] shrink-0 rounded-[var(--radius-sm)]" />}
              </span>
              <div className="flex items-center gap-1.5">
                <Bone className="h-10 w-[92px] shrink-0 rounded-[var(--radius-sm)]" />
                <Bone className="h-10 min-w-0 flex-1 rounded-[var(--radius-sm)] md:w-[240px] md:flex-none" />
                <Bone className={cn("h-10 w-[60px] shrink-0 rounded-[var(--radius-sm)]", menuScreen && "max-sm:hidden")} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line-soft pb-3">
              <div className="flex gap-1.5">
                <Bone className="h-[34px] w-16 rounded-[var(--radius-sm)]" />
                <Bone className="h-[34px] w-16 rounded-[var(--radius-sm)]" />
              </div>
              {promoTabs > 0 && (
                <div className="flex gap-1.5 sm:ml-auto">
                  {repeat(promoTabs, (i) => (
                    <Bone key={i} className="h-[30px] w-16 rounded-full" />
                  ))}
                </div>
              )}
            </div>
          </div>
          <PostListSkeleton bare showCategory={showCategory} rows={BOARD_SKELETON_ROWS} />
        </div>
      </div>
      {/* 좁은 폭의 메뉴 화면은 이용 안내 링크가 각주 위로 내려온다(실측 44px 줄) */}
      {menuScreen && (
        <span className="flex h-11 items-center sm:hidden">
          <Bone className="h-3.5 w-28" />
        </span>
      )}
      {/* 각주(12px, 줄 18px). 390px 에서는 두 줄로 꺾인다(실측 36) */}
      <div className="flex flex-col">
        <span className="flex h-[18px] items-center">
          <Bone className="h-3 w-full max-w-full sm:w-96" />
        </span>
        <span className="flex h-[18px] items-center sm:hidden">
          <Bone className="h-3 w-2/5" />
        </span>
      </div>
    </SkeletonPage>
  );
}

/** 본문 문단 — 줄 막대 폭. 짧은 글도 이 정도는 된다. 길게 그리면 짧은 글이 올 때 화면이 크게 줄어든다(2026-12-17 실측: 문단 두세 개) */
const DETAIL_PARAGRAPHS = [["w-3/5"], ["w-full", "w-1/5"], ["w-1/2"]];
/** 댓글 자리 줄 수 — 글마다 0개부터 수십 개라 한두 개로 그린다 */
const DETAIL_COMMENTS = 2;

/**
 * 글 상세(post-detail) — 읽기 폭(read), 글 판(말머리, 제목, 작성자 원 + 이름, 시각, 조회 | 관련 게임 카드 | 본문 문단 | 좋아요, 저장 알약),
 * 댓글 판(제목, 댓글 줄, 입력 칸), 이전/다음 글과 목록으로 줄.
 * 관련 게임 카드(post-game-card)는 게임에 묶인 글에만 서지만 게시판 글은 거의 다 묶여 있어(2026-12-17 실측) 그린다 — 빼면 실물이 올 때 본문이 130px 밀렸다.
 * backLink: 라운지 글은 맨 위에 "목록으로" 링크가 선다(게시판 글은 공용 경로 줄이 대신한다). 말머리도 갈래 하나다(게시판 리뷰는 스포 딱지가 붙는다)
 */
export function PostDetailSkeleton({ backLink = false }: { backLink?: boolean }) {
  return (
    <SkeletonPage width="read" gap={22}>
      {backLink && <Bone className="-mb-3 -mt-[14px] h-5 w-20" />}
      <div className="flex flex-col gap-6 rounded-[var(--radius-panel)] bg-surface p-5 shadow-hair sm:p-8">
        <div className="flex flex-col gap-3 border-b border-line-soft pb-5">
          <div className="flex gap-1.5">
            <Bone className="h-5 w-12 rounded-[5px]" />
            {!backLink && <Bone className="h-5 w-14 rounded-[5px]" />}
          </div>
          {/* 제목(22/26px, 줄 1.35) — 좁은 화면은 두 줄로 꺾이는 일이 흔하다(390px 에 열세 자 남짓) */}
          <span className="flex flex-col">
            <span className="flex h-[29.7px] items-center sm:h-[35.1px]">
              <Bone className="h-[22px] w-4/5 sm:h-[26px]" />
            </span>
            <span className="flex h-[29.7px] items-center sm:hidden">
              <Bone className="h-[22px] w-1/2" />
            </span>
          </span>
          {/* 작성자 줄 — 원(28) + 이름, 시각, 조회. 좁은 화면은 조회가 다음 줄로 꺾인다(flex-wrap 그대로) */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-2">
              <Bone className="size-7 rounded-full" />
              <Bone className="h-3.5 w-24" />
            </span>
            <Bone className="h-3 w-28" />
            <Bone className="h-3 w-14" />
          </div>
        </div>
        {/* 관련 게임(post-game-card) — 회색 판, 그림(112/168) | 이름표, 게임 이름, 값 줄, 가격 비교 링크 */}
        <div className="flex items-center gap-3.5 rounded-[var(--radius-md)] bg-surface-2 p-2.5 shadow-hair sm:gap-4 sm:p-3">
          <Bone className="aspect-[460/215] w-[112px] shrink-0 rounded-[var(--radius-inset)] sm:w-[168px]" />
          <div className="flex min-w-0 flex-1 flex-col gap-1 pr-9">
            <Bone className="my-[3px] h-3 w-14" />
            <Bone className="my-[3px] h-4 w-2/5" />
            <Bone className="my-1 h-[18px] w-36" />
            <Bone className="my-[3px] h-3 w-20" />
          </div>
        </div>
        {/* 본문(15.5px, 줄 1.85 = 28.7) — 문단 사이 한 줄 */}
        <div className="flex flex-col gap-[28.7px]">
          {DETAIL_PARAGRAPHS.map((lines, p) => (
            <div key={p} className="flex flex-col">
              {lines.map((w, i) => (
                <span key={i} className="flex h-[28.7px] items-center">
                  <Bone className={cn("h-4", w)} />
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="flex justify-center gap-2">
          <Bone className="h-12 w-[130px] rounded-full" />
          <Bone className="h-12 w-[84px] rounded-full" />
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-[var(--radius-panel)] bg-surface p-5 shadow-hair sm:p-8">
        <Bone className="h-6 w-16" />
        <div className="flex flex-col divide-y divide-line">
          {repeat(DETAIL_COMMENTS, (i) => (
            // 댓글 하나(comment-item): 원(24) + 이름, 시각 | 본문(14.5px, 줄 1.7) | 답글 단추
            <div key={i} className="flex flex-col gap-1.5 py-[18px]">
              <span className="flex items-center gap-2">
                <Bone className="size-6 rounded-full" />
                <Bone className="h-3 w-16" />
                <Bone className="h-3 w-24" />
              </span>
              <span className="flex h-[24.6px] items-center">
                <Bone className={cn("h-3.5", i === 0 ? "w-3/5" : "w-2/5")} />
              </span>
              <Bone className="h-3.5 w-12" />
            </div>
          ))}
        </div>
        {/* 댓글 입력 칸(rows 3)과 등록 단추 — 세션을 알기 전에는 실물도 칸을 그대로 둔다 */}
        <div className="flex flex-col gap-2">
          <Bone className="h-[104px] w-full rounded-xl" />
          <Bone className="ml-auto h-10 w-20 rounded-xl" />
        </div>
      </div>

      <div className="flex flex-col divide-y divide-line-soft overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-hair">
        {[0, 1].map((i) => (
          <div key={i} className="flex min-h-[var(--touch-target)] items-center gap-3 px-4">
            <Bone className="h-3.5 w-10" />
            <Bone className="h-4 w-1/2" />
          </div>
        ))}
        {/* 맨 아래 목록으로는 게시판 글에만 선다(post-detail, 2026-11-20) — 라운지 글(backLink)은 맨 위 링크 하나다 */}
        {!backLink && (
          <div className="flex min-h-[var(--touch-target)] items-center justify-center">
            <Bone className="h-4 w-24" />
          </div>
        )}
      </div>
    </SkeletonPage>
  );
}

/**
 * 글쓰기(post-form) — 좁은 폭, 제목, 판 둘(글의 성격 | 내용), 아래 붙는 등록 띠.
 * categories: 카테고리 세그먼트 칸 수. review: 처음 열리는 카테고리가 리뷰면(게시판 글쓰기 기본) 스포 세그먼트와 관련 게임 칸이 같이 선다
 */
/** 글쓰기 폼(post-form) 뼈대 — 화면 제목("개발일지 쓰기"), 판 하나에 제목, 글 종류(와 게임), 본문, 첨부 차례 */
export function PostFormSkeleton({ categories, review }: { categories: number; review: boolean }) {
  return (
    <SkeletonPage width="tight" gap={20}>
      <PageHeadSkeleton width="w-28" />
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-5 rounded-[var(--radius-panel)] bg-surface p-5 shadow-hair sm:p-7">
          <FieldSkeleton label="w-10" />
          <div className={cn("grid gap-5", review && "sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-6")}>
            <SegmentedSkeleton count={categories} />
            {review && <FieldSkeleton label="w-20" />}
          </div>
          {review && <SegmentedSkeleton count={2} label="w-20" />}
          {/* 본문 에디터 — 도구 줄 + 최소 320 높이의 쓰는 칸 */}
          <TextareaSkeleton label="w-10" height="h-[366px]" />
          {/* 첨부 받는 자리 — 폭을 다 쓰는 점선 판 */}
          <Bone className="h-[132px] w-full rounded-[var(--radius-md)]" />
        </div>
        <div className="flex items-center justify-end gap-2 rounded-[var(--radius-panel)] bg-surface p-3 shadow-[var(--elev-2)]">
          <Bone className="h-[46px] w-20 rounded-xl" />
          <Bone className="h-[46px] w-[140px] rounded-xl" />
        </div>
      </div>
    </SkeletonPage>
  );
}
