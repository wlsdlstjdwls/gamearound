"use client";
// 헤더 검색창 — 엔터(모바일 자판의 "검색")를 눌러야 결과로 간다.
//
// 타이핑을 따라가던 것을 되돌렸다(2026-09-15 요청). 한 글자마다 화면이 /search 로 바뀌어서
// 보던 화면이 손을 멈출 때마다 사라졌고, 조합이 끝나는 한글은 그 순간이 예측되지 않았다.
// 지금은 "언제 검색되는가" 를 치는 사람이 정한다.
//
// 왜 클라이언트 컴포넌트인가: 입력 상태가 필요하다. 결과는 그대로 서버(/search)가 그린다 —
// 검색 결과 화면이 이미 같은 질의를 서버에서 처리하고 있어서 API 라우트를 따로 두면 같은 일을 두 벌 만들게 된다.
//
// 자동완성(2026-10-26, 기획서 v2.0 4.3): 두 글자부터 게임, 장르, 개발사 후보를 아래에 편다(components/search-suggest).
// 화면을 바꾸지 않고 목록만 펴는 것이라 위에 적은 "타이핑을 따라 화면이 바뀌던" 문제와는 다르다. 엔터는 여전히 결과 화면이다 —
// 후보를 위아래 키로 고른 상태에서만 엔터가 그 후보로 간다(콤보박스 문법).
//
// 화면에 검색창은 이것 하나뿐이다. 결과 화면이 자기 검색창을 또 그리면 같은 자리에 입력칸이 둘로 보이고,
// 둘 중 어느 쪽이 현재 질의인지 알 수 없다(2026-09-14 제보).
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchIcon, SpinnerIcon, XIcon } from "@/components/ui/icons";
import { MAX_PARAM_LEN } from "@/lib/games-query";
import { ROUTES } from "@/lib/routes";
import { INDIE_MESSAGES } from "@/lib/indie/messages";
import { resolveNav } from "@/lib/nav";
import { recentOptions, SuggestPanel, useSuggest, type SuggestOption } from "@/components/search-suggest";
import { useRecentSearches } from "@/components/search-recent";

// "전체에서" 를 앞에 둔다 — 게임 목록에는 그 목록 안만 거르는 검색칸("이 목록에서 게임 이름 검색")이 따로 있어
// 두 칸이 같은 일로 읽혔다(2026-12-15 사용자, 둘 다 두고 이름표로 역할을 가름)
const SEARCH_PLACEHOLDER = "전체에서 게임, 장르, 개발사 검색";
/**
 * 탭바가 서는 폭(650 이하)의 자리글. 머리띠에 로고, 종, 계정이 같이 서서 검색칸이 360폭에서 89px, 390폭에서 119px 뿐이다 —
 * 긴 자리글은 "게임, 장르, 개" 에서 잘렸다(2026-10-30 실측). 무엇을 찾는지는 홈 히어로 검색칸이 길게 말한다
 */
const SEARCH_PLACEHOLDER_NARROW = "게임 검색";
const NARROW_QUERY = "(max-width: 650px)";

function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** 서버와 하이드레이션 첫 그림은 넓은 쪽이다(서버는 폭을 모른다). 붙은 뒤 좁으면 바꾼다 — useSyncExternalStore 가 어긋남 없이 넘긴다 */
function useNarrow(): boolean {
  return useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW_QUERY).matches, () => false);
}

