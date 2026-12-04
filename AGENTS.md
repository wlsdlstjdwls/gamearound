<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# gamearound 개발 규약

이 저장소에서 코드를 고칠 때 지키는 규칙. 새 파일을 만들기 전에 먼저 읽는다.
근거가 되는 설계서는 `docs/손전등_개발설계서.md`(§ 번호는 이 문서를 가리킨다).

## 0. 폴더

레포 루트가 곧 앱 루트다(`src/`, `package.json` 이 루트에 있다). 하위 앱 폴더를 만들지 않는다.
설계, 기획 산출물은 `docs/` 에만 둔다 — 린트, 빌드 대상이 아니다.

## 1. 계층

```
route(page/action/api)  →  server/services  →  server/adapters | server/db
                                            ↘  server/sync (수집 결과를 DB 에 반영)
```

- **route** 는 조회, 검증, 렌더만 한다. SQL 을 직접 쓰지 않는다.
- **services** 는 DTO 를 돌려준다. Drizzle 행 타입을 화면까지 흘리지 않는다 — 스키마가 바뀌어도 화면 계약은 유지돼야 한다.
- **adapters** 는 외부에서 "가져오기만" 한다. DB 를 건드리지 않는다.
- **sync** 만 수집 결과를 DB 에 쓴다.

`@/` 절대 경로만 쓴다(`../../` 금지).

## 2. 상수화

문자열, 숫자 리터럴을 로직 안에 두지 않는다. 값에는 이름과 **근거 주석**을 붙인다.

| 무엇 | 어디 |
|---|---|
| 서비스 이름, 설명, 테마색, 크롤러 UA | `src/lib/site.ts` (`SITE`) |
| 경로 | `src/lib/routes.ts` (`ROUTES`) |
| 캐시 수명 | `src/lib/cache.ts` |
| 사용자 문구 | `src/lib/*/messages.ts` (인증은 `lib/auth/messages.ts`) |
| 검증 규칙 | zod 스키마 1개를 서버, 클라이언트가 공유 (`lib/auth/schemas.ts`) |
| 수집 배치, 임계값 | `src/server/sync/constants.ts` |
| 소스별 엔드포인트, 한계 | 각 어댑터의 `constants.ts` |

예외: Next 라우트 세그먼트 설정(`export const revalidate` 등)은 정적으로 읽히는 값이어야 해서 리터럴을 쓰고, 옆에 근거 주석을 단다.

**치환변수 문법은 `{이름}` 하나로 통일한다**(2026-10-30 사용자 확정). 알림 템플릿(`{제목}`), 요금 카드 문구(`{절약금액}`) 등
값이 채워지는 자리표시는 전부 중괄호다. 대괄호 `[이름]` 을 새로 쓰지 않는다. 이름에 띄어쓰기를 넣지 않는다(`lib/notify/template` 의 변수 규칙).
화면에 한글 이름을 보이고 저장은 영문 키로 할 때도(`lib/pricing/copy-tokens`) 둘 다 중괄호 꼴이다.

**코드성 이름표는 공통코드 코드북으로 읽는다**(2026-10-30). 상태, 분류처럼 DB 값에 붙는 이름표는 `lib/codes/registry` 에 그룹을 등록하고,
클라이언트는 `useCodes()`(`components/code-book`), 서버는 `getCodeBook()` + `codeName()` 으로 읽는다. 코드의 이름표 객체(`*_LABEL`)는 기본값으로만 남긴다.

## 3. 공통화 기준

