"use client";
// 로그아웃 공용 훅 — 헤더 메뉴와 설정 페이지가 같은 흐름을 쓴다: 클라이언트 세션 null → 서버 세션 폐기 → 다시 그리기.
//
// 로그인 없이 볼 수 있는 화면(게임 상세 등)이면 그 자리에 머문다. 예전에는 늘 홈으로 보냈는데, 보던 화면을 잃고
// 홈 이동 + refresh 로 서버 렌더를 두 번 기다려 느렸다(2026-12-17 사용자). 로그인해야 열리는 화면만 홈으로 간다.
// 머리글은 누르자마자 비로그인으로 바꾼다 — 서버 답을 기다리는 동안 "로그아웃 중" 으로 멈춰 보이지 않게.
//
// 액션이 실패하면 예외를 던지지 않고 홈을 **새로 불러온다**(2026-09-24).
// 이 훅은 머리글, 즉 루트 레이아웃 안에서 돈다. 전환(startTransition) 안에서 던진 예외는 그 컴포넌트의
// 가장 가까운 에러 바운더리로 가는데, 루트 레이아웃 위에는 app/error.tsx 가 없다 — 한 번의 요청 실패가
// 앱 전체를 에러 화면으로 바꿨다(폰에서 요청이 서버에 닿지도 않은 채 재현됐다, 운영 로그에 POST 0건).
// 새로 불러오면 머리글이 서버에 다시 묻는다: 로그아웃이 됐으면 비로그인, 안 됐으면 로그인 그대로라
// 다시 누르면 된다. "됐다" 고 거짓으로 비워 두는 것보다 낫다.
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { signOutAction } from "@/app/(auth)/actions";
import { ROUTES } from "@/lib/routes";
import { isAdminAreaPath, isLoginRequiredPath } from "@/lib/auth/sign-in-path";
import { useSession } from "@/components/auth/session-provider";

export function useSignOut(onDone?: () => void) {
  const router = useRouter();
  const pathname = usePathname();
  const { setUser } = useSession();
  // 관리자 화면에서 나가면 관리자 로그인 화면으로 간다(2026-11-19 사용자). 문서를 새로 연다 — 부드럽게 옮기면 관리자 레이아웃이
  // 먼저 다시 그려지며 세션 없음으로 금지 화면에 걸렸다 넘어가는 순간이 비친다(관리자 로그인 직후 겹침과 같은 결, components/auth/admin-entering)
  const fromAdmin = isAdminAreaPath(pathname);
  const stay = !isLoginRequiredPath(pathname);
  const [pending, start] = useTransition();

  const signOut = () =>
    start(async () => {
      if (!fromAdmin) {
        setUser(null);
        onDone?.();
      }
      try {
        await signOutAction();
      } catch (e) {
        console.error("[auth] 로그아웃 요청 실패:", e);
        if (stay) window.location.reload();
        else window.location.assign(fromAdmin ? ROUTES.adminSignIn : ROUTES.home);
        return;
      }
      if (fromAdmin) {
        onDone?.();
        window.location.replace(ROUTES.adminSignIn);
        return;
      }
      if (!stay) router.push(ROUTES.home);
      router.refresh();
    });

  return { signOut, pending };
}
