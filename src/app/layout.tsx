import type { Metadata, Viewport } from "next";
// Pretendard 를 실제로 불러온다(2026-09-29). 전에는 --font-sans 첫 자리에 이름만 있고 어디서도 받지 않아
// 윈도우는 한글을 맑은 고딕으로, 맥은 SF 로 그렸다 — 사람마다 다른 글꼴이었다.
// 동적 서브셋을 고른 이유: 파일이 92조각으로 나뉘어 unicode-range 로 그 화면에 쓰인 글자 조각만 받는다
// (통짜 가변 폰트는 2MB 가 넘는다). next/font/local 은 unicode-range 조각을 못 받아 CSS 를 그대로 들인다 —
// 번들러가 url() 의 woff2 를 우리 정적 자산으로 옮겨 주므로 외부 CDN 에 기대지 않는다
import { ConfirmHost } from "@/components/ui/confirm-dialog";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SITE } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { FRAME_INIT_SCRIPT } from "@/components/admin/program-shell/frame";
import { ADMIN_AREA_INIT_SCRIPT } from "@/lib/admin/area";
import { ADMIN_GREET_INIT_SCRIPT } from "@/lib/admin/greeting";
import { GreetCurtain } from "@/components/admin/greet-frame";
import { AdminAreaMarker } from "@/components/app-shell/admin-area-marker";
import { SessionProvider } from "@/components/auth/session-provider";
import { LoginGateProvider } from "@/components/auth/login-gate";
import { ToastProvider } from "@/components/ui/toast";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { OfflineNotice } from "@/components/offline-notice";
import { VisitBeacon } from "@/components/visit-beacon";
import { NavTrail } from "@/components/nav-trail";
import { CodeBookProvider } from "@/components/code-book";
import { getCodeBook } from "@/server/services/common-codes";
import { DevApiLog } from "@/components/dev/api-log";

// OG 이미지 URL 은 절대 경로여야 한다. 배포 주소를 모르면 Next 가 상대 경로로 내보내고 SNS 에서 미리보기가 깨진다.
const siteUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : null,
  title: { default: SITE.name, template: SITE.titleTemplate },
  description: SITE.description,
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: SITE.name },
  openGraph: { type: "website", siteName: SITE.name, locale: "ko_KR" },
  // 트위터는 큰 카드를 쓰라고 명시해야 1200x630 을 그대로 보여준다
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  // 브라우저 UI(안드로이드 주소창, iOS 상태바)도 바탕색을 따른다. 값은 globals.css 의 --bg 와 같아야 한다.
  // 기기 설정으로 갈라 주지 않는 이유: 기본이 라이트라 어두운 기기에서도 처음 화면은 라이트다 — 갈라 주면 검은 띠가 남는다
  themeColor: SITE.backgroundColor,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// 루트 레이아웃은 cookies()를 읽지 않는다(홈 풀 라우트 캐시 유지). 세션 표시는 SessionProvider가 클라이언트에서 /api/auth/me 로 가져온다.
// 폭, 패딩은 화면마다 다르므로 여기서 잡지 않는다 — 각 페이지가 <Page>로 지정한다.
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 공통코드 이름표(코드북). 서버 캐시 한 번이라 화면마다 DB 를 가지 않는다(services/common-codes 의 getCodeBook)
  const codeBook = await getCodeBook();
  return (
    // suppressHydrationWarning: 테마 스크립트가 하이드레이션 전에 html 에 data-theme 을 찍는다.
    // 서버가 보낸 HTML 에는 그 속성이 없으므로 React 가 "안 맞는다" 고 경고한다 — 여기서는 의도한 차이다.
    // 이 속성은 이 태그의 속성 비교만 끈다(자식 트리는 그대로 검사한다).
    <html lang={SITE.locale} className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-bg text-ink">
        {/* 본문보다 먼저 실행돼야 흰 섬광이 없다 — 근거는 lib/theme 의 THEME_INIT_SCRIPT 주석 */}
        {THEME_INIT_SCRIPT && <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />}
        {/* 관리자 프로그램 탭(iframe) 안인지도 그리기 전에 찍는다. 관리자 레이아웃에 두면 다른 화면에서 /admin 으로 건너갈 때
            React 가 클라이언트에서 script 를 그리며 "Encountered a script tag" 오류를 냈다(2026-10-31). 루트 레이아웃은 클라이언트 이동 때 다시 그려지지 않는다 */}
        <script dangerouslySetInnerHTML={{ __html: FRAME_INIT_SCRIPT }} />
        {/* 관리자 화면이면 머리띠를 그리기 전부터 걷는다(lib/admin/area). 기둥이 늦게 와도 머리띠가 보였다 사라지지 않는다 */}
        <script dangerouslySetInnerHTML={{ __html: ADMIN_AREA_INIT_SCRIPT }} />
        {/* 관리자 로그인 직후 첫 문서면 진입 인사의 첫 장면을 그리기 전부터 덮는다(lib/admin/greeting). 영역 표시 다음에 돌아야 한다 */}
        <script dangerouslySetInnerHTML={{ __html: ADMIN_GREET_INIT_SCRIPT }} />
        <GreetCurtain />
        {/* 개발 모드에서만 개발자도구 콘솔에 API 호출 로그를 찍는다(components/dev/api-log). 운영 번들에는 안 실린다 */}
        {process.env.NODE_ENV === "development" && <DevApiLog />}
        <SessionProvider>
          <CodeBookProvider book={codeBook}>
          {/* 토스트와 로그인 팝업(M-01)은 화면 어디서든 부르므로 세션 바로 안쪽에 한 번 선다 */}
          <ToastProvider>
          <LoginGateProvider>
          <AdminAreaMarker />
          <SiteHeader />
          {/*
            flex flex-col 을 더한 이유(2026-09-22): flex-1 은 flex-grow 만 주고 CSS height 는 auto 로 남긴다.
            그래서 안쪽에서 h-full 을 걸어도 백분율이 풀릴 기준이 없어 0 이 된다 — 로그인처럼 화면 높이만큼
            늘어나 세로 가운데에 서야 하는 화면이 위에 붙어 버렸다. 여기를 flex 기둥으로 만들면 자식이
            flex-1 한 줄로 남는 높이를 가져갈 수 있다(백분율을 안 쓴다).
            자식은 화면마다 하나뿐이라 배치는 그대로고, 바뀌는 것은 margin 상쇄가 꺼지는 것뿐이다 —
            모든 화면이 Page 의 padding 으로 위 여백을 잡고 있어 상쇄에 기대는 자리가 없다.
          */}
          <main className="flex flex-1 flex-col">{children}</main>
          <SiteFooter />
          {/* 브라우저 confirm 대신 쓰는 확인 팝업 하나(ui/confirm-dialog 의 askConfirm) */}
          <ConfirmHost />
          {/* 인터넷이 끊기면 바닥에 띠 하나(components/offline-notice). 토스트와 같은 자리라 탭바 위로 같이 오른다 */}
          <OfflineNotice />
          {/* 화면 조회 신호(이용현황의 방문, 유입경로). 아무것도 그리지 않는다 */}
          <VisitBeacon />
          {/* 바로 앞 화면 주소 하나(components/nav-trail). 상세의 "게임 목록으로" 가 걸러 둔 목록으로 돌아가는 데 쓴다 */}
          <NavTrail />
          </LoginGateProvider>
          </ToastProvider>
          </CodeBookProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
