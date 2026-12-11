"use client";
// 헤더 사용자 메뉴(로그인 후) — 아바타 버튼 + 드롭다운. 열고 닫기, 키보드 이동은 use-dropdown-menu 가 맡는다.
// 항목 표는 lib/account-menu 하나다(기획서 v2.0 3.1 순서: 내 활동, 내 찜 목록, 가격 알림, 로그아웃, 그 뒤에 설정, 관리자).
// 로그아웃: 서버 액션으로 세션 폐기, 클라이언트 세션 즉시 null, 홈으로 soft navigation.
import Link from "next/link";
import { ROLE_LABEL } from "@/lib/auth/constants";
import { AUTH_MESSAGES as M } from "@/lib/auth/messages";
import { ACCOUNT_PRIMARY_COUNT, accountLinksFor } from "@/lib/account-menu";
import { cn } from "@/lib/cn";
import { Clamp } from "@/components/ui/tooltip";
import type { PublicUser } from "@/server/services/users";
import { MENU_ITEM_CLASS, MENU_PANEL_CLASS, MENU_PANEL_RAIL_CLASS, type MenuPlacement, useDropdownMenu } from "@/components/auth/use-dropdown-menu";
import { useSignOut } from "@/components/auth/use-sign-out";
import { ChevronDownIcon, LogOutIcon, SpinnerIcon } from "@/components/ui/icons";
import { Tag } from "@/components/ui/tag";
import { CrewAvatar } from "@/components/crew/crew-avatar";
import { CrewCountBadge } from "@/components/crew/crew-count-badge";
import { menuAvatar } from "@/lib/crew/avatar";

/** compact: 아바타만 선다(관리자 기둥을 접었을 때 64px 띠) */
export function UserMenu({ user, placement = "header", compact = false }: { user: PublicUser; placement?: MenuPlacement; compact?: boolean }) {
  const { open, close, wrapRef, buttonProps, menuProps } = useDropdownMenu();
  const { signOut, pending: signingOut } = useSignOut(() => close(false));

  const links = accountLinksFor(user.role);
  const primary = links.slice(0, ACCOUNT_PRIMARY_COUNT);
  const extra = links.slice(ACCOUNT_PRIMARY_COUNT);
  const name = user.displayName ?? user.email;

  const linkItem = (l: (typeof links)[number]) => (
    <Link key={l.key} href={l.href} role="menuitem" onClick={() => close(false)} className={MENU_ITEM_CLASS}>
      {l.label}
      {l.key === "dex" && <CrewCountBadge count={user.crewPacks} />}
    </Link>
  );

  return (
    <div ref={wrapRef} className="relative">
      <button
        {...buttonProps}
        aria-label={`${name} 메뉴`}
        className={cn(
          "press flex h-9 items-center gap-2 rounded-full border outline-none transition-colors",
          compact ? "w-9 justify-center" : "pl-1 pr-2.5",
          "focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
          // 평소에도 흰 판을 깐다 — 머리띠가 회색 바탕(--bg)이라 투명이면 이름 글자가 바탕에 떠서 버튼으로 안 읽혔다(2026-09-30)
          "bg-surface",
          open ? "border-ink" : "border-line-strong hover:border-ink",
        )}
      >
        {/* 프로필 원: 사진, 도감 캐릭터, 이름 첫 글자 중 하나(lib/crew/avatar). 열 수 있는 팩이 있으면 오른쪽 위에 숫자 */}
        <span aria-hidden className="relative">
          <CrewAvatar avatar={menuAvatar(user)} name={user.displayName || user.email} className="size-[30px] text-[12px]" />
          <CrewCountBadge count={user.crewPacks} floating />
        </span>
        {!compact && (
          <>
            <span className="hidden max-w-[7rem] text-[13px] font-medium text-ink sm:block">
              <Clamp>{name}</Clamp>
            </span>
            <ChevronDownIcon size={16} className={cn("text-dim transition-transform duration-base ease-out-emph", open && "rotate-180")} />
          </>
        )}
      </button>

      {open && (
        <div {...menuProps} aria-label="내 계정" className={placement === "rail" ? MENU_PANEL_RAIL_CLASS : MENU_PANEL_CLASS}>
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-ink">
              <Clamp>{name}</Clamp>
            </p>
            <p className="text-xs text-dim">
              <Clamp>{user.email}</Clamp>
            </p>
            {user.role !== "user" && <Tag tight={false} small className="mt-1">{ROLE_LABEL[user.role]}</Tag>}
          </div>
          <div className="py-1.5">
            {primary.map(linkItem)}
            <button
              type="button"
              role="menuitem"
              onClick={signOut}
              disabled={signingOut}
              className="flex min-h-[var(--touch-target)] w-full items-center gap-2 px-4 text-left text-[13px] text-mut outline-none transition-colors hover:bg-danger-soft hover:text-danger focus-visible:bg-danger-soft focus-visible:text-danger disabled:opacity-60"
            >
              {signingOut ? <SpinnerIcon size={16} /> : <LogOutIcon size={16} />}
              {M.signOutCta}
            </button>
          </div>
          {/* 기획서 표 밖의 우리 화면(설정, 관리자)은 선 아래로 뗀다 — 기획서 넷이 한 덩어리로 읽혀야 한다 */}
          {extra.length > 0 && <div className="border-t border-line py-1.5">{extra.map(linkItem)}</div>}
        </div>
      )}
    </div>
  );
}
