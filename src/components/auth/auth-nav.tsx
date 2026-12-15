"use client";
// 헤더 우측 계정 자리 — 세션 확인 중엔 빈 자리(깜빡임 방지), 비로그인은 "로그인" 단추, 로그인은 UserMenu.
//
// 비로그인 단추는 메뉴를 열지 않고 로그인 화면으로 바로 간다(2026-12-15 사용자 "누르면 로그인 화면으로 이동되게 하면 되지 않나,
// 굳이 메뉴 3개나 보여줄 필요가 있냐"). 전에는 로그인, 회원가입, 가격 알림 세 줄 메뉴를 거쳤다 — 가입은 로그인 화면에 길이 있고,
// 가격 알림도 로그인 화면을 거쳐 열려서 세 줄 모두 결국 같은 곳으로 갔다.
// 로그인 뒤에는 돌아올 자리(지금 화면)를 붙인다(lib/account-menu 의 guestLinks 첫 줄과 같은 주소)
import Link from "next/link";
import { usePathname } from "next/navigation";
import { guestLinks } from "@/lib/account-menu";
import { cn } from "@/lib/cn";
import { useSession } from "@/components/auth/session-provider";
import { type MenuPlacement } from "@/components/auth/use-dropdown-menu";
import { UserMenu } from "@/components/auth/user-menu";
import { UserIcon } from "@/components/ui/icons";

function GuestLink() {
  const pathname = usePathname();
  const [signIn] = guestLinks(pathname);
  return (
    <Link
      href={signIn.href}
      className={cn(
        // 작게 선다(2026-12-15 사용자 "로그인 단추 padding 이 너무 커"): 상자는 36px, 좌우 10px. 손가락 범위 44px 은 덧면(tap-inset)이 준다
        "tap-inset press flex h-9 animate-fade-in items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-line-strong bg-surface px-2.5 text-[13.5px] font-semibold text-ink-2 outline-none transition-colors",
        "hover:border-ink hover:text-ink focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
      )}
    >
      <UserIcon size={16} />
      {signIn.label}
    </Link>
  );
}

export function AuthNav({ placement = "header", compact = false }: { placement?: MenuPlacement; compact?: boolean }) {
  const { user, status } = useSession();

  if (status === "loading") {
    // 자리만 잡는다 — 세션 확인은 한두 프레임이라 표시를 띄우면 그게 깜빡임이다
    return <span aria-hidden className="h-10 w-10" />;
  }
  return user ? <UserMenu user={user} placement={placement} compact={compact} /> : <GuestLink />;
}
