"use client";
// 목록 위 가로 필터 막대(기획서 v2.0 S-02~S-04 공통 동작, 목업 v66 목록의 검색 막대와 "요즘 많이 찾는 장르").
//
// 2026-10-26 왼쪽 기둥(./index 의 aside)에서 위 막대로 옮겼다(사용자: "목업이랑 모든 화면 최대한 동일하게").
// 기둥을 걷으니 카드 격자가 폭을 다 쓴다. 고르는 자리와 규칙은 기둥 때와 같다 — 상태는 전부 주소에 있고,
// 누른 순간 막대와 걸린 조건이 먼저 바뀐 뒤 목록이 따라온다(./optimistic).
//
// 장르, 플랫폼은 여러 개를 고르는 드롭다운이다(ui/select 의 MultiSelect). 정렬만 하나를 고른다.
// 두 줄이다(2026-12-29 시안 J, 사용자 "J인데 색상만 빼면 좋겠다"). 위는 목록 안 검색 한 줄, 아래는 왼쪽에 거르는 것(장르, 플랫폼, 켜고 끄는 조건, 초기화),
// 오른쪽 끝에 결과 수와 정렬이다. 흰 판은 걷었다 — 검색칸, 테두리 셀렉트, 테두리 칩, 글자 단추가 한 판 안에 네 가지 모양으로 서서
// 어떻게 다듬어도 겉돌았다(같은 날 켜고 끄는 단추 시안 A~G 가 전부 거절됐다). 정렬을 결과 수 옆으로 옮긴 이유: 정렬은 거르는 것이 아니라
// 결과를 세우는 것이다. 고른 값과 켠 조건은 파랑이 아니라 굵은 먹색 글자로 말한다.
// 좁은 화면(sm 미만)은 검색 줄 없이 두 줄이다: 장르, 플랫폼, 정렬 / 세일 조건, 초기화, 결과 수.
// - 목록 안 검색은 전역 검색과 따로 이 목록에만 건다(기획서). 칠 때마다 가지 않고 잠깐 멈추면 간다 —
//   글자마다 주소를 바꾸면 한 글자에 Neon 왕복 하나가 붙는다. 한글 조합 중에는 가지 않는다.
// - 플랫폼은 기획서의 넷(PC, PlayStation, Xbox, Nintendo Switch)이다. 값은 기존 주소 값(갈래, 낱개)을 그대로 쓴다.
// - 정렬 선택지는 화면마다 다르다(기획서: 전체 = 인기, 할인율, 출시일 / 할인 = 할인율, 인기, 출시일).
//   주소로 다른 정렬(가격, 제목)이 들어오면 그 값도 목록에 남겨 지금 무엇으로 세웠는지는 보인다.
import { activeFilters, isShownInBar } from "@/components/game-filters/active";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChipNavLink } from "@/components/ui/chip-nav";
import { SearchIcon } from "@/components/ui/icons";
import { SEARCH_FIELD_CLASS, SEARCH_ICON_SIZE, SEARCH_INPUT_CLASS } from "@/components/ui/search-field";
import { MultiSelect, Select, type MultiSelectOption, type SelectOption } from "@/components/ui/select";
import { HideAfter } from "@/components/sales/hide-after";
import { useNow } from "@/components/use-now";
import { saleRemaining } from "@/lib/format";
import { defaultSortFor, gamesHref, joinGenreValues, joinPlatformValues, parseGenreValues, parsePlatformValues, SORT_LABEL, toggleValue, type GameSort, type GamesQuery } from "@/lib/games-query";
import { GAMES_FILTER_MESSAGES as M } from "@/lib/games/messages";
import { PLATFORM_VALUE_ORDER } from "@/lib/platform";
import { RUNNING_SALE_MESSAGES } from "@/lib/sales/messages";
import type { RunningSaleDto } from "@/server/services/sales";
import {
  FILTER_RESET_CLASS,
  KEEP_SCROLL,
  LIST_PLATFORM_CHOICES,
  LIST_SEARCH_DEBOUNCE_MS,
  SORTS_ALL,
  SORTS_SALE,
} from "./constants";
import { useFilterClick, useFilterNavigate, useFilterNavigateLater, useFilterPending, useFilterQuery } from "./optimistic";
import { PersonalToggle, type PersonalFilter } from "./personal-toggle";