- **같은 것이 2곳에 생기면 추출한다.** 1곳이면 지역 상수로 둔다.
- 추출 위치: UI 프리미티브는 `components/ui/*`, 순수 유틸은 `lib/*`, 서버 공통은 `server/<계층>/*`.
- 이미 있는 공통 자산부터 찾는다 — 새 버튼/칩/카드/HTTP 호출을 손으로 다시 만들지 않는다.
  - `components/ui/button.tsx` — `Button`, `buttonClass()`
  - `components/ui/chip.tsx` — 선택형 칩 `ChipLink` / `ChipButton` / `chipClass()`
  - `components/ui/page.tsx` — `Page`(폭, 패딩 셸), `Card` / `cardClass()`, `SectionHead`
  - `components/ui/tooltip.tsx` — `Clamp`(줄 수로 자르고 잘렸을 때만 툴팁), `useTooltip()`. 잘린 글자에 `title` 속성을 쓰지 않는다
  - `components/ui/text-field.tsx` | `password-field.tsx` | `checkbox.tsx` | `form-message.tsx`
  - `components/admin/screen/program-link.tsx` — `ProgramLink`. **관리 화면 사이 이동은 이 단추 하나로 한다**(2026-11-04 사용자 확정).
    단추 글자는 늘 건너갈 프로그램 이름이다(비우면 메뉴 이름을 저절로 쓴다, 아이콘만 있는 단추 금지). 이 자리에서 왜 가는지는 `tip`(말풍선, 화면마다 다르다).
    가는 화면의 줄을 골라 열려면 `select`(이미 열린 프로그램 탭에서도 고른다). 받는 화면은 page 에서 `?select=` 를 첫 선택으로 읽고
    `useProgramSelect`(program-shell/select)를 붙인다. 손으로 `<Link href="/admin/...">` 를 만들지 않는다
  - `server/adapters/http.ts` — `createHttpClient()`. 어댑터에서 `fetch` 를 직접 호출하지 않는다.
  - `lib/async.ts`(`sleep`) | `lib/errors.ts`(`errorMessage`) | `lib/cn.ts`(`cn`)

## 4. 파일 크기, 구성

- 한 파일 **300줄**을 넘기면 관심사로 쪼갠다. 쪼갤 때는 폴더 + `index.ts` 로 **호출부 import 경로를 유지**한다
  (예: `server/services/games/`, `server/adapters/steam/`).
- 파일 상단 주석에 "이 파일이 무엇을 책임지는지"와 비자명한 결정의 **이유**를 적는다. 한국어로 쓴다.
- 주석은 코드가 하는 일을 반복하지 않는다 — 왜 그렇게 했는지, 무엇을 하지 않기로 했는지를 적는다.
- 가운뎃점(`·`)은 쓰지 않는다. 코드, 주석, 문서, 화면 문구 어디에도 넣지 않는다.
  나열은 쉼표(`, `), 화면 안 구분자는 파이프(` | `)를 쓴다. 외부 데이터를 읽는 자리(닌텐도 장르 파서)만 예외이고, 그 자리에는 이유를 주석으로 남긴다.
- 화살표 글자(`←` `→` `↑` `↓` `↗`)는 화면 문구에 쓰지 않는다. 되돌아가기는 "게임 목록으로", 이동 링크는 "전체 보기"처럼 문구로 방향을 말하고,
  기간은 물결(`~`)로 잇는다. 외부 링크 표시는 `sr-only` "(새 창에서 열림)" 로 충분하다. 코드 주석 안의 흐름 표기(`A → B`)는 예외다.

## 5. 확장 지점

**서비스 밖인 스토어, 지역은 손대지 않는다.** Epic Games 는 서비스하지 않는다(2026-11-16 사용자 결정, `lib/platform` 의 `HIDDEN_PLATFORMS`).
일본 지역도 숨김이다(`HIDDEN_REGIONS`). 데이터 점검, 빈칸 집계, 수집 개선, 백필, 매칭 판정에서 이 둘을 빼고, 고치자고 제안하지 않는다.
집계는 화면과 같은 기준(`server/db/visibility`: 숨긴 플랫폼, 숨긴 지역, 스토어 링크 없는 행 제외)으로 센다. 작업 전에 두 배열을 먼저 읽는다.

새 소스를 붙일 때: 어댑터 1개 추가 → `server/adapters/index.ts` 레지스트리에 등록 → `sync/constants.ts` 에 배치 크기, 플랫폼 매핑 추가. `sync/` 로직은 건드리지 않는다.
비활성 소스는 지우지 말고 `getDisabledReason()` 에 사유를 남긴다(관리자 화면에 그대로 표시된다).

카탈로그 발견은 `discoverPages()` 로 목록 페이지를 흘려보내기만 한다. "상위 N개" 를 돌려주면 안 된다 —
그 N개가 전부 등록된 순간 신규가 영원히 0건이 된다. 아는 것을 거르고 멈출 시점을 정하는 일은 `sync/discover` 가 한다.