/*
 * 인디 게임 메뉴 안의 좁은 화면에서는 이 칸이 인디 게임을 찾는다(2026-11-20 사용자 고른 안 "머리띠 검색을 인디로 전환").
 * 그 폭에서는 모든 인디 게임 목록의 제 검색칸을 걷었다(app/(public)/indie/page) — 머리띠 칸과 목록 칸이 위아래로 붙어 검색창이 둘로 보였다.
 * 그런데 /search 는 스토어 게임만 찾아 목록 칸을 그냥 걷으면 인디 게임을 찾을 길이 없어진다. 그래서 칸 하나가 메뉴에 따라 찾는 곳을 바꾼다.
 *
 * 좁은 화면(탭바가 서는 650 이하)만 바꾸는 이유: 넓은 화면은 목록이 제 검색칸을 그대로 갖고 있어 머리띠까지 인디로 바꾸면
 * 한 화면의 칸 둘이 같은 일을 하고, 인디 화면에서 스토어 게임을 찾으려던 사람이 길을 잃는다. 넓은 화면은 둘이 다른 일을 하는 지금 그대로가 낫다.
 * 목록 칸을 걷는 경계도 같은 650(max-tab)이라 어느 폭에서도 인디를 찾는 칸은 하나다.
 * 자동완성은 끈다 — 후보가 스토어 게임, 장르, 개발사라 인디 칸 아래에 뜨면 엉뚱한 곳으로 데려간다.
 */
function useIndieMode(narrow: boolean, pathname: string, params: URLSearchParams): boolean {
  return narrow && resolveNav(pathname, params).section?.key === "indie";
}

/** 주소에 실리는 형태. 비교와 전송이 같은 규칙을 써야 "바뀌었나" 판정이 흔들리지 않는다 */
function trimQuery(raw: string): string {
  return raw.trim().slice(0, MAX_PARAM_LEN);
}

/*
 * 입력칸 모양.
 *
 * 전에는 흰 헤더 위에 흰 입력칸을 테두리 하나로 세워 뒀다. 테두리 1px 만으로는 "여기에 쓸 수 있다" 가
 * 읽히지 않아 그냥 선이 그어진 빈칸으로 보였고, 34px 높이가 옆 링크들과도 어긋났다.
 * 그다음엔 바탕을 한 단 가라앉혀(--surface-2) 파인 자리로 만들었는데, 머리띠가 회색 바탕(--bg)으로
 * 바뀐 뒤로는(2026-09-29 가시성 회차) 두 색이 #eef0f3 대 #f2f4f6 이라 칸이 바탕에 녹았다(2026-09-30 사용자 지적).
 * 그다음엔 흰 판(--surface) + 입력 테두리(--line-strong)로 바탕 위에 띄웠다.
 * 머리띠가 다시 흰 판이 된 뒤(2026-10-07) 칸은 바탕색(--bg)으로 한 단 파고 테두리를 같이 둔다 — 흰 위 흰은 위에 적은
 * 첫 실패 그대로라서다. 연보라 바탕이 흰 머리띠와 4% 벌어져 있어 테두리만 남았을 때와 달리 면으로 읽힌다.
 * 포커스에서는 흰 판으로 떠올라 "지금 쓰는 중" 을 면으로도 말한다.
 * 포커스에서만 브랜드 테두리와 글로우를 켠다 — 평소에는 조용하고 손이 닿은 순간에만 말한다.
 * 모서리를 완전히 굴리는 이유: 이 화면에서 유일하게 "무엇이든 써도 되는" 칸이라 각진 카드, 칩과 달라야 한다.
 */
const FIELD_CLASS =
  "tap flex h-10 items-center gap-2.5 rounded-xl border border-line-strong bg-bg pl-3.5 pr-2 transition-[border-color,box-shadow,background-color] duration-base ease-standard focus-within:border-acc focus-within:bg-surface focus-within:shadow-[0_0_0_3px_var(--acc-glow)]";
/* 글자 16px — 규약 §6. 13.5px 이던 값을 올렸다(2026-09-22): iOS 사파리가 16px 미만 입력칸에
   포커스가 가면 화면을 확대하는데, 머리띠의 검색칸은 어느 화면에서나 손이 처음 닿는 칸이라
   그 확대가 서비스의 첫인상이 된다. 칸 높이는 40px 그대로라 머리띠 높이(--header-h)는 안 움직인다. */
