"use client";
// 출시 예정 목록 위 가로 필터 막대(기획서 v2.0 S-03 공통 동작, 목업 출시 예정의 검색 막대와 "요즘 많이 찾는 장르").
//
// 목록(/games)의 game-filters/bar 와 생김새를 맞추되 따로 둔 이유: 그 막대는 GamesQuery 와 gamesHref 에 묶여 있고
// (무료 제외, 한국어, 취향, 세일 칩까지 딸려 있다), 출시 예정은 주소 모양이 다르다(달, 보기 방식, 가까운 날짜부터 정렬).
// 한 막대에 두 주소 규칙을 실으면 분기가 막대 곳곳에 흩어진다.
//
// 누른 순간 먼저 바뀐다(AGENTS 6장): 드롭다운과 칩은 고른 값을 제 상태로 먼저 그리고, 이동은 화면의 NavPendingScope 에 맡겨
// 결과 자리(PendingRegion)가 흐려진다. 서버가 새 값으로 다시 그리면 그 값을 따른다.
import { cn } from "@/lib/cn";
import { useEffect, useRef, useState } from "react";
import { SearchIcon } from "@/components/ui/icons";
import { NavChip, useNavPendingGo } from "@/components/ui/nav-pending";
import { Select, type SelectOption } from "@/components/ui/select";
import {
  FILTER_CHIP_ROW_CLASS,
  FILTER_PANEL_CLASS,
  FILTER_RESET_CLASS,
  FILTER_RESET_IDLE,
  FILTER_SELECT_CLASS,
  LIST_PLATFORM_CHOICES,
  LIST_SEARCH_DEBOUNCE_MS,
} from "@/components/game-filters/constants";
import { joinPlatformValues, parsePlatformValues } from "@/lib/games-query";
import { GAMES_FILTER_MESSAGES as M } from "@/lib/games/messages";
import { hasUpcomingFilter, upcomingHref, UPCOMING_SORT_LABEL, UPCOMING_SORTS, type UpcomingFilter, type UpcomingPlace } from "@/lib/games/upcoming";
import { PLATFORM_VALUE_ORDER } from "@/lib/platform";

const ALL = "__all__";

