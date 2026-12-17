// 다음에 할 일(기획안 v0.3 화면 5 의 4번) — 내 게임 관리에서 "지금 뭘 하면 오르나" 를 할 일 넷으로.
// 할 일마다 무엇에 닿는지(댓글, 찜, 조회, 교류)를 꼬리표로 적는다. 점수 몇 점이 오른다고는 적지 않는다 —
// 반응은 다른 사람이 주는 것이라 약속할 수 없다(lib/indie/ladder 머리 주석과 같은 까닭).
// 게임이 여럿이면 고른 게임(indie/mine/page 의 picked)으로 길을 낸다.
// 공개 전(승인 대기, 반려, 숨김) 게임에도 선다 — 예전에는 공개 중일 때만 세워 오른쪽 칸이 텅 비어 보였다(2026-12-04 사용자 "비워져 보인다").
//   공개 전에는 개발일지, 플레이테스트가 열려 있지 않아 수정 화면에서 되는 일(이미지, 소개)과 피드백만 세우고, 반려면 다시 신청을 맨 위에 둔다.
// 이미 한 일은 세우지 않는다(같은 날 사용자 "값이 없을 때만 뜨는 건가?"): 스크린샷은 NEXT_ACTION_IMAGES_MIN 장보다 적을 때, 소개글과 링크는 링크가 하나도 없을 때만.
//   소개글은 등록할 때 반드시 채우는 칸이라 링크로만 가른다. 수정 화면에서는 고른 자리(#이미지, #소개)를 화면 맨 위에 세운다(ui/hash-scroll).
import Link from "next/link";
import { NewsHead, NEWS_BOX } from "@/components/community/news-blocks";
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { buttonClass } from "@/components/ui/button";
import { TrendUpIcon } from "@/components/ui/icons";
import { indieWritePath } from "@/lib/community/constants";
import { stagger } from "@/lib/motion";
import { NEXT_ACTION_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { NEXT_ACTION_IMAGES_MIN } from "@/lib/indie/constants";
import { indieEditPath, indiePlaytestPath, INDIE_IMAGES_ANCHOR, INDIE_INTRO_ANCHOR, ROUTES } from "@/lib/routes";

type Row = { key: string; href: string; title: string; body: string; tag: string; up: boolean };

export function NextActions({ post, live, rejected = false }: { post: { id: string; slug: string; imageCount: number; linkCount: number }; live: boolean; rejected?: boolean }) {
  const edit = indieEditPath(post.id);
  // 이미지 할 일은 고치기 화면의 이미지 판(INDIE_IMAGES_ANCHOR)으로 바로 내린다 — 위 머리를 지나 판을 찾지 않게
  const images = `${edit}#${INDIE_IMAGES_ANCHOR}`;
  const intro = `${edit}#${INDIE_INTRO_ANCHOR}`;
  const needImages = post.imageCount < NEXT_ACTION_IMAGES_MIN;
  const needLinks = post.linkCount === 0;
  const P = M.prelive;
  const rows: Row[] = live
    ? [
        { key: "devlog", href: indieWritePath(post.slug), ...M.items.devlog },
        { key: "playtest", href: indiePlaytestPath(post.id), ...M.items.playtest },
        ...(needImages ? [{ key: "images", href: images, ...M.items.images }] : []),
        { key: "feedback", href: ROUTES.loungeQna, ...M.items.feedback },
      ]
    : [
        ...(rejected ? [{ key: "fix", href: edit, ...P.items.fix }] : []),
        ...(needImages ? [{ key: "images", href: images, ...P.items.images }] : []),
        ...(needLinks ? [{ key: "intro", href: intro, ...P.items.intro }] : []),
        { key: "feedback", href: ROUTES.loungeQna, ...P.items.feedback },
      ];
  // 목업 05 그대로 한 줄씩 세로로 쌓고(오른쪽 좁은 칸), 아래에 이동 단추. 꼬리표의 위로 솟는 표시는 화살표 글자 대신 꺾쇠 그림이다
  return (
    <section aria-labelledby="next-actions-heading" className="flex flex-col gap-2.5">
      <NewsHead id="next-actions-heading" title={M.title} note={live ? M.note : P.note} />
      <div className={cn(NEWS_BOX, "flex flex-col")}>
        <ul className="divide-y divide-line-soft">
          {rows.map((r, i) => (
            <li key={r.key} className="enter-item" style={stagger(i)}>
              <Link href={r.href} className="press flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-2">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[14px] font-bold text-ink">{r.title}</span>
                  <span className="text-[12.5px] leading-snug text-mut">{r.body}</span>
                </span>
                {/* 목업 "찜, 댓글 ↑" — 화살표 글자 대신 오르는 꺾은선 그림(2026-11-30 사용자 "상승한다는 느낌") */}
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11.5px] font-bold text-ink-2">
                  {r.tag}
                  {r.up && <TrendUpIcon size={13} className="text-danger" aria-hidden />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="border-t border-line-soft p-3">
          <Link href={live ? indieWritePath(post.slug) : edit} className={buttonClass({ size: "md", fullWidth: true })}>
            {live ? M.go : P.go}
          </Link>
        </div>
      </div>
    </section>
  );
}

// 스켈레톤의 할 일 줄 수 — 실물이 세우는 할 일 넷과 같다
const SKELETON_ROWS = 4;

/**
 * NextActions 의 스켈레톤 — 머리(제목, 한 줄 안내), 같은 판 안 할 일 줄(제목, 설명 | 오른쪽 꼬리표 알약), 바닥 전체 폭 단추.
 * 다시 조회 중 내 게임 관리 자리(ui/nav-pending 의 PendingRegion)에 선다
 */
export function NextActionsSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline gap-x-2.5">
        <Bone className="h-[18px] w-24" />
        <Bone className="h-[13px] w-32" />
      </div>
      <div className={cn(NEWS_BOX, "flex flex-col")}>
        <ul className="divide-y divide-line-soft">
          {repeat(SKELETON_ROWS, (i) => (
            <li key={i} className="flex items-start gap-3 px-4 py-3">
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Bone className="h-4 w-[52%]" />
                <Bone className="h-3 w-[76%]" />
              </span>
              <Bone className="h-6 w-14 shrink-0 rounded-full" />
            </li>
          ))}
        </ul>
        <div className="border-t border-line-soft p-3">
          <Bone className="h-10 w-full rounded-[var(--radius-sm)]" />
        </div>
      </div>
    </div>
  );
}
