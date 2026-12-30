"use client";
// 출시 예정 화면의 필터 막대. 전체 게임 화면의 막대(game-filters/bar)와 같은 모양, 같은 부품이다
// (2026-12-30 사용자 "검색창이랑 필터는 전체 게임 화면이랑 동일하게"): 검색 한 줄, 그 아래 장르와 플랫폼(여러 개 고르기), 결과 수, 글자형 정렬.
// 그 막대를 그대로 쓰지 않는 이유: 조건의 모양이 다르다(GamesQuery 가 아니라 UpcomingFilter, 주소도 /upcoming). 겉모습을 정하는 부품
// (ui/search-field, MultiSelect, Select look="text")만 같이 쓴다.
// 좁은 화면에서 목록 안 검색칸을 걷는 것, 고른 값을 먼저 그리는 것도 그 막대와 같은 판단이다.
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/ui/icons";
import { useNavPendingGo } from "@/components/ui/nav-pending";
import { SEARCH_FIELD_CLASS, SEARCH_ICON_SIZE, SEARCH_INPUT_CLASS } from "@/components/ui/search-field";
import { MultiSelect, Select, type MultiSelectOption, type SelectOption } from "@/components/ui/select";
import { FILTER_RESET_CLASS, LIST_PLATFORM_CHOICES, LIST_SEARCH_DEBOUNCE_MS } from "@/components/game-filters/constants";
import { joinGenreValues, joinPlatformValues, parseGenreValues, parsePlatformValues, toggleValue } from "@/lib/games-query";
import { GAMES_FILTER_MESSAGES as M } from "@/lib/games/messages";
import { hasUpcomingFilter, upcomingHref, UPCOMING_SORT_LABEL, UPCOMING_SORTS, type UpcomingFilter } from "@/lib/games/upcoming";
import { PLATFORM_VALUE_ORDER } from "@/lib/platform";

/** 고르는 칸(장르, 플랫폼)의 폭 — 게임 목록 막대의 PICK_CLASS 와 같은 값 */
const PICK_CLASS = "min-w-0 max-w-[38%] sm:max-w-[260px]";
/** 주소에서 다시 읽는 조건 칸들 */
const KEYS = ["q", "genre", "platform", "sort"] as const;

export function UpcomingFilterBar({
  filter: serverFilter,
  genres,
  count = null,
}: {
  filter: UpcomingFilter;
  /** 장르 선택지(게임 많은 순) */
  genres: string[];
  /** 결과 수 */
  count?: React.ReactNode;
}) {
  const scopeGo = useNavPendingGo();
  // 고른 값을 먼저 그린다. 서버가 다른 값을 주면(뒤로 가기, 초기화) 그쪽을 따른다 — effect 가 아니라 렌더에서 맞춘다
  const [filter, setFilter] = useState(serverFilter);
  const [synced, setSynced] = useState(serverFilter);
  if (JSON.stringify(serverFilter) !== JSON.stringify(synced)) {
    setSynced(serverFilter);
    setFilter(serverFilter);
  }
  // 조건이 바뀌면 첫 쪽으로 돌아간다 — 옛 쪽 번호는 뜻이 없다
  const href = (patch: Partial<UpcomingFilter>) => upcomingHref({}, { ...filter, ...patch });
  const go = (patch: Partial<UpcomingFilter>) => {
    const next = { ...filter, ...patch };
    setFilter(next);
    const h = upcomingHref({}, next);
    if (scopeGo) scopeGo(h);
    else window.location.assign(h);
  };
  /** 셀렉트가 넘기는 주소에서 조건을 다시 읽어 간다 — 줄마다 주소를 쥔 부품이라 주소가 곧 고른 값이다 */
  const goHref = (h: string) => {
    const sp = new URL(h, window.location.origin).searchParams;
    const next: Partial<UpcomingFilter> = {};
    for (const k of KEYS) (next as Record<string, string | undefined>)[k] = sp.get(k) ?? undefined;
    go(next);
  };

  const [text, setText] = useState(filter.q ?? "");
  const [syncedQ, setSyncedQ] = useState(serverFilter.q ?? "");
  if ((serverFilter.q ?? "") !== syncedQ) {
    setSyncedQ(serverFilter.q ?? "");
    setText(serverFilter.q ?? "");
  }
  // 한글 조합 중에는 보내지 않는다 — 자모가 붙는 동안 주소가 바뀌면 조합이 끊긴다
  const composing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submit = (v: string) => {
    if (timer.current) clearTimeout(timer.current);
    const q = v.trim() || undefined;
    if (q === filter.q) return;
    go({ q });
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

  const genreNow = parseGenreValues(filter.genre);
  const genreOptions: MultiSelectOption[] = [...new Set([...genres, ...genreNow])].map((g) => ({
    value: g,
    label: g,
    checked: genreNow.includes(g),
    href: href({ genre: joinGenreValues(toggleValue(genreNow, g)) }),
  }));

  const platformPicked = parsePlatformValues(filter.platform);
  const withPlatform = (values: readonly string[], on: boolean) =>
    joinPlatformValues(on ? platformPicked.filter((v) => !values.includes(v)) : [...platformPicked, ...values], PLATFORM_VALUE_ORDER);
  const platformOptions: MultiSelectOption[] = LIST_PLATFORM_CHOICES.map((c) => {
    const on = c.values.every((v) => platformPicked.includes(v));
    return { value: c.values.join(","), label: c.label, checked: on, href: href({ platform: withPlatform(c.values, on) }) };
  });
  const platformLabels = platformOptions.filter((o) => o.checked).map((o) => o.label);
  // 칸 글자: 안 고름은 칸 이름, 고르면 고른 이름을 쉼표로 다 적는다(게임 목록 막대와 같다)
  const summary = (labels: string[], empty: string) => (labels.length === 0 ? empty : labels.join(", "));

  const sortNow = filter.sort ?? UPCOMING_SORTS[0];
  const sortOptions: SelectOption[] = UPCOMING_SORTS.map((s) => ({ value: s, label: UPCOMING_SORT_LABEL[s], href: href({ sort: s }) }));

  return (
    <div role="search" className="flex flex-col gap-3">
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

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <MultiSelect label={M.genreLabel} display={summary(genreNow, M.genreLabel)} picked={genreNow.length > 0} options={genreOptions} clear={{ label: M.allGenres, href: href({ genre: undefined }) }} onNavigate={goHref} className={PICK_CLASS} />
        <MultiSelect label={M.platformLabel} display={summary(platformLabels, M.platformLabel)} picked={platformLabels.length > 0} options={platformOptions} clear={{ label: M.allPlatforms, href: href({ platform: undefined }) }} onNavigate={goHref} className={PICK_CLASS} />
        {/* 초기화는 풀 것이 있을 때만 선다 — 오른쪽 묶음이 ml-auto 라 서도 아무것도 밀리지 않는다 */}
        {hasUpcomingFilter(filter) && (
          <button
            type="button"
            onClick={() => {
              setText("");
              go({ q: undefined, genre: undefined, platform: undefined, sort: undefined });
            }}
            className={FILTER_RESET_CLASS}
          >
            {M.reset}
          </button>
        )}
        <span className="ml-auto flex items-center gap-3">
          <span className="flex h-9 items-center">{count}</span>
          <Select hideLabel label={M.sortLabel} value={sortNow} options={sortOptions} scroll={false} onNavigate={goHref} size="bar" look="text" className="shrink-0" />
        </span>
      </div>
    </div>
  );
}