export function UpcomingFilterBar({
  filter: serverFilter,
  place,
  genres,
  topGenres,
}: {
  filter: UpcomingFilter;
  /** 조건을 바꿔도 지키는 자리(보기 방식, 달). 쪽은 첫 쪽으로 돌아간다 — 조건이 바뀌면 옛 쪽 번호는 뜻이 없다 */
  place: UpcomingPlace;
  genres: string[];
  topGenres: string[];
}) {
  const scopeGo = useNavPendingGo();
  // 고른 값을 먼저 그린다. 서버가 다른 값을 주면(뒤로 가기, 초기화) 그쪽을 따른다 — effect 가 아니라 렌더에서 맞춘다
  const [filter, setFilter] = useState(serverFilter);
  const [synced, setSynced] = useState(serverFilter);
  if (JSON.stringify(serverFilter) !== JSON.stringify(synced)) {
    setSynced(serverFilter);
    setFilter(serverFilter);
  }
  const keep: UpcomingPlace = { all: place.all, month: place.month };
  const href = (patch: Partial<UpcomingFilter>) => upcomingHref(keep, { ...filter, ...patch });
  const go = (patch: Partial<UpcomingFilter>) => {
    const next = { ...filter, ...patch };
    setFilter(next);
    const h = upcomingHref(keep, next);
    if (scopeGo) scopeGo(h);
    else window.location.assign(h);
  };

  // 목록 안 검색 — 칠 때마다 가지 않고 잠깐 멈추면 간다(game-filters/bar 와 같은 이유). 한글 조합 중에는 가지 않는다
  const [text, setText] = useState(filter.q ?? "");
  const [syncedQ, setSyncedQ] = useState(serverFilter.q ?? "");
  if ((serverFilter.q ?? "") !== syncedQ) {
    setSyncedQ(serverFilter.q ?? "");
    setText(serverFilter.q ?? "");
  }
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

  // 드롭다운은 값만 넘긴다 — 이동은 go 가 맡아 막대가 먼저 바뀐다
  const pick = (key: keyof UpcomingFilter) => (h: string) => {
    const v = new URL(h, window.location.origin).searchParams.get(key) ?? undefined;
    go({ [key]: v });
  };

  const genreOptions: SelectOption[] = [
    { value: ALL, label: M.allGenres, href: href({ genre: undefined }) },
    ...genres.map((g) => ({ value: g, label: g, href: href({ genre: g }) })),
  ];
  const platformNow = joinPlatformValues(parsePlatformValues(filter.platform), PLATFORM_VALUE_ORDER) ?? "";
  const platformOptions: SelectOption[] = [
    { value: ALL, label: M.allPlatforms, href: href({ platform: undefined }) },
    ...LIST_PLATFORM_CHOICES.map((c) => {
      const value = joinPlatformValues([...c.values], PLATFORM_VALUE_ORDER) ?? "";
      return { value, label: c.label, href: href({ platform: value }) };
    }),
  ];
  const sortNow = filter.sort ?? UPCOMING_SORTS[0];
  const sortOptions: SelectOption[] = UPCOMING_SORTS.map((s) => ({ value: s, label: UPCOMING_SORT_LABEL[s], href: href({ sort: s }) }));

  return (
    <div className="flex flex-col gap-3">
      {/* 막대 모양은 전체 게임과 같다(game-filters/constants 의 FILTER_*). 좁은 화면에서 목록 안 검색칸을 걷는 것도 같은 판단이다(2026-11-20) —
          그 폭에는 머리띠 검색칸이 서 있고, 칸 둘이 위아래로 붙어 같은 일로 읽혔다. 걸린 검색어는 초기화로 풀린다 */}
      <div role="search" className={FILTER_PANEL_CLASS}>
        <label className="hidden h-9 min-w-0 flex-[1_1_100%] items-center sm:flex gap-2 rounded-[var(--radius-sm)] bg-bg px-2.5 focus-within:shadow-[0_0_0_1px_var(--acc),0_0_0_4px_var(--acc-glow)] lg:flex-[1_1_260px]">
          <SearchIcon size={16} className="shrink-0 text-dim" />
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
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-dim"
          />
        </label>
        <Select hideLabel label={M.genreLabel} value={filter.genre ?? ALL} options={genreOptions} scroll={false} onNavigate={pick("genre")} size="bar" className={`${FILTER_SELECT_CLASS} lg:w-[180px]`} />
        <Select hideLabel label={M.platformLabel} value={platformNow || ALL} options={platformOptions} scroll={false} onNavigate={pick("platform")} size="bar" className={`${FILTER_SELECT_CLASS} lg:w-[180px]`} />
        {/* 정렬은 좁은 화면에서 숨긴다(2026-11-20 사용자 "선택할 게 많고 복잡해") — 출시일순이 기본이고 그 폭의 필터는 장르, 플랫폼 둘이다.
            주소에 정렬이 걸려 있으면 그대로 세워 걸린 조건으로 보이게 둔다(초기화도 그때 선다) */}
        <Select hideLabel label={M.sortLabel} value={sortNow} options={sortOptions} scroll={false} onNavigate={pick("sort")} size="bar" className={cn(FILTER_SELECT_CLASS, "lg:w-[150px]", !filter.sort && "max-sm:hidden")} />
        <span className={hasUpcomingFilter(filter) ? "contents" : FILTER_RESET_IDLE} aria-hidden={hasUpcomingFilter(filter) ? undefined : true}>
          <button
            type="button"
            tabIndex={hasUpcomingFilter(filter) ? undefined : -1}
            onClick={() => {
              setText("");
              go({ q: undefined, genre: undefined, platform: undefined, sort: undefined });
            }}
            className={FILTER_RESET_CLASS}
          >
            {M.reset}
          </button>
        </span>
      </div>

      {/* 좁은 화면에서는 숨긴다(2026-11-20 사용자 "모바일에서는 요즘 많이 찾는 장르는 숨기자"). 장르 드롭다운이 같은 일을 한다 */}
      {topGenres.length > 0 && (
        <div className={cn(FILTER_CHIP_ROW_CLASS, "max-sm:hidden")}>
          <span className="mr-1 whitespace-nowrap text-[13px] text-dim">{M.topGenres}</span>
          {topGenres.map((g) => (
            <NavChip key={g} group="upcoming-genre" href={href({ genre: filter.genre === g ? undefined : g })} active={filter.genre === g} outline compact>
              {g}
            </NavChip>
          ))}
        </div>
      )}
    </div>
  );
}
