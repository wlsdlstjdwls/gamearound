// 인디 게임 화면(/indie) 맨 위 한 줄 — 이번 달 1위 판과 새로 나온 게임(2026-12-30 메뉴 정리, 사용자가 고른 시안 D).
//
// 인디게임 허브, 슈퍼루키, 모든 인디 게임 세 화면을 하나로 합치며 허브의 순위 판과 슈퍼루키 목록이 이 한 줄로 줄었다.
// 구경하러 온 사람의 첫 질문은 "지금 뭐가 볼 만한가" 라 답 둘(이번 달 1위, 갓 올라온 게임)만 세우고, 나머지는 바로 아래 목록이 맡는다.
// 없는 것은 세우지 않는다(2026-12-29 사용자 "없으면 노출 안되게"):
//   1위가 있으면: 1위 판 + 오른쪽 줄 셋(신작이 있으면 "새로 나온 게임", 없으면 "최근 등록").
//   1위가 없고 신작이 있으면: 신작 카드 한 줄.
//   둘 다 없으면: 아무것도 세우지 않는다 — 아래 목록이 이미 최신순이라 "최근 등록" 줄은 같은 카드를 한 번 더 보여 줄 뿐이다.
// 서버 컴포넌트다. 판 모양은 명예의 전당 1위 판(hall-of-fame/page)과 라운지 홈의 흰 판(NEWS_BOX)을 따른다 — 같은 화면군에서 달라 보이지 않게.
// 색 띠는 쓰지 않는다. 순위는 그림 위 순위 표기(rank-mark) 하나로 말한다.
import Link from "next/link";
import { HeadLink, NEWS_BOX, NewsHead } from "@/components/community/news-blocks/parts";
import { IndieCard } from "@/components/indie/indie-card";
import { RankMark } from "@/components/indie/rank-mark";
import { FadeImage } from "@/components/ui/fade-image";
import { TrophyIcon } from "@/components/ui/icons";
import { Bone, repeat } from "@/components/ui/skeleton";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/cn";
import { formatDotDate } from "@/lib/format";
import { FAME_MESSAGES as F } from "@/lib/indie/fame";
import { genreLabels, INDIE_MESSAGES as M } from "@/lib/indie/messages";
import { indieDetailHref, INDIE_FROM } from "@/lib/indie/query";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import type { IndieSpotlight as Spotlight } from "@/server/services/indie";

/** 오른쪽 줄 한 칸: 작은 그림(88, 스팀 머리 그림 비율) + 제목과 회색 한 줄. 실물과 뼈대가 같이 쓴다 */
const ROW = "flex min-w-0 items-center gap-3 px-4 py-3 sm:px-5";
const THUMB = "relative block aspect-[460/215] w-[88px] shrink-0 overflow-hidden rounded-[var(--radius-cover)] bg-surface-3";
/** 1위 판 — 옆 줄 셋(약 215)과 높이가 맞게 낮게 잡는다. 명예의 전당의 큰 판(300)보다 작다: 여기는 요약이다 */
const TOP_PANEL = "relative isolate flex min-h-[200px] flex-1 flex-col justify-between gap-4 overflow-hidden rounded-[var(--radius-panel)] bg-ink p-4 text-on-ink sm:p-5";
/** 두 칸 격자 — 넓은 화면에서 반반, 좁은 화면은 위아래 */
const DUO = "grid gap-6 lg:grid-cols-2";
/** 신작 카드 한 줄 — 셋까지라 세 칸이다 */
const CARD_ROW = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

type Row = { slug: string; title: string; cover: string; meta: string; rookie: boolean };

function rowsOf(data: Spotlight): Row[] {
  if (data.rookies.length > 0) return data.rookies.map((r) => ({ slug: r.card.slug, title: r.card.title, cover: r.card.cover.url, meta: `${r.card.developerName} | ${F.daysAgo(r.daysSince)}`, rookie: true }));
  return data.recent.map((c) => ({ slug: c.slug, title: c.title, cover: c.cover.url, meta: `${c.developerName} | ${formatDotDate(c.registeredAt)}`, rookie: false }));
}

