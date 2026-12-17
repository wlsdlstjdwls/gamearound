"use client";
// 헤더 검색창 아래 펼치는 자동완성 목록(기획서 v2.0 4.3, 6.1 "전역 검색"). 입력칸과 키보드는 search-box 가 맡고,
// 여기는 "무엇을 받아 어떻게 보여 주나" 만 맡는다 — 검색창 파일이 300줄을 넘지 않게 뗐다.
//
// 받는 시점: 입력을 멈추고 SUGGEST_DEBOUNCE_MS 뒤. 늦게 온 옛 응답이 새 글자의 목록을 덮지 않게 AbortController 로 앞 요청을 끊는다.
import { useEffect, useMemo, useState } from "react";
import { FadeImage } from "@/components/ui/fade-image";
import { Clamp } from "@/components/ui/tooltip";
import { isOptimizableImage } from "@/lib/image-hosts";
import { cn } from "@/lib/cn";
import { gamePath, ROUTES } from "@/lib/routes";
import { Spinner } from "@/components/ui/loader";
import { companyHref, genreHref, SUGGEST_DEBOUNCE_MS, SUGGEST_MESSAGES as M, SUGGEST_MIN_CHARS } from "@/lib/search/suggest";
import { RECENT_SEARCH_MESSAGES as R } from "@/lib/search/recent";
import { ClockIcon, XIcon } from "@/components/ui/icons";
import { normalizeForSearch } from "@/lib/slug";
import type { SuggestResult } from "@/server/services/games/suggest";

export type SuggestOption = { id: string; href: string; label: string; sub?: string; coverUrl?: string | null; group: keyof typeof GROUP_LABEL | "all" };

const GROUP_LABEL = { games: M.games, genres: M.genres, companies: M.companies, recent: R.title } as const;

/** 최근 검색어를 같은 목록 꼴로 편다(2026-12-17 시안 9번) — 키보드 훑기, 고르기를 자동완성과 한 벌로 쓴다 */
export function recentOptions(terms: readonly string[], target: string): SuggestOption[] {
  return terms.map((t) => ({ id: `r-${t}`, href: `${target}?q=${encodeURIComponent(t)}`, label: t, group: "recent" as const }));
}

/** 첫 답을 기다리는 동안 펼 빈 답 — "전체 결과 보기" 줄만 남는다 */
const NO_RESULT: SuggestResult = { games: [], genres: [], companies: [] };

/** 받은 결과를 키보드로 훑을 한 줄짜리 목록으로 편다. 맨 끝에 "전체 결과 보기" 를 붙인다 — 엔터와 같은 곳이다 */
export function flattenSuggest(r: SuggestResult, q: string): SuggestOption[] {
  const opts: SuggestOption[] = [
    ...r.games.map((g) => ({ id: `g-${g.slug}`, href: gamePath(g.slug), label: g.title, sub: g.subtitle ?? undefined, coverUrl: g.coverUrl, group: "games" as const })),
    ...r.genres.map((g) => ({ id: `ge-${g.name}`, href: genreHref(g.name), label: g.name, sub: M.genreCount(g.count), group: "genres" as const })),
    ...r.companies.map((c) => ({ id: `c-${c.slug}`, href: companyHref(c.slug), label: c.name, group: "companies" as const })),
  ];
  opts.push({ id: "all", href: `${ROUTES.search}?q=${encodeURIComponent(q)}`, label: M.seeAll(q), group: "all" });
  return opts;
}

/**
 * 받기만 하는 갈래 — 입력값을 받아 자동완성 응답을 그대로 돌려준다. 두 글자 미만이면 묻지 않고 null.
 * 헤더 검색창(아래 useSuggest)과 글쓰기의 관련 게임 칸(community/game-picker)이 같이 쓴다 — 늦게 온 응답 끊기, 기다리기 규칙이 한 벌이어야
 * 두 칸이 같은 글자에 같은 박자로 답한다.
 */
export function useSuggestResult(query: string): SuggestResult | null {
  return useSuggestState(query).result;
}

/** 받은 답과 그 답이 지금 글자의 답인지(fresh). 직전 답을 들고 있는 동안은 fresh 가 false 다 */
function useSuggestState(query: string): { result: SuggestResult | null; fresh: boolean; enabled: boolean } {
  const q = query.trim();
  const enabled = normalizeForSearch(q).length >= SUGGEST_MIN_CHARS;
  const [state, setState] = useState<{ q: string; result: SuggestResult } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((res) => (res.ok ? (res.json() as Promise<SuggestResult>) : null))
        .then((result) => result && setState({ q, result }))
        .catch(() => {
          // 끊긴 요청, 망 오류 — 자동완성은 덤이라 조용히 넘긴다. 엔터로 가는 검색은 그대로 산다
        });
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q, enabled]);

  // 지금 글자에 대한 답이 올 때까지는 직전 답을 그대로 둔다 — 타자마다 목록이 비었다 찼다 하면 깜빡인다
  if (!enabled || !state) return { result: null, fresh: false, enabled };
  return { result: state.result, fresh: state.q === q, enabled };
}

