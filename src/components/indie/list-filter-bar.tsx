"use client";
// 인디 게임 목록의 필터 막대(2026-12-31 사용자 "검색창은 너무 작고 여긴 필터 기능도 없네").
// 전체 게임, 출시 예정 화면의 막대(game-filters/bar, upcoming-filter-bar)와 같은 모양, 같은 부품이다: 폭을 다 쓰는 검색 한 줄,
// 그 아래 왼쪽에 장르와 플랫폼(여러 개 고르기)과 초기화, 오른쪽 끝에 결과 수와 글자형 정렬. 화면마다 막대가 다르면 같은 서비스로 안 읽힌다.
// 그 막대들을 그대로 쓰지 않는 이유: 조건의 모양이 다르다(인디 글의 장르, 플랫폼은 게임 표가 아니라 lib/indie/constants 의 값이다).
// 전에는 목록 머리 오른쪽에 260px 검색칸과 검색 단추만 있었다. 2026-11-16 에 걷은 개발 단계 칩, 검색 범위 드롭다운은 되살리지 않는다.
// 고른 값은 누른 순간 먼저 그리고(AGENTS 6장) 목록은 흐려졌다가 따라온다(ui/nav-pending 의 PendingRegion).
// 좁은 화면(650 이하)은 검색 줄을 걷는다 — 그 폭에서는 머리띠 검색칸이 이 목록을 찾는다(components/search-box 의 useIndieMode).
import { useEffect, useRef, useState } from "react";
import { FILTER_RESET_CLASS, LIST_SEARCH_DEBOUNCE_MS } from "@/components/game-filters/constants";
import { SearchIcon } from "@/components/ui/icons";
import { useNavPendingGo } from "@/components/ui/nav-pending";
import { SEARCH_FIELD_CLASS, SEARCH_ICON_SIZE, SEARCH_INPUT_CLASS } from "@/components/ui/search-field";
import { MultiSelect, Select, type MultiSelectOption, type SelectOption } from "@/components/ui/select";
import { GAMES_FILTER_MESSAGES as G } from "@/lib/games/messages";
import { INDIE_GENRES, INDIE_PLATFORMS } from "@/lib/indie/constants";
import { INDIE_GENRE_LABEL, INDIE_MESSAGES as M, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";
import { hasIndieListFilter, indieListHref, INDIE_SORTS, readIndieListFilter, type IndieListFilter } from "@/lib/indie/query";

/** 고르는 칸(장르, 플랫폼)의 폭 — 게임 목록 막대의 PICK_CLASS 와 같은 값 */
const PICK_CLASS = "min-w-0 max-w-[38%] sm:max-w-[260px]";

const toggle = <T,>(list: readonly T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function IndieListFilterBar({ filter: serverFilter, total }: { filter: IndieListFilter; total: number }) {
  const scopeGo = useNavPendingGo();
  // 고른 값을 먼저 그린다. 서버가 다른 값을 주면(뒤로 가기, 초기화) 그쪽을 따른다 — effect 가 아니라 렌더에서 맞춘다
  const [filter, setFilter] = useState(serverFilter);
  const [synced, setSynced] = useState(serverFilter);
  if (JSON.stringify(serverFilter) !== JSON.stringify(synced)) {
    setSynced(serverFilter);
    setFilter(serverFilter);
  }
  // 조건이 바뀌면 첫 쪽으로 돌아간다 — 옛 쪽 번호는 뜻이 없다
  const href = (patch: Partial<IndieListFilter>) => indieListHref({ ...filter, ...patch });
  const go = (patch: Partial<IndieListFilter>) => {
    const next = { ...filter, ...patch };
    setFilter(next);
    const h = indieListHref(next);
    if (scopeGo) scopeGo(h);
    else window.location.assign(h);
  };
  /** 셀렉트가 넘기는 주소에서 조건을 다시 읽어 간다 — 서버와 같은 읽기 함수라 한 번 바뀌었다 되돌아가지 않는다 */
  const goHref = (h: string) => {
    const sp = new URL(h, window.location.origin).searchParams;
    go(readIndieListFilter({ q: sp.get("q"), genre: sp.get("genre"), platform: sp.get("platform"), sort: sp.get("sort") }));
  };

  const [text, setText] = useState(filter.q);
  const [syncedQ, setSyncedQ] = useState(serverFilter.q);
  if (serverFilter.q !== syncedQ) {
    setSyncedQ(serverFilter.q);
    setText(serverFilter.q);
  }
  // 한글 조합 중에는 보내지 않는다 — 자모가 붙는 동안 주소가 바뀌면 조합이 끊긴다
  const composing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submit = (v: string) => {
    if (timer.current) clearTimeout(timer.current);
    const q = v.trim();
    if (q === filter.q) return;
    go({ q });
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const onType = (v: string) => {
    setText(v);
    if (composing.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => submit(v), LIST_SEARCH_DEBOUNCE_MS);
  };

  const genreOptions: MultiSelectOption[] = INDIE_GENRES.map((g) => ({ value: g, label: INDIE_GENRE_LABEL[g], checked: filter.genres.includes(g), href: href({ genres: toggle(filter.genres, g) }) }));
  const platformOptions: MultiSelectOption[] = INDIE_PLATFORMS.map((p) => ({ value: p, label: INDIE_PLATFORM_LABEL[p], checked: filter.platforms.includes(p), href: href({ platforms: toggle(filter.platforms, p) }) }));
  // 칸 글자: 안 고름은 칸 이름, 고르면 고른 이름을 쉼표로 다 적는다(게임 목록 막대와 같다)
  const summary = (options: MultiSelectOption[], empty: string) => options.filter((o) => o.checked).map((o) => o.label).join(", ") || empty;
  const sortOptions: SelectOption[] = INDIE_SORTS.map((s) => ({ value: s, label: M.sortLabel[s], href: href({ sort: s }) }));

  return (
    <div role="search" className="flex flex-col gap-3">
      <label className={`${SEARCH_FIELD_CLASS} max-tab:hidden`}>
        <SearchIcon size={SEARCH_ICON_SIZE} className="shrink-0 text-dim" />
        <span className="sr-only">{M.searchLabel}</span>
        <input
          type="search"
          value={text}
          placeholder={M.searchPlaceholder}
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
        <MultiSelect label={G.genreLabel} display={summary(genreOptions, G.genreLabel)} picked={filter.genres.length > 0} options={genreOptions} clear={{ label: G.allGenres, href: href({ genres: [] }) }} onNavigate={goHref} className={PICK_CLASS} />
        <MultiSelect label={G.platformLabel} display={summary(platformOptions, G.platformLabel)} picked={filter.platforms.length > 0} options={platformOptions} clear={{ label: G.allPlatforms, href: href({ platforms: [] }) }} onNavigate={goHref} className={PICK_CLASS} />
        {/* 초기화는 풀 것이 있을 때만 선다 — 오른쪽 묶음이 ml-auto 라 서도 아무것도 밀리지 않는다 */}
        {hasIndieListFilter(filter) && (
          <button
            type="button"
            onClick={() => {
              setText("");
              go({ q: "", genres: [], platforms: [] });
            }}
            className={FILTER_RESET_CLASS}
          >
            {G.reset}
          </button>
        )}
        <span className="ml-auto flex items-center gap-3">
          {/* 결과 수는 전체 게임 화면과 같은 글자다("N개 결과", 15px 굵게) */}
          <span className="flex h-9 items-center whitespace-nowrap text-[15px] font-extrabold tabular-nums text-ink">{G.resultCount(total)}</span>
          <Select hideLabel label={G.sortLabel} value={filter.sort} options={sortOptions} scroll={false} onNavigate={goHref} size="bar" look="text" className="shrink-0" />
        </span>
      </div>
    </div>
  );
}