스토어가 우리 실행 환경을 막을 때는 사유를 코드에 남긴다 — 추측하지 말고 실측해서 적는다.
- IP 대역 때문에 Actions 러너에서만 막히는 소스(닌텐도, Epic)는 **서울 리전 Vercel 크론**이 맡는다 —
  `vercel.json` 의 `/api/cron/crawl`, 몫과 주기의 근거는 `sync/constants` 의 `CRON_SOURCES`, `CRON_PLAN`.
  그 소스를 Actions 워크플로에 다시 넣지 않는다(빈손으로 돌며 러너 분만 먹는다).
  **리전은 함수마다 다르다** — `vercel.json` 의 `regions` 는 `iad1` 이다(Neon 이 us-east-1 이라 화면 질의 왕복이 220ms 에서 한 자릿수로 준다).
  크롤 경로(`src/app/api/cron/crawl/**`, `.../debug/reachability/**`)만 `functions` 로 `icn1` 을 덮어쓴다 — 그 소스들은 서울 IP 여야 열리고,
  한국 스토어 가격도 나가는 IP 를 본다. 이 `functions` 블록을 지우면 수집이 조용히 미국 값을 긁거나 차단당한다.
  대비책은 둘이다: `CRAWL_PROXY_URL`(`viaProxy: true` 를 선언한 소스만 프록시로 나간다)과
  가정용 회선의 `pnpm crawl:local`(`LOCAL_ONLY_SOURCES`). 쓰이지 않는다고 지우지 않는다.
- Node 의 TLS 지문 자체가 막히면 `createHttpClient({ transport: "curl" })` 를 쓴다. 그 경로는 헤더를 선언 순서, 대소문자 그대로 보낸다 — 순서가 지문이 되는 곳이 있다.
- 질의를 화이트리스트로 막는 곳(PlayStation)은 해시를 상수로 고정하고, 갱신 방법을 그 옆에 적는다. 낡으면 수집이 실패하며 사유가 관리자 화면에 뜬다.
- 가격 통화가 원화가 아니면 `StoreSnapshot.currency` 를 채운다. 환산하지 않는다(`lib/currency`).

## 6. UI

- 색, 간격, 모션은 `globals.css` 토큰만 쓴다. 컴포넌트에 임의 숫자(`duration-[230ms]` 등)를 넣지 않는다.
- 등장 애니메이션은 CSS + `lib/motion.ts` 의 `stagger(i)`. JS 타이머로 opacity 를 조작하지 않는다.
- 누름 모션 `.press`, hover 부양 `.lift`(포인터 기기만). `prefers-reduced-motion` 은 전역 킬스위치가 처리한다.
- 터치 타깃 44px, iOS 확대 방지를 위해 입력 글자 크기 16px 이상.
- a11y: label 연결, 에러는 `aria-describedby`, 탭/메뉴는 키보드 이동, 바깥 클릭은 `mousedown` + `touchstart`.
- **필수 칸 표시**(2026-10-30 사용자 확정 "지금 딱 좋다"): 저장 검사가 비우지 못하게 하는 칸은 이름표 **앞에 빨간 `*`** 를 단다.
  관리자 폼은 `components/admin/screen/layout` 의 `Field` 에 `required` 만 넘기면 된다(낭독기용 "(필수)" 도 따라온다).
  `TextField` 제 이름표(`labelSide` 등)로 세우면 표시가 빠진다 — 관리자 폼 칸은 `Field` 로 감싸고 입력 칸은 `hideLabel`.
  무엇이 필수인지는 zod 스키마(`min(1)`, nullable 아님)를 기준으로 정한다. 조건부 필수(반려일 때만 사유)는 별표 대신 오류 문구로 말한다.