/** 입력값을 받아 후보를 돌려준다. 두 글자 미만이면 묻지 않고 null(목록을 닫는다) */
export function useSuggest(query: string): { options: SuggestOption[] | null; empty: boolean; loading: boolean } {
  const q = query.trim();
  const { result: r, fresh, enabled } = useSuggestState(query);
  return useMemo(() => {
    // 첫 답이 오기 전에도 목록을 연다(2026-12-15 사용자 "목록 나오는게 조금 느리다") — 기다림 동그라미와 "전체 결과 보기" 줄만 둔다.
    // 전에는 답이 올 때까지 아무것도 안 떠서 친 글자가 먹혔는지 알 수 없었다
    if (!r) return enabled ? { options: flattenSuggest(NO_RESULT, q), empty: false, loading: true } : { options: null, empty: false, loading: false };
    // "결과가 없어요" 는 지금 글자의 답일 때만 말한다. 직전 글자의 빈 답을 들고 있는 동안 띄우면
    // 없다고 했다가 곧 결과가 뜨는 깜빡임이 됐다(2026-12-15 사용자). 그동안은 "전체 결과 보기" 줄만 둔다
    const empty = fresh && r.games.length + r.genres.length + r.companies.length === 0;
    return { options: flattenSuggest(r, q), empty, loading: !fresh };
  }, [r, q, fresh, enabled]);
}

export function SuggestPanel({
  id,
  options,
  empty,
  loading = false,
  active,
  onPick,
  onHover,
  onRemove,
  onClear,
}: {
  id: string;
  options: SuggestOption[];
  empty: boolean;
  /** 지금 글자의 답을 기다리는 중 — 목록 위에 동그라미만 둔다(좁은 자리라 문구 없이, ui/loader) */
  loading?: boolean;
  active: number;
  onPick: (o: SuggestOption) => void;
  onHover: (i: number) => void;
  /** 최근 검색어 줄의 ✕ 와 "전체 지우기". 최근 검색어를 펼칠 때만 넘긴다 */
  onRemove?: (o: SuggestOption) => void;
  onClear?: () => void;
}) {
  return (
    // 640 아래에서는 머리띠 폭을 다 쓴다(좌우 12px) — 검색칸이 static 이라 기준이 머리띠다(search-box 의 FORM_CLASS 주석)
    <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[var(--radius-md)] bg-surface shadow-3 ring-1 ring-line max-sm:inset-x-3 max-sm:top-[calc(100%+4px)]">
      {loading && (
        <div aria-busy className="flex justify-center px-4 pt-3">
          <Spinner />
        </div>
      )}
      {empty && <p className="px-4 pt-3 text-[13px] text-dim">{M.empty}</p>}
      <ul id={id} role="listbox" aria-label={M.listLabel} className="max-h-[min(70vh,480px)] overflow-y-auto py-1.5">
        {options.map((o, i) => {
          const head = i === 0 || options[i - 1].group !== o.group;
          return (
            <li key={o.id} role="presentation">
              {head && o.group !== "all" && (
                <p className="flex items-center justify-between px-4 pb-1 pt-2 text-[11.5px] font-semibold text-dim">
                  {GROUP_LABEL[o.group]}
                  {o.group === "recent" && onClear && (
                    // 글자형 단추는 평소에도 밑줄(전역 지시). mousedown 에서 막아 입력칸 포커스를 지킨다 — 잃으면 목록이 닫힌다
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onClear} className="relative text-[12px] font-semibold text-mut underline underline-offset-[3px] after:absolute after:-inset-x-2 after:-inset-y-3 after:content-[''] hover:text-ink">
                      {R.clear}
                    </button>
                  )}
                </p>
              )}
              <div
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                // mousedown 에서 고른다 — click 까지 기다리면 그 사이 입력칸이 포커스를 잃어 목록이 먼저 닫힌다
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPick(o);
                }}
                onMouseEnter={() => onHover(i)}
                className={cn(
                  "mx-1.5 flex min-h-[var(--touch-target)] cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1 text-[14px]",
                  o.group === "all" && "mt-1 border-t border-line-soft font-semibold text-acc",
                  i === active ? "bg-surface-2 text-ink" : o.group === "all" ? "" : "text-ink-2",
                )}
              >
                {o.group === "recent" && <ClockIcon size={15} className="shrink-0 text-dim" />}
                {o.group === "games" && (
                  <span className="relative h-8 w-[60px] shrink-0 overflow-hidden rounded-[var(--radius-inset)] bg-surface-3">
                    {o.coverUrl && <FadeImage src={o.coverUrl} alt="" fill sizes="60px" unoptimized={!isOptimizableImage(o.coverUrl)} className="object-cover" />}
                  </span>
                )}
                <span className="flex min-w-0 flex-1 flex-col">
                  {/* 제목은 두 줄까지(긴 부제, 에디션 이름이 한 줄에서 잘렸다). 그래도 잘리면 올렸을 때 전체를 띄운다 */}
                  <Clamp lines={2} className="break-words">{o.label}</Clamp>
                  {o.sub && <span className="truncate text-[12px] text-dim">{o.sub}</span>}
                </span>
                {o.group === "recent" && onRemove && (
                  // 줄 고르기(onMouseDown)로 번지지 않게 막는다. 그림은 24px, 닿는 범위는 덧면으로 44px
                  <button
                    type="button"
                    aria-label={R.remove(o.label)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onRemove(o);
                    }}
                    className="relative flex size-6 shrink-0 items-center justify-center rounded-md text-dim after:absolute after:-inset-2.5 after:content-[''] hover:bg-surface-3 hover:text-ink"
                  >
                    <XIcon size={13} />
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