const INPUT_CLASS =
  "min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-dim [&::-webkit-search-cancel-button]:appearance-none";
/*
 * 헤더 안에서 이 칸이 차지하는 자리 — 로고와 메뉴 사이의 남는 폭을 전부 가져간다.
 * 최소 폭을 걸지 않는 이유: 320px 기기에서는 이 칸이 줄어들어야 로고와 햄버거가 한 줄에 남는다.
 * 최소 폭을 걸면 그 순간 셋이 각자 줄을 차지하고 머리띠가 세 배로 자란다.
 * ml-auto: 1024 아래에서는 로고와 오른쪽(개인 자리) 사이의 남는 폭을 이 칸이 먹고
 * 480px 에서 멈춘다. 처음엔 340 이었는데 2026-11-16 사용자 "검색창 크기 더 늘려줘" 로 넓혔다 — 더 넓히면 메뉴와 개인 자리를 민다.
 * 1024 부터는 메뉴 바로 오른쪽에 붙는다(2026-11-16 사용자). 남는 폭은 개인 자리 앞(site-header 의 ml-auto)이 먹는다.
 * 640 아래에서는 static 이다 — 자동완성 창(search-suggest)이 이 칸 대신 머리띠(sticky)를 기준으로 서서 화면 폭을 다 쓴다.
 * 390px 에서 이 칸은 약 206px 이라 창이 그 폭을 따르면 게임 제목 13줄 중 12줄이 잘렸다(2026-11-20 실측).
 */
const FORM_CLASS = "relative ml-auto min-w-0 max-w-[480px] flex-1 max-sm:static lg:ml-2";
/**
 * 머리띠 검색칸을 세우지 않는 화면. 홈은 히어로가 큰 검색칸을 들고 있어 머리띠까지 서면 한 화면에 입력칸이 둘이다(2026-11-16 사용자).
 * 위 머리말의 "검색창은 하나" 원칙과 같은 이유다
 */
const HIDDEN_ON: readonly string[] = [ROUTES.home];
/**
 * 머리띠 검색칸 표시(껍데기와 실물 둘 다 단다). 홈에서는 CSS 가 이 표시를 보고도 걷는다(globals.css 의 data-hero-search 규칙).
 * 경로 판정(HIDDEN_ON)만으로는 모자랐다 — 운영에서 홈 HTML 이 ISR 로 다시 만들어질 때 껍데기의 usePathname 이 "/" 가 아니라서
 * 재생성본에는 껍데기가 실렸고, 붙기 전까지 0.1~0.4초 보였다 사라졌다(2026-12-22 실측: 빌드본에는 없고 재생성본에만 있다).
 * CSS 는 경로를 묻지 않고 "히어로 검색칸이 화면에 있는가" 만 본다
 */
const HEADER_SEARCH_MARK = { "data-header-search": "" } as const;
/** 오른쪽 끝 자리 — 스피너와 지우기 버튼이 번갈아 선다. 폭을 고정해야 글자가 밀리지 않는다 */
const TRAIL_CLASS = "flex size-7 shrink-0 items-center justify-center";

/**
 * 프리렌더용 껍데기. useSearchParams 는 정적 렌더를 포기시키므로 Suspense 경계 안에 둬야 하고,
 * 그 바깥에는 같은 크기의 무언가가 있어야 헤더가 흔들리지 않는다.
 * 껍데기도 HIDDEN_ON 을 따른다 — 안 따르면 홈 첫 HTML 에 이 껍데기가 실려, 붙기 전까지 검색칸이 보였다 사라졌다(2026-12-15 사용자 제보).
 * usePathname 은 useSearchParams 와 달리 프리렌더를 멈추지 않아 껍데기에서 읽어도 된다.
 * 다만 ISR 재생성 때는 이 판정이 빗나가서(HEADER_SEARCH_MARK 머리말) 표시를 같이 달아 CSS 로도 걷는다.
 */
