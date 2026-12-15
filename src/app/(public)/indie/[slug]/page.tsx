// /indie/[slug] — 내가 만든 게임 상세(기획서 v2.0 S-19, 목업 mgDetail). 대표 그림, 소개, 영상, 스크린샷, 구매 링크, 찜, 관련 소식.
//
// 숨긴 글은 글쓴이와 관리자만 본다 — 다른 사람에게는 없는 글이다(notFound). 숨긴 사유는 글쓴이 화면에 그대로 뜬다.
//
// 맨 위는 공통 줄(page-trail)의 "이전 화면" 하나다. 목업 crumb3 의 경로 줄("인디 게임 > 명예의 전당 > 게임 이름")은 2026-10-29 걷었다
// (사용자 "이전 화면 / 개발자 라운지 / 글쓰기, 이 형태 안 빠진 화면들이 있네", lib/nav 의 trailKind 주석).
// 머리 판은 components/indie/detail-hero.
// 아래는 두 기둥: 읽을 것(영상, 구매, 소개, 스크린샷, 관련 소식)과 확인할 것(게임 정보 카드)을 가른다.
// 스토어 링크는 구매 마디 한 곳에만 선다(detail-hero 머리 주석). 본인 게임이면 오른쪽 카드에서 고치기, 지우기를 바로 한다.
//
// 홍보 기본기(2026-10-27, docs/기획_인디홍보_상위노출멤버십_2026-10-27.md 3장): 머리 판의 플레이하기 큰 단추, 바깥 링크 클릭 집계,
// 오른쪽 카드의 개발자 소식 받기, 맨 아래 댓글. 공개 글의 바깥 링크는 모두 경유 주소(app/api/indie/out)로 나가 클릭이 세진다 —
// 승인 전 글은 경유 주소가 404 라(열린 리다이렉트 막기) 글쓴이 미리 보기에서는 원래 주소를 그대로 단다.
import { DbUnavailablePage } from "@/components/db-unavailable";
import { DB_DOWN, orDbDown } from "@/lib/db-errors";
import type { Metadata } from "next";
import { ChevronLeftIcon, StoreIcon } from "@/components/ui/icons";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Comments } from "@/components/community/post-interactions";
import { DeleteIndiePost } from "@/components/indie/delete-post";
import { IndieOwnerBar } from "@/components/indie/owner-bar";
import { HERO_PAD, IndieDetailHero } from "@/components/indie/detail-hero";
import { cn } from "@/lib/cn";
import { FameRibbon } from "@/components/indie/fame-ribbon";
import { RANK_TONE_TOP } from "@/components/ui/rank-tone";
import { MakerBadge } from "@/components/membership/maker-badge";
import { IndieFollowButton } from "@/components/indie/follow-button";
import { IndieLikeButton } from "@/components/indie/like-button";
import { IndieRelatedNews } from "@/components/indie/related-news";
import { getIndieMonthRank, getOpenPlaytest, listIndieFameHistory, listIndieComments, recordIndieView } from "@/server/services/indie";
import { PlaytestApply } from "@/components/indie/playtest-apply";
import { PLAYTEST_MESSAGES } from "@/lib/indie/playtest-messages";
import { addIndieCommentAction, deleteIndieCommentAction, updateIndieCommentAction } from "@/app/(public)/indie/actions";
import { primaryPlayLink } from "@/lib/indie/promo";
import { INDIE_PROMO_MESSAGES as PM } from "@/lib/indie/promo-messages";
import { IndieReportButton } from "@/components/indie/report-button";
import { FadeImage } from "@/components/ui/fade-image";
import { Page, SectionHead } from "@/components/ui/page";
import { formatDotDate } from "@/lib/format";
import { genreLabels, INDIE_MESSAGES as M, INDIE_PLATFORM_LABEL, INDIE_REVIEW_MESSAGES as RV } from "@/lib/indie/messages";
import { storeLinkPlatform } from "@/lib/indie/constants";
import { INDIE_FROM_PARAM, parseIndieFrom, type IndieFrom } from "@/lib/indie/query";
import { classifyTraffic } from "@/lib/indie/traffic";
import { headers } from "next/headers";
import { firstParam } from "@/lib/games-query";
import { indieEditPath, indieOutPath, indiePath } from "@/lib/routes";
import { decodeSlugParam } from "@/lib/slug";
import { getIndiePostBySlug } from "@/server/services/indie";
import { getCurrentUser } from "@/server/services/users";

