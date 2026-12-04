// /indie/mine/[id] — 인디 홍보 글 고치기. 그림 올리기가 사는 자리이기도 하다(post-form 머리 주석).
//
// 주인이 아니면 403 이 아니라 404 다 — 남의 글 id 를 넣어 보는 사람에게 "있긴 하다" 를 알려 줄 이유가 없다.
// 관리자는 통과한다(숨기기 전에 손볼 일이 있다). 실제 쓰기 권한은 서비스가 질의 조건으로 다시 본다.
// 판 모양은 내 게임 등록 3단계와 같다(흰 판 하나, 같은 폼, 같은 순서, 같은 이미지 갤러리) — 내 게임 관리의 "다음에 할 일" 에서 건너오는 화면이라
// 등록할 때 본 손놀림 그대로 고치게 한다(2026-12-03 사용자 "내 게임 등록 화면처럼", "여긴 왜 등록이랑 위치들이 다르지?").
// 예전에는 이미지가 폼 위 따로 된 판이었다. 이제 등록처럼 소개 칸 아래에 선다 — INDIE_IMAGES_ANCHOR 는 폼 안 그 자리에 붙는다(post-form).
// 글 지우기는 판 밖 맨 아래 줄로 뗀다 — 저장 단추와 나란히 눈에 들지 않게, 무엇이 사라지는지 한 줄을 곁들인다.
// 반려된 글이면 폼 위에 반려 안내와 사유를 둔다(2026-12-04 사용자 "들어가면 반려 사유도 있으면 보여주면") — 내 게임 관리 "다음에 할 일" 의
//   "반려 사유 보고 다시 신청하기" 가 이 화면으로 오는데, 사유는 내 게임 관리 줄의 시트에만 있어 무엇을 수정할지 모른 채 폼을 마주했다.
//   판은 흰 판이고 "반려 사유" 이름표만 빨간 글자다 — 상태 색으로 꽉 채운 띠는 쓰지 않는다(전역 지시).
// 머리의 공개 페이지 링크는 회색 밑줄 글자(HeadLink)다 — 파란 글자는 화면의 주 동작처럼 읽혔다.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteIndiePost } from "@/components/indie/delete-post";
import { IndiePostForm } from "@/components/indie/post-form";
import { HeadLink } from "@/components/community/news-blocks";
import { REGISTER_BUTTON_CLASS, REGISTER_PANEL_CLASS } from "@/components/indie/register/constants";
import { BackLink } from "@/components/ui/back-link";
import { HashScroll } from "@/components/ui/hash-scroll";
import { FormMessage } from "@/components/ui/form-message";
import { Page, PageHead } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { stagger } from "@/lib/motion";
import { firstParam } from "@/lib/games-query";
import { INDIE_FORM_MESSAGES as M, INDIE_REVIEW_MESSAGES as RV } from "@/lib/indie/messages";
import { INDIE_IMAGES_ANCHOR, INDIE_INTRO_ANCHOR, indiePath, ROUTES } from "@/lib/routes";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { getIndiePostBySlug, getIndiePostSlugById } from "@/server/services/indie";

export const metadata: Metadata = { title: M.editTitle, robots: { index: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** "다음에 할 일" 이 건너오는 자리 — 화면이 다 선 뒤 그 자리를 맨 위로 다시 세운다(ui/hash-scroll) */
const JUMP_IDS = [INDIE_IMAGES_ANCHOR, INDIE_INTRO_ANCHOR] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function IndieEditPage({ params, searchParams }: Props) {
  const [{ id }, sp, user] = await Promise.all([params, searchParams, requireUserOrRedirect()]);
  // 꼴이 안 맞는 id 로 DB 에 uuid 캐스트 오류를 내지 않는다
  if (!UUID.test(id)) notFound();
  const slug = await getIndiePostSlugById(id);
  const post = slug ? await getIndiePostBySlug(slug) : null;
  if (!post || (post.authorUserId !== user.id && user.role !== "admin")) notFound();

  return (
    <Page width="tight" gap={24}>
      <BackLink href={ROUTES.indieMine}>{M.mineTitle}</BackLink>
      <PageHead
        title={M.editTitle}
        action={
          <HeadLink href={indiePath(post.slug)} className="tap inline-flex items-center">
            {M.viewPublic}
          </HeadLink>
        }
      />
      {firstParam(sp.created) && <FormMessage tone="success">{M.created}</FormMessage>}

      {post.review === "rejected" && (
        <section aria-label={RV.reason} className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-surface px-4 py-3.5 shadow-hair sm:px-5">
          <p className="whitespace-pre-line text-[13.5px] leading-[1.6] text-ink-2">{RV.rejectedNotice}</p>
          {post.reviewReason && (
            <div className="flex flex-col gap-1 rounded-[var(--radius-sm)] bg-surface-2/70 px-3.5 py-3">
              <h2 className="text-[12.5px] font-bold text-danger">
                {RV.reason}
              </h2>
              <p className="whitespace-pre-wrap text-[14px] leading-[1.7] text-ink">{post.reviewReason}</p>
            </div>
          )}
        </section>
      )}

      <div className={cn("enter-item", REGISTER_PANEL_CLASS)} style={stagger(0)}>
        <IndiePostForm post={post} />
      </div>
      <HashScroll ids={JUMP_IDS} />

      <section aria-label={M.delete} className="enter-item flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5" style={stagger(1)}>
        <p className="text-[12.5px] text-mut">{M.deleteLead}</p>
        <DeleteIndiePost postId={post.id} title={post.title} size="md" className={REGISTER_BUTTON_CLASS} />
      </section>
    </Page>
  );
}
