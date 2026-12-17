"use client";
// 내 배지(2026-11-30 라운지 고도화 기획안 v0.3 화면 5 의 5번, 8쪽 "단계별 배지, 외부 유입") — 내 게임 관리의 한 판.
//   배지 셋(인디, 슈퍼루키, 명예의 전당): 얻은 배지는 그림과 "획득함", 못 얻은 배지는 흐린 자리와 "잠김"
//   고른 배지: 이미지 저장, 링크 복사(게임 페이지 ?from=badge), 소개글용 코드 복사(링크로 감싼 그림 태그)
//   배지로 들어온 방문(최근 30일), 공유 카드 링크 복사(?from=share — 링크 미리보기에 순위 카드가 뜬다)
// 주소는 화면의 origin 으로 만든다 — 배포 주소가 여럿(미리 보기, 운영)이라 상수로 박지 않는다.
import { useState } from "react";
import { NEWS_BOX, NewsHead } from "@/components/community/news-blocks";
import { Button, buttonClass } from "@/components/ui/button";
import { Bone, repeat } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { BADGE_MESSAGES as B, type BadgeKind, type BadgeState } from "@/lib/indie/badge";
import { INDIE_FROM, INDIE_FROM_PARAM } from "@/lib/indie/query";
import { indiePath } from "@/lib/routes";

export function MyBadges({ slug, title, badges, visits }: { slug: string; title: string; badges: BadgeState[]; visits: number }) {
  const firstEarned = badges.find((b) => b.earned)?.kind ?? null;
  const [picked, setPicked] = useState<BadgeKind | null>(firstEarned);
  const [copied, setCopied] = useState<string | null>(null);
  const badgeSrc = (kind: BadgeKind) => `/api/indie/badge/${encodeURIComponent(slug)}?kind=${kind}`;
  const origin = () => (typeof window === "undefined" ? "" : window.location.origin);
  const pageUrl = (from: string) => `${origin()}${indiePath(slug)}?${INDIE_FROM_PARAM}=${from}`;

  function copy(key: string, text: string) {
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1600);
    });
  }

  return (
    <section aria-labelledby="my-badges-heading" className="flex flex-col gap-2.5">
      <NewsHead id="my-badges-heading" title={B.title} note={B.lead} />
      <div className={cn(NEWS_BOX, "flex flex-col gap-4 p-4 sm:p-5")}>
        <ul className="grid grid-cols-3 gap-2">
          {badges.map((b) => (
            <li key={b.kind}>
              <button
                type="button"
                disabled={!b.earned}
                aria-pressed={picked === b.kind}
                onClick={() => setPicked(b.kind)}
                // 칸마다 실제 배지 그림(기획안 8쪽 모양). 잠긴 배지는 회색 그림이다(api 의 locked=1). 고른 칸은 먹색 테두리(파랑 줄이기, 2026-11-30)
                className={cn(
                  "press flex w-full flex-col items-center gap-1 rounded-[var(--radius-md)] px-2 pb-2.5 pt-2 transition-colors",
                  b.earned ? (picked === b.kind ? "bg-surface shadow-[inset_0_0_0_1.5px_var(--ink)]" : "bg-surface-2/70 hover:bg-surface-2") : "cursor-default bg-surface-2/40",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 우리 API 가 그리는 PNG 라 next/image 최적화를 거치지 않는다 */}
                <img src={b.earned ? badgeSrc(b.kind) : `${badgeSrc(b.kind)}&locked=1`} alt="" width={72} height={80} className={cn(!b.earned && "opacity-70")} />
                <span className="text-[13px] font-bold text-ink">{B.name[b.kind]}</span>
                <span className={cn("text-[11.5px] font-semibold", b.earned ? "text-ink-2" : "text-dim")}>{b.earned ? B.earned : B.locked}</span>
              </button>
            </li>
          ))}
        </ul>

        {picked && (
          <div className="flex flex-col gap-3 border-t border-line-soft pt-4 sm:flex-row sm:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- 우리 API 가 그리는 PNG 라 next/image 최적화를 거치지 않는다(배지 원본 그대로 보인다) */}
            <img src={badgeSrc(picked)} alt={B.alt(title, picked)} width={144} height={160} className="shrink-0 self-center" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <a href={badgeSrc(picked)} download={`sonjeondeung-${picked}.png`} className={buttonClass({ size: "sm", className: "justify-center" })}>
                {B.save}
              </a>
              <Button variant="secondary" size="sm" onClick={() => copy("link", pageUrl(INDIE_FROM.badge))}>
                {copied === "link" ? B.copied : B.copyLink}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => copy("code", `<a href="${pageUrl(INDIE_FROM.badge)}"><img src="${origin()}${badgeSrc(picked)}" alt="${B.alt(title, picked)}" width="180"></a>`)}
              >
                {copied === "code" ? B.copied : B.copyCode}
              </Button>
            </div>
          </div>
        )}

        <p className="text-[13px] text-mut">
          {B.visits(visits)} <span className="text-dim">| {B.visitsWindow}</span>
        </p>

        <div className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-surface-2/70 p-3.5">
          <span className="text-[13.5px] font-bold text-ink">{B.shareTitle}</span>
          <span className="text-[12.5px] leading-snug text-mut">{B.shareLead}</span>
          <Button variant="secondary" size="sm" onClick={() => copy("share", pageUrl(INDIE_FROM.share))}>
            {copied === "share" ? B.copied : B.shareCopy}
          </Button>
        </div>
      </div>
    </section>
  );
}

// 스켈레톤의 배지 칸 수 — 실물의 배지 셋(인디, 슈퍼루키, 명예의 전당)
const SKELETON_BADGES = 3;

/** MyBadges 의 스켈레톤 — 머리(제목, 안내)와 같은 판 안 배지 세 칸(그림, 이름, 획득 여부) */
export function MyBadgesSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline gap-x-2.5">
        <Bone className="h-[18px] w-16" />
        <Bone className="h-[13px] w-36" />
      </div>
      <div className={cn(NEWS_BOX, "flex flex-col gap-4 p-4 sm:p-5")}>
        <div className="grid grid-cols-3 gap-2">
          {repeat(SKELETON_BADGES, (i) => (
            <div key={i} className="flex flex-col items-center gap-1 rounded-[var(--radius-md)] bg-surface-2/40 px-2 pb-2.5 pt-2">
              <Bone className="h-[80px] w-[72px] rounded-[var(--radius-md)]" />
              <Bone className="my-[3px] h-[13px] w-12" />
              <Bone className="my-[2px] h-3 w-9" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