/** 본문 한 판 안의 마디 하나 — 판의 안쪽 여백을 마디가 맡는다(판은 p-0, 마디 사이는 가는 선) */
const BODY_SEGMENT = cn("flex flex-col gap-3", HERO_PAD);

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 이 조회의 유입 경로(lib/indie/traffic). 우리 사이트 호스트는 요청의 Host 로 안다 — 미리 보기 배포와 운영 주소가 다르다 */
async function viewSource(from: IndieFrom | null) {
  const h = await headers();
  return classifyTraffic({ from, referer: h.get("referer"), ownHost: h.get("x-forwarded-host") ?? h.get("host") });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await orDbDown(getIndiePostBySlug(decodeSlugParam((await params).slug)));
  if (post === DB_DOWN) return {};
  if (!post || post.status !== "published") return { title: M.notFound, robots: { index: false } };
  // 공유 그림은 같은 폴더의 opengraph-image(공유 카드, 2026-11-30 기획안 v0.3 8쪽)가 맡는다 — 여기서 커버를 그림으로 주면 카드를 덮는다
  return {
    title: post.title,
    description: post.tagline,
    openGraph: { title: post.title, description: post.tagline },
  };
}

export default async function IndieDetailPage({ params, searchParams }: Props) {
  const slug = decodeSlugParam((await params).slug);
  const from = parseIndieFrom(firstParam((await searchParams)[INDIE_FROM_PARAM]));
  const loaded = await orDbDown(Promise.all([getIndiePostBySlug(slug), getCurrentUser().catch(() => null)]));
  // 장애를 404 로 그리지 않는다(lib/db-errors 의 orDbDown 주석)
  if (loaded === DB_DOWN) return <DbUnavailablePage retryHref={indiePath(slug)} />;
  const [post, viewer] = loaded;
  if (!post) notFound();
  const isOwner = viewer?.id === post.authorUserId;
  const canEdit = viewer !== null && (isOwner || viewer.role === "admin");
  // 승인 전(대기, 반려) 글도 숨긴 글처럼 글쓴이와 관리자만 본다(기획서 v2.0 7.1)
  if ((post.status !== "published" || post.review !== "approved") && !canEdit) notFound();
  const live = post.review === "approved" && post.status === "published";
  // 공개 글 조회 한 번(명예의 전당, 슈퍼루키의 재료)과 댓글은 서로 기다릴 일이 없어 나란히 묻는다. 글쓴이 본인 조회는 서비스가 거른다.
  // 조회 기록이 실패해도 화면은 선다. 댓글을 못 읽으면 빈 목록으로 두고 쓰기는 연다
  const [, comments, playtest, fameRank, fameHistory] = live
    ? await Promise.all([
        recordIndieView(post.id, post.authorUserId, await viewSource(from)).catch(() => {}),
        listIndieComments(post.id).catch(() => []),
        // 열린 플레이테스트 모집(기획서 3장 5번). 못 읽으면 판을 접는다
        getOpenPlaytest(post.id, viewer?.id ?? null).catch(() => null),
        // 이번 달 명예의 전당 순위 — 1~3위면 머리 판을 꾸민다(components/indie/detail-hero). 못 읽으면 꾸미지 않는다
        getIndieMonthRank(post.id).catch(() => null),
        // 지난 달들에 오른 1~3위(확정 순위). 못 읽으면 딱지를 안 단다
        listIndieFameHistory(post.id).catch(() => []),
      ])
    : [null, [], null, null, []];
  /** 링크 순번의 주소 — 공개 글이면 클릭을 세는 경유 주소(머리 주석) */
  const hrefOf = (i: number) => (live ? indieOutPath(post.id, i) : post.links[i].url);
  const playPick = primaryPlayLink(post.links, post.platforms);
  const play = playPick ? { kind: playPick.kind, href: hrefOf(playPick.index) } : null;

  const [cover, ...shots] = post.images;
  // 플랫폼별 구매하러 가기(기획서 S-19, 목업 mgDetail) — 고른 플랫폼 중 스토어 링크를 적은 것만 단추가 된다.
  // 구매 마디에 든 링크는 머리 판에서 뺀다 — 같은 링크를 두 번 세우지 않는다
  const stores = post.links.flatMap((l, i) => {
    const p = storeLinkPlatform(l.kind);
    return p && post.platforms.includes(p) ? [{ platform: p, index: i }] : [];
  });
  // 머리 판에는 구매 마디에 안 든 링크만, 플레이하기 단추가 이미 가리키는 링크도 뺀다 — 같은 링크를 두 번 세우지 않는다
  const otherLinks = post.links.flatMap((l, i) => (stores.some((st) => st.index === i) || i === playPick?.index ? [] : [{ kind: l.kind, href: hrefOf(i) }]));
  // 올린 날은 점 날짜 한 줄이다(2026-11-20 사용자 점검 "등록일이 두 줄로 꺾인다"). 요일까지 적은 꼴은 390px 두 칸 격자(약 150px)를 넘겨 꺾였다
  const info: Array<{ label: string; value: string | null; nowrap?: boolean }> = [
    { label: M.by, value: post.developerName },
    { label: M.platforms, value: post.platforms.map((p) => INDIE_PLATFORM_LABEL[p]).join(", ") },
    { label: M.genres, value: genreLabels(post.genres).join(", ") || null },
    { label: M.release, value: post.releaseNote },
    { label: M.posted, value: formatDotDate(post.createdAt), nowrap: true },
  ].filter((m) => Boolean(m.value));

  return (
    <Page pad="detail" gap={24}>
      {canEdit && post.status !== "published" && (
        <div role="status" className="rounded-xl bg-warn-soft px-4 py-3 text-[13px] text-warn">
          {M.hiddenNotice}
          {post.statusReason && ` ${post.statusReason}`}
        </div>
      )}
      {canEdit && post.review !== "approved" && (
        <div role="status" className={post.review === "rejected" ? "whitespace-pre-line rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-danger" : "rounded-xl bg-warn-soft px-4 py-3 text-[13px] text-warn"}>
          {post.review === "rejected" ? RV.rejectedNotice : RV.pendingNotice}
          {post.reviewReason && ` ${RV.reason}: ${post.reviewReason}`}
        </div>
      )}
      {canEdit && !cover && (
        <div role="status" className="rounded-xl bg-surface-2 px-4 py-3 text-[13px] text-mut">
          {M.noCoverNotice}
        </div>
      )}

      {/* 내 게임 띠 — 성적과 할 일(수정, 통계, 플레이테스트, 광고)을 머리 판 위에 모은다(components/indie/owner-bar). 관리자에게는 안 선다 */}
      {isOwner && <IndieOwnerBar id={post.id} live={live} rank={fameRank} views={post.viewCount} likes={post.likeCount} comments={comments.length} />}

      {/* 이번 달 1~3위면 맨 위 금속 띠 + 페이지 바탕(2026-11-18 L2 + C1, components/indie/fame-ribbon) */}
      {fameRank !== null && fameRank <= RANK_TONE_TOP && <FameRibbon rank={fameRank} />}

      <IndieDetailHero
        post={post}
        links={otherLinks}
        play={play}
        fameHistory={fameHistory}
        // 게임 정보는 머리 카드로 올렸다(2026-11-18 사용자 "오른쪽 하단 게임 정보 내용을 위로"). 사실 줄(facts)은 제목 아래 왼쪽, 단추(actions)는 플레이하기 아래 오른쪽 —
        // 한쪽에 몰면 다른 쪽이 텅 빈다. "게임 정보 / 개발자 이름" 머리 줄은 사실 줄의 "만든 사람" 과 같은 말이라 걷었다
        facts={info.map((m) =>
          // 메이커 꼬리표는 만든 사람 옆에 붙는다(전에는 게임 정보 머리 줄에 있었다)
          m.label === M.by && post.authorIsMaker ? { label: m.label, value: <span className="inline-flex items-center gap-1.5">{m.value}<MakerBadge /></span> } : m,
        )}
        actions={
          <>
            {post.review === "approved" && <IndieLikeButton postId={post.id} slug={post.slug} likeCount={post.likeCount} />}
            {/* 자기 소식은 받을 수 없다(services/indie/promo). 공개 글에서만 — 승인 전 글은 보는 사람이 글쓴이, 관리자뿐이다 */}
            {live && !isOwner && <IndieFollowButton developerUserId={post.authorUserId} />}
            <div className="flex flex-wrap items-center justify-end gap-3 text-[12.5px]">
              {/* 글쓴이의 광고, 플레이테스트, 수정 입구는 맨 위 내 게임 띠로 옮겼다(2026-10-30). 여기엔 관리자의 수정만 남는다 */}
              {canEdit && !isOwner && (
                <Link href={indieEditPath(post.id)} className="tap inline-flex items-center text-acc hover:underline">
                  {M.edit}
                </Link>
              )}
              {/* 지우기는 본인만(기획서 S-19 "본인 게임이면 수정, 삭제"). 관리자는 지우지 않고 숨긴다(/admin/indie) */}
              {isOwner && <DeleteIndiePost postId={post.id} title={post.title} />}
              {!isOwner && <IndieReportButton postId={post.id} signedIn={viewer !== null} returnTo={indiePath(post.slug)} />}
            </div>
          </>
        }
      >
        {/* 본문 마디들 — 머리 카드와 같은 흰 판에 선으로 이어진다(2026-11-18 사용자 "각 영역 쭉 이어지게", "위 제목 영역이랑도 이어 붙여야지") */}
          {/* 개발 중인 게임이 가장 원하는 것은 테스터다(기획서 2장 5번) — 영상보다 앞에 둔다 */}
          {playtest && (
            <section aria-labelledby="indie-playtest" className={BODY_SEGMENT}>
              <SectionHead id="indie-playtest" title={PLAYTEST_MESSAGES.section} />
              <PlaytestApply postId={post.id} isOwner={isOwner} playtest={playtest} />
            </section>
          )}

          {post.youtubeId && (
            <section aria-labelledby="indie-trailer" className={BODY_SEGMENT}>
              <SectionHead id="indie-trailer" title={M.trailer} />
              <div className="relative aspect-video w-full overflow-hidden rounded-[var(--radius-md)] bg-surface-3">
                {/* nocookie 판: 재생 전에는 추적 쿠키를 굽지 않는다. ID 는 검증 때 11자 꼴만 남겼다(lib/indie/schemas) */}
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${post.youtubeId}`}
                  title={`${post.title} ${M.trailer}`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 h-full w-full"
                />
              </div>
            </section>
          )}

          {stores.length > 0 && (
            <section aria-labelledby="indie-buy" className={BODY_SEGMENT}>
              <SectionHead id="indie-buy" title={M.buyTitle} note={PM.priceAtStore} />
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {stores.map((st) => (
                  <li key={st.platform}>
                    <a
                      href={hrefOf(st.index)}
                      target="_blank"
                      rel="noopener noreferrer nofollow ugc"
                      // 단추 얼굴(2026-12-03 사용자 "누를 수 있는지 티가 안 난다"): 회색 면 위 글자 한 줄은 안내판으로 읽혔다.
                      // 흰 면 + 테두리 + 앞 가게 그림 + 끝 "열기" 꺾쇠로 누르는 물건임을 말하고, 올리면 테두리가 먹색으로 선다
                      className="lift press group flex min-h-[var(--touch-target)] items-center gap-3 rounded-[var(--radius-md)] border border-line-strong bg-surface px-4 py-3 shadow-hair transition-colors hover:border-ink"
                    >
                      {/* 스토어 이름 한 줄(2026-11-20 사용자 점검 "PC / PC 스토어 / 구매하러 가기" 같은 말 세 번). 플랫폼 이름표는 스토어 이름에 들어 있고,
                          "구매하러 가기" 는 마디 제목(플랫폼별 구매하러 가기)이 이미 말한다 */}
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-ink-2 transition-colors group-hover:bg-ink group-hover:text-on-ink">
                        <StoreIcon size={17} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-ink">{M.storeOf(INDIE_PLATFORM_LABEL[st.platform])}</span>
                      <span aria-hidden className="inline-flex shrink-0 items-center gap-0.5 text-[12.5px] font-semibold text-mut transition-colors group-hover:text-ink">
                        {M.storeGo}
                        <ChevronLeftIcon size={14} className="rotate-180" />
                      </span>
                      <span className="sr-only">{M.newWindow}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="indie-about" className={BODY_SEGMENT}>
            <SectionHead id="indie-about" title={M.about} />
            {/* 줄바꿈은 글쓴이가 적은 그대로 — 마크다운은 받지 않는다(승인 없이 서는 글에 서식을 열면 도배의 도구가 된다) */}
            <p className="max-w-[720px] whitespace-pre-line text-[15px] leading-[1.8] text-ink-2">{post.body}</p>
          </section>

          {shots.length > 0 && (
            <section aria-labelledby="indie-shots" className={BODY_SEGMENT}>
              <SectionHead id="indie-shots" title={M.screenshots} />
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {shots.map((s, i) => (
                  <li key={s.id}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="cover-zoom block overflow-hidden rounded-[var(--radius-md)] bg-surface-3">
                      <span className="cover-zoom-img block">
                        <FadeImage
                          src={s.url}
                          alt={M.shotAlt(post.title, i + 1)}
                          width={s.width}
                          height={s.height}
                          sizes="(max-width: 640px) 100vw, 40vw"
                          className="h-auto w-full"
                        />
                      </span>
                      <span className="sr-only">{M.newWindow}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Suspense fallback={null}>
            <IndieRelatedNews authorUserId={post.authorUserId} indiePostId={post.id} indieSlug={post.slug} isOwner={isOwner} className={BODY_SEGMENT} />
          </Suspense>

          {/* 플레이한 사람의 말이 쌓이는 곳(기획서 3장 2번). 게시판 댓글 부품 그대로, 받는 액션만 인디 글 것이다 */}
          {live && (
            <div className={BODY_SEGMENT}>
              <Comments postId={post.id} initial={comments} addAction={addIndieCommentAction} mine={{ edit: updateIndieCommentAction, remove: deleteIndieCommentAction }} />
            </div>
          )}
      </IndieDetailHero>

    </Page>
  );
}
