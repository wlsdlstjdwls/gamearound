// /indie/mine/[id] — 인디 홍보 글 고치기. 그림 올리기가 사는 자리이기도 하다(post-form 머리 주석).
//
// 주인이 아니면 403 이 아니라 404 다 — 남의 글 id 를 넣어 보는 사람에게 "있긴 하다" 를 알려 줄 이유가 없다.
// 관리자는 통과한다(숨기기 전에 손볼 일이 있다). 실제 쓰기 권한은 서비스가 질의 조건으로 다시 본다.
// 판 모양은 내 게임 등록 3단계와 같다(흰 판 하나, 같은 폼, 같은 순서, 같은 이미지 갤러리) — 내 게임 관리의 "다음에 할 일" 에서 건너오는 화면이라
// 등록할 때 본 손놀림 그대로 고치게 한다(2026-12-03 사용자 "내 게임 등록 화면처럼", "여긴 왜 등록이랑 위치들이 다르지?").
// 예전에는 이미지가 폼 위 따로 된 판이었다. 이제 등록처럼 소개 칸 아래에 선다 — INDIE_IMAGES_ANCHOR 는 폼 안 그 자리에 붙는다(post-form).
// 글 지우기는 판 밖 맨 아래 줄로 뗀다 — 저장 단추와 나란히 눈에 들지 않게, 무엇이 사라지는지 한 줄을 곁들인다.
// 머리의 공개 페이지 링크는 회색 밑줄 글자(HeadLink)다 — 파란 글자는 화면의 주 동작처럼 읽혔다.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteIndiePost } from "@/components/indie/delete-post";
import { IndiePostForm } from "@/components/indie/post-form";
import { HeadLink } from "@/components/community/news-blocks";
import { REGISTER_BUTTON_CLASS, REGISTER_PANEL_CLASS } from "@/components/indie/register/constants";
import { BackLink } from "@/components/ui/back-link";
import { FormMessage } from "@/components/ui/form-message";
import { Page, PageHead } from "@/components/ui/page";
import { cn } from "@/lib/cn";
import { stagger } from "@/lib/motion";
import { firstParam } from "@/lib/games-query";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";
import { indiePath, ROUTES } from "@/lib/routes";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { getIndiePostBySlug, getIndiePostSlugById } from "@/server/services/indie";

export const metadata: Metadata = { title: M.editTitle, robots: { index: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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

      <div className={cn("enter-item", REGISTER_PANEL_CLASS)} style={stagger(0)}>
        <IndiePostForm post={post} />
      </div>

      <section aria-label={M.delete} className="enter-item flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-5" style={stagger(1)}>
        <p className="text-[12.5px] text-mut">{M.deleteLead}</p>
        <DeleteIndiePost postId={post.id} title={post.title} size="md" className={REGISTER_BUTTON_CLASS} />
      </section>
    </Page>
  );
}