- 칸 값이 잘려 보이면 올렸을 때 전체 값을 말풍선으로 띄운다. `TextField`, 셀렉트, `ReadValue`, `CodeName`, 그리드 셀이 이미 한다(`ui/tooltip` 의 `Clamp`) — 새 칸도 이 부품들을 쓴다.
- 한국어 UI 문구는 "-해요"체.
- 화면 문구에 "고치다" 계열(고쳐, 고치기, 고친, 고쳤어요)을 쓰지 않는다. "수정", "바꾸기", "저장하기", "다시 신청하기"로 쓴다(2026-12-03, 12-04 사용자 거듭 지시). 코드 주석은 해당 없다.
- 서버 컴포넌트가 기본. `"use client"` 는 상태, 이벤트가 실제로 필요한 컴포넌트에만 붙인다.
- **누른 순간 화면이 먼저 바뀐다.** 토글, 칩, 탭, 정렬, 쪽 번호, 찜처럼 눌러서 상태가 바뀌는 컨트롤은 서버 응답을 기다리지 않는다 —
  조회는 느려도 되지만 반응 없는 단추는 고장으로 읽힌다(로컬은 Neon 왕복 때문에 몇 초씩 걸린다, 2026-10-12 사용자 지시).
  - 주소(searchParams)로 거르는 자리: 같은 경로 안 이동이라 `loading.tsx` 가 안 뜬다. `useOptimistic` + `startTransition(router.push)` 로
    고른 값과 그 값에 딸린 표시(걸린 조건 줄 등)를 먼저 그리고, 결과 자리는 흐리게 둔다. 본보기는 `components/game-filters/optimistic.tsx`.
    클라이언트가 먼저 그릴 값은 서버와 **같은 읽기 함수**로 계산한다(`lib/games/read-query`) — 다르면 한 번 바뀌었다 되돌아간다.
  - 서버 액션으로 바꾸는 자리: 누르는 즉시 바꾸고 실패하면 되돌린다(`settings/personalization-controls` 가 본보기). `disabled` 로 흐리기만 하면 안 된다.
  - 켜고 끄는 칩은 `ChipNavLink toggle`, 값 하나는 `useOptimisticToggle`(`ui/chip-nav`). 맨 `ChipLink`/`<Link>` 로 상태 칩을 만들지 않는다.
  - 하나만 고르는 탭, 정렬, 국가, 쪽 번호는 `ui/nav-pending` 의 `NavChip`(같은 `group` 끼리 하나만 켜짐)을 쓰고, 화면을 `NavPendingScope` 로,
    결과 자리를 `PendingRegion` 으로 감싼다. `Pagination` 은 이미 NavChip 이다.
  - 확인: 고친 뒤 실제로 눌러서 "누른 뒤 표시가 바뀌는 시간" 을 잰다(헤드리스 브라우저 CDP 로 클릭 후 두 프레임 뒤 상태를 읽으면 된다).
- 서버 컴포넌트가 `"use client"` 파일의 **문자열 상수**를 import 하지 않는다 — 값이 아니라 클라이언트 참조가 와서 className 이 통째로 빠진다(2026-10-12 푸터 사고).
  공유 상수는 클라이언트가 아닌 모듈(`constants.ts` 등)에 둔다.

## 7. 데이터 반영 규칙 (sync)

- 외부 값이 `null` 이면 기존 값을 덮어쓰지 않는다(할인 메타는 예외 — 할인이 끝나면 지워야 한다).
- 관리자가 잠근 필드(`data_corrections.lock_field`)는 절대 건드리지 않는다.
- 값이 실제로 달라질 때만 UPDATE 하고, 그때만 `changedSlugs` 에 넣는다(불필요한 캐시 무효화 방지).
- 항목 하나의 실패가 배치 전체를 멈추지 않는다. 실패는 `recordError` 로 표본만 남기고 계속 간다.

## 8. 검증

커밋 전 네 개를 모두 통과시킨다.

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

- 순수 함수(파서, 포맷, 쿼리 빌더)는 테스트를 같이 쓴다. 네트워크, DB 는 테스트에서 건드리지 않는다 — 어댑터는 `__fixtures__` 로, HTTP 계층은 `fetch` 스텁으로 검증한다.
- 로컬 dev 서버는 **4000번 포트**를 쓴다(`pnpm dev --port 4000`). 3000번은 쓰지 않는다.

## 9. 커밋

한국어 한 줄 요약 + 무엇을 왜 바꿨는지 본문. 한 커밋은 한 가지 변경만 담는다.