/** 고르는 칸(장르, 플랫폼). 폭은 글자만큼이고 긴 값은 여기서 잘린다 — 좁은 화면은 둘이 줄의 대부분을 나눠 갖는다 */
const PICK_CLASS = "min-w-0 max-w-[38%] sm:max-w-[260px]";

/**
 * 세일 조건 옆의 남은 기간("7일 남음"). 브라우저가 센다 — 서버가 세면 캐시된 시각으로 굳는다(use-now 주석).
 * 그래서 서버 렌더와 첫 하이드레이션에는 없다가 마운트 뒤에 선다
 */
function SaleLeft({ endsAt }: { endsAt: string }) {
  const now = useNow();
  const left = now === null ? null : saleRemaining(endsAt, now);
  if (!left) return null;
  return <span className="ml-1.5 text-[12px] font-medium text-dim">{left.text}</span>;
}

export function GameFilterBar({
  filter: serverFilter,
  genres,
  sale = null,
  personal = null,
  count = null,
}: {
  /** 결과 수. 목록 조회를 기다리는 조각이라 화면(page)이 따로 기다리게 감싸서 넘긴다 — 막대는 조회를 모른다 */
  count?: React.ReactNode;
  filter: GamesQuery;
  /** 장르 드롭다운 선택지(게임 많은 순) */
  genres: string[];
  sale?: RunningSaleDto | null;
  personal?: PersonalFilter | null;
}) {
  const filter = useFilterQuery(serverFilter);
  const click = useFilterClick();
  const go = useFilterNavigate();
  // 장르, 플랫폼은 여러 개를 이어 누르는 자리라 조회를 마지막 누름 뒤로 미룬다(optimistic 의 PICK_SETTLE_MS)
  const goLater = useFilterNavigateLater();
  const pending = useFilterPending();
  const href = (patch: Partial<GamesQuery>) => gamesHref(filter, { ...patch, page: 1 });
  const nav = (h: string) => ({ ...KEEP_SCROLL, href: h, onClick: click(h) });
  // 검색어는 멈출 때마다 주소를 바꾼다 — 그때마다 기록을 쌓으면 "엘", "엘든", "엘든 링" 이 한 칸씩 남아
  // 뒤로 가기를 여러 번 눌러야 상세로 돌아갔다(2026-12-17 시안 2번). 검색어만 지금 칸을 덮는다. 칩, 정렬, 쪽은 그대로 쌓인다
  const replaceTo = (h: string) => (go ? go(h, undefined, { replace: true }) : window.location.replace(h));

  // 목록 안 검색 — 입력칸은 제 상태를 갖고, 멈추면 주소로 보낸다. 주소가 바뀌면(뒤로 가기, 초기화) 칸도 따라간다
  const [text, setText] = useState(filter.q ?? "");
  const [syncedQ, setSyncedQ] = useState(filter.q ?? "");
  if ((filter.q ?? "") !== syncedQ) {
    setSyncedQ(filter.q ?? "");
    setText(filter.q ?? "");
  }
  const composing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submit = (v: string) => {
    if (timer.current) clearTimeout(timer.current);
    const q = v.trim() || undefined;
    if (q === (filter.q ?? undefined)) return;
    replaceTo(href({ q }));
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const onType = (v: string) => {
    setText(v);
    if (composing.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => submit(v), LIST_SEARCH_DEBOUNCE_MS);
  };

  // 장르, 플랫폼은 여러 개를 고른다(2026-12-29 사용자 "여러개 선택이 안되네"). 줄마다 "그 값을 켜거나 끈 주소" 를 미리 만든다 —
  // 누르면 조건이 먼저 바뀌어(optimistic) 이 목록이 새 조건으로 다시 계산되므로, 연달아 눌러도 앞의 선택 위에 쌓인다
  const genreNow = parseGenreValues(filter.genre);
  const genreOptions: MultiSelectOption[] = [...new Set([...genres, ...genreNow])].map((g) => ({
    value: g,
    label: g,
    checked: genreNow.includes(g),
    href: href({ genre: joinGenreValues(toggleValue(genreNow, g)) }),
  }));

  // 플랫폼: 한 줄이 주소 값 여러 개를 묶는다(PlayStation = ps5, ps4). 묶음의 값이 전부 걸려 있어야 켜진 줄이다.
  // 넷 어디에도 안 드는 값(주소로 온 갈래 "콘솔", 낱개 스토어)은 그 값 그대로 한 줄 더 세운다
  const platformPicked = parsePlatformValues(filter.platform);
  const withPlatform = (values: readonly string[], on: boolean) =>
    joinPlatformValues(on ? platformPicked.filter((v) => !values.includes(v)) : [...platformPicked, ...values], PLATFORM_VALUE_ORDER);
  const platformOptions: MultiSelectOption[] = LIST_PLATFORM_CHOICES.map((c) => {
    const on = c.values.every((v) => platformPicked.includes(v));
    return { value: c.values.join(","), label: c.label, checked: on, href: href({ platform: withPlatform(c.values, on) }) };
  });
  const grouped = new Set<string>(LIST_PLATFORM_CHOICES.flatMap((c) => [...c.values]));
  for (const v of platformPicked) {
    if (!grouped.has(v)) platformOptions.push({ value: v, label: v, checked: true, href: href({ platform: withPlatform([v], true) }) });
  }

  /**
   * 칸에 설 글자: 안 고름은 칸 이름, 고르면 고른 이름을 쉼표로 다 적는다. 처음엔 "액션 외 1개" 로 줄였는데 무엇을 골랐는지가 안 보였다
   * (2026-12-29 사용자 "내가 뭘 선택했는지는 어케 봄"). 칸 폭(PICK_CLASS)을 넘으면 잘리고, 올리면 말풍선이 전부 보여 준다(MultiSelect 의 Clamp)
   */
  const summary = (labels: string[], empty: string) => (labels.length === 0 ? empty : labels.join(", "));
  // 막대에 제 칸이 없는 조건(할인율, 가격 상한, 구독, 무료 제외, 내 기기, 회사). 주소로만 걸려 온다. 아래 띠를 걷은 뒤로 여기에 켜진 체크로 세운다 — 누르면 풀린다
  const extra = activeFilters(filter).filter((f) => !isShownInBar(f.key));
  const platformLabels = platformOptions.filter((o) => o.checked).map((o) => o.label);

  const sortNow = filter.sort ?? defaultSortFor(filter);
  const sorts: GameSort[] = [...(filter.onSale ? SORTS_SALE : SORTS_ALL)];
  if (!sorts.includes(sortNow)) sorts.push(sortNow);
  const sortOptions: SelectOption[] = sorts.map((s) => ({ value: s, label: SORT_LABEL[s], href: href({ sort: s }) }));

  // 초기화: 이 화면의 정체(할인 게임이면 할인 중)만 남기고 검색어, 장르, 플랫폼, 정렬, 조건을 푼다.
  // all=1 을 싣는 이유: 빈 주소에 닿으면 취향이 다시 걸린다(games-query 의 all 주석)
  // 초기화는 "할인 중" 도 푼다 — 메뉴였을 때는 화면의 정체라 지켰지만(2026-10-26) 이제 조건 하나다(2026-12-30)
  const resetHref = gamesHref({ all: true });
  // 초기화가 풀 것이 있나 — 좁은 화면은 있을 때만 단추를 세운다(constants 의 FILTER_RESET_CLASS). 화면의 정체(onSale)와 쪽 번호는 셈에서 뺀다
  const anyActive = Boolean(
    filter.onSale || filter.q || filter.genre || filter.platform || filter.event || filter.minDiscount || filter.maxPrice || filter.company ||
      filter.subscription || filter.hideFree || filter.korean || filter.rig || (filter.sort && filter.sort !== defaultSortFor(filter)),
  );

  return (
    <div role="search" className="flex flex-col gap-3">
      {/* 좁은 화면에서는 걷는다(2026-11-20 사용자 "상단 헤더에도 검색창이 있어, 중복") — 그 폭은 머리띠에 검색칸이 서 있고
          칸 둘이 위아래로 붙어 같은 일로 읽혔다. 걸린 검색어는 걸린 조건 줄(active)에서 풀 수 있다 */}
      {/* 모양은 머리띠 검색칸과 같다(ui/search-field, 2026-12-29 사용자 "헤더의 검색창이랑은 다르네, 통일 좀"). 하는 일(이 목록 안에서만 찾기)은 안내 글이 가른다.
          칸 클래스의 flex 를 sm 부터만 켜려고 hidden 과 sm:flex 를 뒤에 덧붙인다 */}
      <label className={`${SEARCH_FIELD_CLASS} max-sm:hidden`}>
        <SearchIcon size={SEARCH_ICON_SIZE} className="shrink-0 text-dim" />
        <span className="sr-only">{M.listSearchLabel}</span>
        <input
          type="search"
          value={text}
          placeholder={M.listSearchPlaceholder}
          autoComplete="off"
          onChange={(e) => onType(e.target.value)}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            onType(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !composing.current) submit(text);
          }}
          className={`h-full ${SEARCH_INPUT_CLASS}`}
        />
      </label>

      {/* 조건 줄. sm 부터는 적힌 순서 그대로 한 줄이고 자리가 모자라면 오른쪽 묶음(결과 수, 정렬)이 다음 줄로 넘어간다.
          좁은 화면은 order 로 두 줄을 짠다: 장르(1), 플랫폼(2), 정렬(3) / 줄 나눔(4) / 세일(5), 초기화(6), 결과 수(7).
          오른쪽 묶음은 그 폭에서 contents 로 풀려 결과 수와 정렬이 서로 다른 줄에 선다 */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        {/* 안 고른 칸은 "전체 장르" 대신 "장르" 로 선다 — 칸이 줄어 조건이 한 줄에 들고, 고른 값(굵은 먹색)과 견줘 읽힌다. 펼친 목록의 첫 줄은 그대로 "전체 장르" 다 */}
        <MultiSelect label={M.genreLabel} display={summary(genreNow, M.genreLabel)} picked={genreNow.length > 0} options={genreOptions} clear={{ label: M.allGenres, href: href({ genre: undefined }) }} onNavigate={goLater} className={`${PICK_CLASS} order-1 sm:order-none`} />
        <MultiSelect label={M.platformLabel} display={summary(platformLabels, M.platformLabel)} picked={platformLabels.length > 0} options={platformOptions} clear={{ label: M.allPlatforms, href: href({ platform: undefined }) }} onNavigate={goLater} className={`${PICK_CLASS} order-2 sm:order-none`} />

        <span className="contents sm:ml-2 sm:flex sm:items-center sm:gap-4">
          {sale && (
            <HideAfter untilIso={sale.endsAt}>
              <ChipNavLink {...nav(href({ event: filter.event === sale.key ? undefined : sale.key }))} plain active={filter.event === sale.key} toggle className="order-5 shrink-0 sm:order-none">
                {RUNNING_SALE_MESSAGES.chip(sale.name)}
                <SaleLeft endsAt={sale.endsAt} />
                <span className="sr-only">{filter.event === sale.key ? M.toggleOn : M.toggleOff}</span>
              </ChipNavLink>
            </HideAfter>
          )}
          {/* "무료 제외" 칩은 걷었다(2026-10-27, 사용자). 인기순이 무료 게임을 이미 뒤로 보내서 할 일이 없다.
              nofree=1 주소는 계속 읽고, 걸려 있으면 걸린 조건 줄(active.tsx)에서 풀 수 있다 */}
          {/* 한국어 지원은 좁은 화면에서 숨긴다(2026-11-20 사용자 "필터가 너무 많아 불편, 한국어 지원 필터는 숨길까"). 숨긴다 ≠ 지운다 —
              korean=1 주소는 계속 읽고, 걸려 있으면 걸린 조건 줄에서 풀린다. 되살리려면 감싼 span 을 걷는다.
              칩에 hidden 을 직접 주지 않는 이유: cn 은 겹친 display 를 지우지 않아 inline-flex 와 CSS 순서 싸움이 된다 */}
          {/* 할인 중: "할인 게임" 메뉴를 걷고 여기로 옮겼다(2026-12-30 사용자 "할인 게임 메뉴는 없애고 전체 게임에 편입하자").
              메뉴가 하던 일이라 좁은 화면에서도 선다. 켜면 정렬 기본값이 할인율순으로 바뀐다(games-query 의 defaultSortFor) */}
          <ChipNavLink {...nav(href({ onSale: !filter.onSale, sort: undefined }))} plain active={Boolean(filter.onSale)} toggle className="order-5 shrink-0 sm:order-none">
            {M.onSale}
            <span className="sr-only">{filter.onSale ? M.toggleOn : M.toggleOff}</span>
          </ChipNavLink>
          <span className="hidden sm:contents">
            <ChipNavLink {...nav(href({ korean: !filter.korean }))} plain active={Boolean(filter.korean)} toggle className="shrink-0">
              {M.korean}
              <span className="sr-only">{filter.korean ? M.toggleOn : M.toggleOff}</span>
            </ChipNavLink>
          </span>
          {personal && <PersonalToggle personal={personal} sheet={false} />}
          {extra.map((f) => (
            <ChipNavLink key={f.key} {...nav(f.href)} plain active toggle className="order-5 shrink-0 sm:order-none">
              {f.label}
              <span className="sr-only">{M.toggleOn}</span>
            </ChipNavLink>
          ))}
        </span>

        {/* 초기화는 풀 것이 있을 때만 선다. 안 보이는 자리를 잡아 둘 필요가 없어졌다 — 오른쪽 묶음이 ml-auto 라 초기화가 서도 아무것도 밀리지 않는다 */}
        {anyActive && (
          <Link {...KEEP_SCROLL} href={resetHref} onClick={click(resetHref)} className={`${FILTER_RESET_CLASS} order-6 sm:order-none`}>
            {M.reset}
          </Link>
        )}

        <span aria-hidden className="order-4 h-0 basis-full sm:hidden" />

        <span className="contents sm:ml-auto sm:flex sm:items-center sm:gap-3">
          {/* 결과 수는 새 조건의 값이 올 때까지 흐리다 — 옛 수가 새 조건의 수처럼 읽히면 안 된다(결과 자리의 PendingResults 와 같은 뜻) */}
          {/* 높이를 줄 높이(36px)로 잡아 둔다 — 좁은 화면에서 세일이 없으면 둘째 줄에 결과 수 혼자 서는데, 글자 높이만큼만 서면 세일 유무로 줄 키가 달라진다 */}
          <span className={`order-7 ml-auto flex h-9 items-center transition-opacity duration-base sm:order-none sm:ml-0 ${pending ? "opacity-40" : ""}`}>{count}</span>
          <Select hideLabel label={M.sortLabel} value={sortNow} options={sortOptions} scroll={false} onNavigate={go} size="bar" look="text" className="order-3 ml-auto shrink-0 sm:order-none sm:ml-0" />
        </span>
      </div>
    </div>
  );
}
