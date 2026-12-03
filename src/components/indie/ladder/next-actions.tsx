// 다음에 할 일(기획안 v0.3 화면 5 의 4번) — 내 게임 관리에서 "지금 뭘 하면 오르나" 를 할 일 넷으로.
// 할 일마다 무엇에 닿는지(댓글, 찜, 조회, 교류)를 꼬리표로 적는다. 점수 몇 점이 오른다고는 적지 않는다 —
// 반응은 다른 사람이 주는 것이라 약속할 수 없다(lib/indie/ladder 머리 주석과 같은 까닭).
// 공개 중인 게임이 있을 때만 선다(부르는 쪽, indie/mine/page). 게임이 여럿이면 가장 위 게임(목록 첫 공개 게임)으로 길을 낸다.
import Link from "next/link";
import { NewsHead, NEWS_BOX } from "@/components/community/news-blocks";
import { cn } from "@/lib/cn";
import { buttonClass } from "@/components/ui/button";
import { TrendUpIcon } from "@/components/ui/icons";
import { indieWritePath } from "@/lib/community/constants";
import { stagger } from "@/lib/motion";
import { NEXT_ACTION_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indieEditPath, indiePlaytestPath, INDIE_IMAGES_ANCHOR, ROUTES } from "@/lib/routes";

export function NextActions({ post }: { post: { id: string; slug: string } }) {
  const rows = [
    { key: "devlog", href: indieWritePath(post.slug), ...M.items.devlog },
    { key: "playtest", href: indiePlaytestPath(post.id), ...M.items.playtest },
    // 이미지 할 일은 고치기 화면의 이미지 판(INDIE_IMAGES_ANCHOR)으로 바로 내린다 — 위 머리를 지나 판을 찾지 않게
    { key: "images", href: `${indieEditPath(post.id)}#${INDIE_IMAGES_ANCHOR}`, ...M.items.images },
    { key: "feedback", href: ROUTES.loungeQna, ...M.items.feedback },
  ];
  // 목업 05 그대로 한 줄씩 세로로 쌓고(오른쪽 좁은 칸), 아래에 "개발일지 쓰러 가기" 단추. 꼬리표의 위로 솟는 표시는 화살표 글자 대신 꺾쇠 그림이다
  return (
    <section aria-labelledby="next-actions-heading" className="flex flex-col gap-2.5">
      <NewsHead id="next-actions-heading" title={M.title} note={M.note} />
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
          <Link href={indieWritePath(post.slug)} className={buttonClass({ size: "md", fullWidth: true })}>
            {M.go}
          </Link>
        </div>
      </div>
    </section>
  );
}
