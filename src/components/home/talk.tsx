"use client";
// 홈 "이야기 화면" 히어로(2026-12-29 시안 2안) — 왼쪽에 인디 게임 셋, 오른쪽에 고른 게임의 대화.
//
// 게임 카드가 왼쪽에 서고 그 옆(좁은 화면은 아래)으로 실제 의견이 하나씩 올라온다.
// 카드 위에 두던 "보낸 사람" 줄(작은 커버, 이름, 만든 곳)은 걷었다 — 카드가 같은 것을 말한다(2026-12-29 사용자 "이것도 필요 없이 왼쪽엔 그냥 게임").
// 다 서면 다음 게임으로 넘어간다. 대화 자리에 마우스를 올리거나 키보드 초점이 있으면 멈춘다 — 읽는 중에 넘어가면 안 된다.
// 움직임 줄이기 설정에서는 의견을 하나씩 올리지 않고 게임만 천천히 넘긴다.
//
// 시간으로 바꾸는 것은 "어느 게임, 몇 번째 의견까지" 라는 상태뿐이다. 올라오는 움직임은 CSS(animate-rise, animate-fade-in)가 한다.
// 첫 그림은 첫 게임의 첫 의견 하나다 — 서버가 그린 판과 같다. 나머지는 붙은 뒤 하나씩 올라온다.
//
// 말풍선 앞에는 쓴 사람의 프로필 원과 이름이 선다(게시판 댓글 줄과 같은 CrewAvatar). 빈 회색 네모만 줄지어 세웠더니 투박했다
// (2026-12-29 사용자 "댓글도 너무 투박하고", "프로필에는 이미지나 이런 것도 없고"). 말풍선에 포인트 색을 쓰지 않는다 — 방금 것만 파랗게 했다가 걷었다(2026-12-29 사용자 "색상도 다 파란색으로, 굳이").
// 프로필 원은 원래 동그란 것이라 각지게 하지 않는다.
// 모서리는 모두 작게 둔다(2026-12-29 사용자 "컴포넌트들 좀 각지게") — 말풍선, 입력 칸, 단추, 얼굴 자리에 알약이나 동그라미를 쓰지 않는다.
//
// 입력 칸은 진짜 입력이 아니라 그 게임 화면으로 가는 링크다. 홈은 정적 판이라 로그인한 사람을 모르고,
// 의견 쓰기(로그인 확인, 등록, 알림)는 게임 화면의 댓글 칸이 이미 한다 — 같은 일을 홈에 한 벌 더 두지 않는다.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CrewAvatar } from "@/components/crew/crew-avatar";
import { CoverImage } from "@/components/game-card";
import { TypedLine } from "@/components/home/typed-line";
import { ChatIcon, UserIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { HOME_MESSAGES as M } from "@/lib/home/messages";
import { HOME_TALK_RESUME_MIN_MS, HOME_TALK_STILL_MS, nextTalkGame, nextTalkStep, talkDelay, type HomeTalkGame, type TalkStep } from "@/lib/home/talk";
import { indiePath, ROUTES } from "@/lib/routes";

/** 커버 원본 비율(460:215). 게임 카드와 같다 */
const COVER_RATIO = "aspect-[460/215]";
/** 게임 화면의 의견 제목 id(community/post-interactions). 그 파일은 클라이언트 모듈이라 상수를 가져오지 않고 여기 적는다(AGENTS §6) */
const TALK_COMMENTS_ANCHOR = "comments-heading";

export function HomeTalk({ games }: { games: HomeTalkGame[] }) {
  const counts = games.map((g) => g.comments.length);
  // 첫 의견 하나에서 시작해 하나씩 올린다. 다 세운 채로 시작했더니 들어오자마자 대화가 끝나 있었다(2026-12-29 사용자 "접속하면 이미 다 올라와 있는데")
  const [step, setStep] = useState<TalkStep>({ game: 0, shown: Math.min(1, counts[0] ?? 0) });
  const [paused, setPaused] = useState(false);
  /** 다음 장면으로 넘어갈 시각(performance.now 기준). 0 이면 아직 안 잡았다 */
  const due = useRef(0);

  useEffect(() => {
    if (paused) return;
    // 움직임 줄이기 설정에서도 게임은 넘어간다 — 다만 의견을 하나씩 올리지 않고 한꺼번에 세워 오래 둔다
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 다음 장면 시각을 적어 두고 남은 만큼만 기다린다. 멈췄다 갈 때마다 처음부터 다시 세면 마우스가 스칠 때마다 간격이 늘어나
    // 빠르기가 들쭉날쭉해 보였다(2026-12-29 사용자 "속도가 계속 다른가, 렉인가")
    const now = performance.now();
    if (due.current === 0) due.current = now + (still ? HOME_TALK_STILL_MS : talkDelay(step, counts));
    const id = window.setTimeout(
      () => {
        due.current = 0;
        setStep((s) => (still ? nextTalkGame(s, counts) : nextTalkStep(s, counts)));
      },
      Math.max(due.current - now, HOME_TALK_RESUME_MIN_MS),
    );
    return () => window.clearTimeout(id);
    // counts 는 games 에서 나온 값이라 games 가 같으면 같다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, paused, games]);

  const game = games[step.game];
  if (!game) return null;
  const shown = game.comments.slice(0, step.shown);

  return (
    <section
      aria-labelledby="home-talk-heading"
      className="enter-item grid overflow-hidden rounded-[var(--radius-panel)] bg-surface shadow-2 sm:grid-cols-[320px_minmax(0,1fr)]"
    >
      <div className="flex flex-col gap-2 border-b border-line p-3 sm:border-b-0 sm:border-r sm:py-4">
        <div className="flex items-center justify-between gap-3 px-1 sm:px-2 sm:pb-1">
          <h2 id="home-talk-heading" className="text-[17px] font-bold tracking-[-0.02em] text-ink">
            {M.talkTitle}
          </h2>
          <Link href={ROUTES.indie} className="tap text-[12.5px] font-medium text-mut underline decoration-line-strong underline-offset-[3px] hover:text-acc hover:decoration-acc">
            {M.talkSeeAll}
          </Link>
        </div>
        <ul aria-label={M.talkListLabel} className="flex gap-2 sm:flex-col sm:gap-1">
          {games.map((g, i) => {
            const on = i === step.game;
            // 고른 게임도 첫 의견부터 하나씩 올린다. 바로 다 세웠더니 저절로 넘어올 때와 달라 "이미 끝난 대화" 로 보였다(2026-12-29 사용자 제보)
            return (
              <li key={g.slug} className="min-w-0 flex-1 sm:flex-none">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    due.current = 0;
                    setStep({ game: i, shown: Math.min(1, counts[i] ?? 0) });
                  }}
                  className={cn(
                    "press flex w-full items-center gap-3 rounded-[var(--radius-sm)] p-1.5 text-left transition-opacity duration-[var(--duration-base)] sm:p-2.5",
                    on ? "ring-2 ring-ink" : "opacity-60 hover:opacity-100",
                  )}
                >
                  <span className={cn("relative block w-full shrink-0 overflow-hidden rounded-[var(--radius-cover)] bg-surface-2 sm:w-24", COVER_RATIO)}>
                    <CoverImage src={g.coverUrl} alt="" sizes="(max-width: 640px) 33vw, 96px" priority={i === 0} />
                  </span>
                  <span className="hidden min-w-0 flex-col gap-0.5 sm:flex">
                    <span className="truncate text-[15px] font-bold tracking-[-0.02em] text-ink">{g.title}</span>
                    <span className="truncate text-[13px] text-dim">{g.comments[g.comments.length - 1]?.body ?? M.talkEmpty}</span>
                  </span>
                  <span className="sr-only sm:hidden">{g.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex min-w-0 flex-col">
        {/* 멈춤은 대화 자리에서만 건다. 판 전체에 걸었더니 마우스가 판 위에만 있어도, 게임을 한 번 누르기만 해도(초점이 남아) 영영 멈췄다(2026-12-29 사용자 제보).
            초점은 키보드로 온 것만 센다 — 마우스로 누른 뒤 남은 초점은 읽는 중이라는 뜻이 아니다 */}
        <div
          className="flex flex-1 flex-col gap-3 bg-bg px-3.5 pb-3 pt-4 sm:px-7 sm:pb-4 sm:pt-6"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={(e) => e.target.matches(":focus-visible") && setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          {/* 넓은 화면에서는 카드 왼쪽, 의견 오른쪽으로 나란히 둔다. 위아래로 쌓았더니 판이 길고 오른쪽이 텅 비었다(2026-12-29 사용자 "공백이 넘 많고, 높이가 너무 긴 듯") */}
          <div className="grid gap-3 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-6">
          {/* 세 게임의 머리와 카드를 한 자리에 겹쳐 두고 투명도로 갈아 끼운다. 새로 세워 넣었더니 툭 바뀌었다(2026-12-29 사용자 "틱 전환") —
              겹쳐 두면 앞 게임이 빠지는 동안 다음 게임이 들어온다. 안 보이는 쪽은 inert 로 초점과 낭독에서 뺀다 */}
          <div className="grid">
            {games.map((g, i) => {
              const on = i === step.game;
              return (
                <div key={g.slug} inert={!on} className={cn("col-start-1 row-start-1 flex min-w-0 flex-col gap-3 transition-opacity duration-[var(--duration-slow)] ease-[var(--ease-standard)]", on ? "opacity-100" : "opacity-0")}>
                  <Link href={indiePath(g.slug)} className="block overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-hair">
                    <span className={cn("relative block bg-surface-2", COVER_RATIO)}>
                      <CoverImage src={g.coverUrl} alt={g.title} sizes="(max-width: 640px) 80vw, 420px" priority={i === 0} />
                      {/* 차례가 된 커버를 빛이 한 번 스친다(globals.css .talk-glint). on 일 때만 세워 차례가 올 때마다 다시 지나간다 */}
                      {on && <span aria-hidden className="talk-glint absolute inset-0" />}
                    </span>
                    <span className="block px-4 pb-3.5 pt-3">
                      <span className="block truncate text-[19px] font-bold tracking-[-0.03em] text-ink">{g.title}</span>
                      <span className="mt-0.5 block truncate text-[14.5px] text-mut">{g.tagline}</span>
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>
          {/* 줄 높이(54px)와 칸 높이(넷 몫 240px)를 못 박는다. 최소 높이만 잡았더니 넷째 의견이 설 때 칸이 조금 늘어났다(2026-12-29 사용자 제보).
              넓은 화면에서는 왼쪽 카드와 윗선이 같다 */}
          {game.comments.length === 0 ? (
            // 의견이 아직 없는 게임: 같은 높이의 빈 대화 자리에 안내만 둔다. key 로 게임이 바뀔 때마다 새로 들인다
            <div key={game.slug} className="flex h-[240px] animate-fade-in flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-dashed border-line-strong px-4 text-center">
              <p className="text-[15px] font-semibold text-ink-2">{M.talkEmpty}</p>
              <p className="text-[13.5px] text-dim">{M.talkEmptyHint}</p>
            </div>
          ) : (
          <ul aria-label={M.talkOpinions} className="flex h-[240px] flex-col gap-2 overflow-hidden">
            {shown.map((c) => (
              <li key={c.id} className="flex h-[54px] shrink-0 animate-rise items-start gap-2">
                {/* 프로필을 안 정한 사람은 이름 첫 글자 대신 기본 그림(사람 모양)으로 세운다(2026-12-29 사용자 "프로필 이미지 없으면 기본 이미지로") */}
                {c.avatar ? (
                  <CrewAvatar avatar={c.avatar} name={c.authorName} className="mt-0.5 size-[30px] text-[12px]" />
                ) : (
                  <span aria-hidden className="mt-0.5 flex size-[30px] flex-none items-center justify-center rounded-full bg-surface-3 text-dim">
                    <UserIcon size={17} />
                  </span>
                )}
                <span className="flex min-w-0 flex-col items-start gap-0.5">
                  <span className="text-[12px] font-semibold text-dim">{c.authorName}</span>
                  {/* 글은 한 글자씩 써지듯 나타난다(home/typed-line). 빛과 별 반짝임은 넣었다가 걷었다(2026-12-29 사용자) */}
                  <span className="max-w-full truncate rounded-[var(--radius-sm)] bg-surface px-3 py-1.5 text-[14.5px] leading-[1.5] text-ink-2 shadow-hair">
                    <TypedLine text={c.body} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
          )}
          </div>
        </div>
        {/* 누르면 그 게임 화면의 의견 자리로 바로 내려간다(2026-12-29 사용자). comments-heading 은 community/post-interactions 의 의견 제목이다 */}
        <Link href={`${indiePath(game.slug)}#${TALK_COMMENTS_ANCHOR}`} className="group flex items-center gap-2 border-t border-line px-3 py-2.5 sm:px-5 sm:py-3">
          <span className="flex h-11 min-w-0 flex-1 items-center rounded-[var(--radius-sm)] bg-bg px-3 text-[15px] text-dim shadow-hair group-hover:text-mut">
            <span className="truncate">{M.talkAsk(game.title)}</span>
          </span>
          {/* 파란 면은 이 화면에서 검색 단추 하나만 쓴다(2026-12-29 사용자 "파란색 너무 남발"). 테두리만 둔 단추는 심심하고 눈에 안 띈다고 해서
              (같은 날 사용자) 먹색 면에 말풍선 그림을 붙였다 — 파랑을 늘리지 않고 이 판에서 가장 진한 한 점이 된다 */}
          <span className="press flex h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] bg-ink px-4 text-[14.5px] font-semibold text-surface group-hover:bg-ink-2">
            <ChatIcon size={16} />
            {M.talkWrite}
          </span>
        </Link>
      </div>
    </section>
  );
}