export function IndieSpotlight({ data }: { data: Spotlight }) {
  const { top, rookies } = data;
  if (!top) {
    if (rookies.length === 0) return null;
    return (
      <section aria-labelledby="indie-fresh" className="flex flex-col gap-2.5">
        <NewsHead id="indie-fresh" title={M.freshTitle} note={M.freshNote} />
        <ul className={CARD_ROW}>
          {rookies.map((r, i) => (
            <li key={r.card.slug} className="enter-item" style={stagger(i)}>
              {/* 출처를 싣는다 — 신작 줄에서 들어온 조회를 내 게임 통계가 따로 센다(lib/indie/traffic) */}
              <IndieCard post={r.card} from={INDIE_FROM.rookies} badge={<Tag tone="neutral">{F.daysAgo(r.daysSince)}</Tag>} />
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const rows = rowsOf(data);
  const c = top.card;
  return (
    <div className={DUO}>
      <section aria-labelledby="indie-top" className="flex min-w-0 flex-col gap-2.5">
        <NewsHead id="indie-top" title={M.topTitle} action={<HeadLink href={ROUTES.hallOfFame}>{M.hofBannerCta}</HeadLink>} />
        <Link href={indieDetailHref(c.slug, INDIE_FROM.hallOfFame)} className={cn("lift press group", TOP_PANEL)}>
          <span aria-hidden className="absolute inset-0 -z-10">
            <FadeImage src={c.cover.url} alt="" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </span>
          {/* 글이 앉는 아래쪽만 어둡게 받친다 — 그림은 선명하게 둔다(명예의 전당 1위 판과 같은 받침) */}
          <span aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-[70%]" style={{ background: "linear-gradient(to top, color-mix(in oklab, var(--ink) 88%, transparent) 30%, transparent)" }} />
          <span className="flex">
            <RankMark
              rank={1}
              unit={F.rankUnit}
              size="md"
              tone="onImage"
              lead={
                <>
                  <TrophyIcon size={13} strokeWidth={2.2} />
                  {F.nowTag}
                </>
              }
            />
          </span>
          <span className="mt-auto flex flex-col gap-1.5">
            <span className="line-clamp-2 text-[21px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[24px]">{c.title}</span>
            <span className="truncate text-[12.5px] opacity-85">{[F.byDev(c.developerName), genreLabels(c.genres).join(", ")].filter(Boolean).join(" | ")}</span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
              <span className="font-bold">{F.score(top.score)}</span>
              <span>{F.likes(c.likeCount)}</span>
              <span>{F.views(c.viewCount)}</span>
            </span>
          </span>
        </Link>
      </section>
      {rows.length > 0 && (
        <section aria-labelledby="indie-fresh" className="flex min-w-0 flex-col gap-2.5">
          <NewsHead id="indie-fresh" title={rows[0].rookie ? M.freshTitle : M.recentTitle} note={rows[0].rookie ? M.freshNote : undefined} />
          <ul className={cn(NEWS_BOX, "flex-1 divide-y divide-line-soft")}>
            {rows.map((r, i) => (
              <li key={r.slug} className="enter-item" style={stagger(i)}>
                <Link href={indieDetailHref(r.slug, r.rookie ? INDIE_FROM.rookies : null)} className={cn(ROW, "press transition-colors hover:bg-surface-2")}>
                  <span className={THUMB}>
                    <FadeImage src={r.cover} alt="" fill sizes="88px" className="object-cover" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-[14.5px] font-bold text-ink">{r.title}</span>
                    <span className="truncate text-[12px] text-dim">{r.meta}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** 머리 줄 자리(NewsHead): 17px 제목 한 줄 */
function HeadBone({ w }: { w: string }) {
  return (
    <span className="flex h-[25.5px] items-center">
      <Bone className={cn("h-[17px]", w)} />
    </span>
  );
}

/**
 * 첫 화면 뼈대(indie/loading) — 1위 판 + 줄 셋인 경우를 그린다. 순위가 빈 달에는 실물이 이 줄을 세우지 않지만,
 * 뼈대는 내용을 모르고 서야 해서 가장 자주 서는 모양 하나를 고른다. rows 는 services/indie/hub 의 SPOTLIGHT_ROWS 와 같다(클라이언트 loading 이 서버 모듈을 못 읽는다)
 */
export function IndieSpotlightSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-hidden className={DUO}>
      <div className="flex min-w-0 flex-col gap-2.5">
        <HeadBone w="w-24" />
        <Bone className="min-h-[200px] flex-1 rounded-[var(--radius-panel)]" />
      </div>
      <div className="flex min-w-0 flex-col gap-2.5">
        <HeadBone w="w-32" />
        <ul className={cn(NEWS_BOX, "flex-1 divide-y divide-line-soft")}>
          {repeat(rows, (i) => (
            <li key={i} className={ROW}>
              <Bone className="aspect-[460/215] w-[88px] shrink-0 rounded-[var(--radius-cover)]" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <Bone className="my-[3px] h-[15px] w-3/5" />
                <Bone className="my-[3px] h-3 w-2/5" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