export function SearchBoxFallback() {
  const pathname = usePathname();
  if (HIDDEN_ON.includes(pathname)) return null;
  return (
    <div {...HEADER_SEARCH_MARK} className={FORM_CLASS}>
      <div className={FIELD_CLASS}>
        <SearchIcon size={15} className="shrink-0 text-dim" />
        <input type="search" disabled placeholder={SEARCH_PLACEHOLDER} aria-label="게임 검색" className={INPUT_CLASS} />
        <span aria-hidden className={TRAIL_CLASS} />
      </div>
    </div>
  );
}

export function SearchBox() {
  const narrow = useNarrow();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const indie = useIndieMode(narrow, pathname, params);
  const placeholder = indie ? INDIE_MESSAGES.searchLabel : narrow ? SEARCH_PLACEHOLDER_NARROW : SEARCH_PLACEHOLDER;
  // 이 칸이 보내는 곳. 인디 모드면 모든 인디 게임 목록(그 화면의 ?q 를 그대로 읽는다)
  const target = indie ? ROUTES.indie : ROUTES.search;
  const onSearchPage = pathname === target;
  const urlQuery = onSearchPage ? params.get("q") ?? "" : "";

  const [value, setValue] = useState(urlQuery);
  const [isPending, startTransition] = useTransition();
  // 조합 중인 엔터는 "글자 확정"이지 "검색"이 아니다(onKeyDown 주석)
  const composing = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const listId = useId();
  // 목록은 칸에 포커스가 있을 때 편다(두 글자 전에는 최근 검색어, 그 뒤는 자동완성). 고르거나 Esc, 바깥을 누르면 닫는다
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggest = useSuggest(indie ? "" : value);
  // 두 글자 전(자동완성이 묻지 않는 동안)에는 최근 검색어를 편다(2026-12-17 시안 9번). 인디 모드는 다른 목록이라 섞지 않는다
  const recent = useRecentSearches();
  const options = suggest.options ?? (!indie && recent.terms.length > 0 ? recentOptions(recent.terms, target) : null);
  const { empty, loading } = suggest;
  const shown = open && options !== null;

  // 바깥 누름으로 닫기 — 터치 기기는 mousedown 이 늦게 와서 touchstart 도 함께 듣는다(auth/user-menu 와 같은 규칙)
  useEffect(() => {
    if (!open) return;
    const onDown = (e: Event) => {
      if (formRef.current && !formRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  const pick = (o: SuggestOption) => {
    setOpen(false);
    setActive(-1);
    if (o.group === "all") return submit();
    if (o.group === "recent") {
      setValue(o.label);
      recent.add(o.label);
    } else if (!indie && trimQuery(value)) recent.add(trimQuery(value));
    startTransition(() => router.push(o.href));
  };

  // 뒤로 가기, 다른 화면에서 온 경우처럼 주소가 **밖에서** 바뀌면 입력칸을 주소에 맞춘다.
  // effect 가 아니라 렌더 중 보정인 이유: effect 로 하면 한 번 그린 뒤 다시 그려 입력칸이 깜빡인다.
  // 방금 내가 엔터로 보낸 주소는 건너뛴다 — 그때 덮어쓰면 아직 안 보낸 뒤쪽 공백이 지워진다.
  const [urlEcho, setUrlEcho] = useState(urlQuery);
  if (urlQuery !== urlEcho) {
    setUrlEcho(urlQuery);
    if (urlQuery !== trimQuery(value)) setValue(urlQuery);
  }

  /** 지금 칸에 있는 글자로 검색 화면에 간다. 빈 칸이면 질의 없는 검색 화면으로 — 결과를 지우는 일도 하나의 요청이다 */
  const submit = () => {
    const next = trimQuery(value);
    if (next && !indie) recent.add(next);
    const href = next ? `${target}?q=${encodeURIComponent(next)}` : target;
    if (onSearchPage && href === `${target}${urlQuery ? `?q=${encodeURIComponent(urlQuery)}` : ""}`) return;
    startTransition(() => router.push(href));
  };

  if (HIDDEN_ON.includes(pathname)) return null;

  return (
    <form
      ref={formRef}
      role="search"
      {...HEADER_SEARCH_MARK}
      className={FORM_CLASS}
      onSubmit={(e) => {
        e.preventDefault(); // 기본 GET 제출은 전체 새로고침이다. 이동은 라우터가 한다
        if (shown && options && active >= 0) return pick(options[active]);
        setOpen(false);
        submit();
      }}
    >
      <label htmlFor="q" className="sr-only">{indie ? INDIE_MESSAGES.searchLabel : "게임 검색"}</label>
      <div className={FIELD_CLASS}>
        <SearchIcon size={15} className="shrink-0 text-dim" />
        <input
          id="q"
          ref={inputRef}
          name="q"
          type="search"
          value={value}
          maxLength={MAX_PARAM_LEN}
          autoComplete="off"
          enterKeyHint="search"
          placeholder={placeholder}
          role="combobox"
          aria-expanded={shown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={(e) => {
            // 한글, 일본어 입력기에서 조합을 끝내는 엔터와 검색하는 엔터는 같은 키다.
            // 막지 않으면 "게임"의 "임"을 확정하는 순간 "게ㅇ"으로 검색이 나간다
            if (e.key === "Enter" && (e.nativeEvent.isComposing || composing.current)) e.preventDefault();
            if (e.key === "Escape") return setOpen(false);
            if (!shown || !options || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
            e.preventDefault(); // 칸 안 커서가 줄 끝으로 튀지 않게
            const step = e.key === "ArrowDown" ? 1 : -1;
            // -1 은 "입력칸 자체" 다. 끝에서 한 번 더 누르면 칸으로 돌아와 엔터가 다시 결과 화면 검색이 된다
            setActive((i) => {
              const next = i + step;
              return next < -1 ? options.length - 1 : next >= options.length ? -1 : next;
            });
          }}
          className={INPUT_CLASS}
        />
        {/* 오른쪽 끝 한 자리를 스피너와 지우기 버튼이 나눠 쓴다. 자리를 고정해 두는 이유는
            둘이 번갈아 뜨고 질 때 입력칸 폭이 흔들리면 타이핑이 방해받기 때문이다 */}
        <span className={TRAIL_CLASS}>
          {isPending ? (
            <SpinnerIcon size={14} className="text-acc" />
          ) : (
            value !== "" && (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => {
                  setValue("");
                  inputRef.current?.focus(); // 지운 뒤 다시 칠 수 있어야 한다 — 포커스를 잃으면 한 번 더 눌러야 한다
                  // 결과 화면에서 지웠으면 결과도 같이 걷는다. 칸만 비우고 결과가 남아 있으면
                  // 화면이 말하는 질의와 칸에 적힌 질의가 어긋난다
                  if (onSearchPage && urlQuery) startTransition(() => router.push(target));
                }}
                // 보이는 동그라미는 28px 이지만 손가락이 닿는 넓이는 44px 이다. 상자를 키우지 않고
                // ::after 로 덮는 이유: 입력칸 높이(36px)를 넘기면 머리띠가 통째로 두꺼워진다
                className="press relative flex size-7 items-center justify-center rounded-full text-dim transition-colors after:absolute after:-inset-2 after:content-[''] hover:bg-surface-3 hover:text-ink"
              >
                <XIcon size={14} />
              </button>
            )
          )}
        </span>
      </div>
      {shown && options && (
        <SuggestPanel
          id={listId}
          options={options}
          empty={empty}
          loading={loading}
          active={active}
          onPick={pick}
          onHover={setActive}
          onRemove={(o) => {
            setActive(-1);
            recent.remove(o.label);
          }}
          onClear={recent.clear}
        />
      )}
    </form>
  );
}
