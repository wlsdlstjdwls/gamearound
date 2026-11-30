// 다음에 할 일(기획안 v0.3 화면 5 의 4번) — 내 게임 관리에서 "지금 뭘 하면 오르나" 를 할 일 넷으로.
// 할 일마다 무엇에 닿는지(댓글, 찜, 조회, 교류)를 꼬리표로 적는다. 점수 몇 점이 오른다고는 적지 않는다 —
// 반응은 다른 사람이 주는 것이라 약속할 수 없다(lib/indie/ladder 머리 주석과 같은 까닭).
// 공개 중인 게임이 있을 때만 선다(부르는 쪽, indie/mine/page). 게임이 여럿이면 가장 위 게임(목록 첫 공개 게임)으로 길을 낸다.
import Link from "next/link";
import { NewsHead, NEWS_BOX } from "@/components/community/news-blocks";
import { cn } from "@/lib/cn";
import { indieWritePath } from "@/lib/community/constants";
import { stagger } from "@/lib/motion";
import { NEXT_ACTION_MESSAGES as M } from "@/lib/indie/ladder-messages";
import { indiePlaytestPath, ROUTES } from "@/lib/routes";

export function NextActions({ post }: { post: { id: string; slug: string } }) {
  const rows = [
    { key: "devlog", href: indieWritePath(post.slug), ...M.items.devlog },
    { key: "playtest", href: indiePlaytestPath(post.id), ...M.items.playtest },
    { key: "images", href: `${ROUTES.indieMine}/${encodeURIComponent(post.id)}`, ...M.items.images },
    { key: "feedback", href: ROUTES.loungeQna, ...M.items.feedback },
  ];
  return (
    <section aria-labelledby="next-actions-heading" className="flex flex-col gap-2.5">
      <NewsHead id="next-actions-heading" title={M.title} note={M.note} />
      <ul className={cn(NEWS_BOX, "grid divide-y divide-line-soft sm:grid-cols-2 sm:divide-y-0")}>
        {rows.map((r, i) => (
          <li key={r.key} className={cn("enter-item", i >= 2 && "sm:border-t sm:border-line-soft", i % 2 === 1 && "sm:border-l sm:border-line-soft")} style={stagger(i)}>
            <Link href={r.href} className="press flex h-full items-start gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2 sm:px-5">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[14.5px] font-bold text-ink">{r.title}</span>
                <span className="text-[12.5px] leading-snug text-mut">{r.body}</span>
              </span>
              <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11.5px] font-semibold text-ink-2">{r.tag}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
