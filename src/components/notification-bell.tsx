"use client";
// 헤더 종 아이콘 + 알림 팝오버(기획서 v2.0 M-03). 누르면 최근 알림(가격 하락, 내 글의 새 댓글, 등록 승인)을 편다.
// 바깥 누름(mousedown + touchstart), Esc 로 닫힌다. 읽음 처리는 알림함 전체 화면(/notifications)이 편 줄에 한다 — 팝오버는 목록만 보여 준다.
// 목록은 열 때마다 묻는다: 헤더는 모든 화면에 서서, 마운트마다 물으면 화면 이동마다 DB 왕복이 하나씩 붙는다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useSession } from "@/components/auth/session-provider";
import { BellIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatPostDate } from "@/lib/format";
import { NOTIFICATION_MESSAGES as M } from "@/lib/notifications/messages";
import { ROUTES, signInPath } from "@/lib/routes";
import { GameLoader } from "@/components/ui/game-loader";
import { EmptyNote } from "@/components/empty-state";

type Item = { id: string; kind: string; body: string; link: string | null; createdAt: string };

/** placement "rail": 관리자 왼쪽 기둥 바닥(2026-10-29). 판이 단추 오른쪽 위로 펴진다 — 머리띠 판처럼 오른쪽 끝에 맞추면 화면 왼쪽 밖으로 나간다 */
export function NotificationBell({ placement = "header" }: { placement?: "header" | "rail" }) {
  const { user } = useSession();
  // 로그인 뒤 보던 화면으로 돌아오게 한다 — 홈으로 보내면 종을 누른 자리를 다시 찾아가야 한다
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // 받기는 누르기 전에 시작한다(2026-10-30 사용자 "알림 이력 조회가 느리다"). 손이 종 위에 오르거나(pointerenter) 초점이 오면
  // 미리 묻고, 누를 때는 받아 둔 목록을 바로 편다. 다시 열면 지난 목록을 먼저 보이고 뒤에서 새로 받는다 — 빈 판으로 되돌아가지 않는다.
  // 받는 중에 또 부르면 같은 요청을 기다린다(inflight)
  const inflight = useRef<Promise<void> | null>(null);
  const load = () => {
    if (!user || inflight.current) return;
    inflight.current = fetch("/api/me/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ items: Item[] }>) : { items: [] }))
      .then((d) => setItems(d.items))
      .catch(() => setItems((cur) => cur ?? []))
      .finally(() => {
        inflight.current = null;
      });
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) load();
  };

  return (
    <div ref={wrap} className="relative">
      <button
        ref={btn}
        type="button"
        aria-label={M.title}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        // 미리 받기는 아직 한 번도 안 받았을 때만 — 지나가며 스칠 때마다 묻지 않는다. 열 때는 늘 새로 받는다
        onPointerEnter={() => items === null && load()}
        onFocus={() => items === null && load()}
        className={cn("press flex size-[var(--touch-target)] items-center justify-center rounded-lg transition-colors sm:size-10", open ? "bg-acc-soft text-acc" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}
      >
        <BellIcon size={19} />
      </button>
      {open && (
        <div id={panelId} role="dialog" aria-label={M.title} className={cn(
            "animate-rise z-50 overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-3 ring-1 ring-line",
            placement === "rail"
              ? "absolute bottom-0 left-[calc(100%+8px)] w-[360px]"
              : "fixed inset-x-4 top-[var(--header-h)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[min(360px,calc(100vw-32px))]",
          )}>
          <p className="border-b border-line-soft px-4 py-3 text-[14px] font-bold text-ink">{M.title}</p>
          {!user ? (
            <div className="flex flex-col gap-3 px-4 py-4">
              <p className="text-[13px] leading-[1.6] text-mut">{M.signInLead}</p>
              <Link href={signInPath(pathname || ROUTES.home)} className="w-fit text-[13.5px] font-semibold text-acc hover:underline">
                {M.signIn}
              </Link>
            </div>
          ) : items === null ? (
            <div className="px-4 py-5">
              <GameLoader label={M.loading} />
            </div>
          ) : items.length === 0 ? (
            <EmptyNote icon={<BellIcon size={17} />} className="m-3">{M.empty}</EmptyNote>
          ) : (
            <ul className="max-h-[min(60vh,420px)] divide-y divide-line-soft overflow-y-auto">
              {items.map((n) => {
                const body = (
                  <>
                    <span className="text-[13.5px] leading-[1.5] text-ink">{n.body}</span>
                    <span className="text-[12px] text-dim">{formatPostDate(n.createdAt)}</span>
                  </>
                );
                return (
                  <li key={n.id}>
                    {n.link ? (
                      <Link href={n.link} onClick={() => setOpen(false)} className="flex flex-col gap-1 px-4 py-3 hover:bg-surface-2">
                        {body}
                      </Link>
                    ) : (
                      <div className="flex flex-col gap-1 px-4 py-3">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {/* 바닥 두 칸: 받은 것 전부(알림함)와 받을 것 고르기(가격 알림). 팝오버는 최근 20건뿐이라 그 뒤를 읽을 길이 첫째다 */}
          <div className="grid grid-cols-2 divide-x divide-line-soft border-t border-line-soft">
            <Link href={ROUTES.notifications} onClick={() => setOpen(false)} className="px-4 py-3 text-center text-[13px] font-semibold text-acc hover:bg-surface-2">
              {M.seeAll}
            </Link>
            <Link href={ROUTES.alerts} onClick={() => setOpen(false)} className="px-4 py-3 text-center text-[13px] font-semibold text-mut hover:bg-surface-2 hover:text-ink">
              {M.alertSettings}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
