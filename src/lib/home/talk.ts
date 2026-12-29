// 홈 "이야기 화면" 히어로(2026-12-29 시안 2안)의 계약, 수치, 순수 계산.
//
// 화면은 인디 게임 셋을 차례로 돌며 그 게임에 달린 실제 의견을 하나씩 세운다. 쓴 사람의 이름과 프로필도 같이 싣는다 —
// 처음에는 뺐는데 얼굴 없는 말풍선은 대화로 안 읽혔다(2026-12-29 사용자 "프로필에는 이미지나 이런 것도 없고").
//
// 버전 고르기(기존 화면, 새 화면)는 비교하는 동안만 두는 임시 장치다. 걷는 순서는 components/home/version-switch 머리말에 있다.

import type { AvatarDto } from "@/lib/crew/avatar";

/** 돌려 보는 게임 수(많아야 이만큼). 넓은 화면에서 목록 칸에 판 높이를 안 늘리고 들어가는 줄 수다.
 * 셋일 때 목록 아래가 비어 보였다(2026-12-29 사용자 "칸 비워져 있는데 4~5개 정도로") */
export const HOME_TALK_GAMES = 4;
/** 이만큼은 모여야 이야기 홈을 세운다. 그보다 적으면 목록이 휑해서 검색 홈만 낸다 */
export const HOME_TALK_GAMES_MIN = 3;
/** 게임 하나에 세우는 의견 수. 말풍선 칸 높이가 이 수로 잡혀 있다 */
export const HOME_TALK_COMMENTS = 4;
/** 의견 하나가 올라오고 다음 의견까지(ms). 1600 은 느리고 700 은 너무 빠르다고 했다(2026-12-29 사용자) — 그 사이로 잡는다 */
export const HOME_TALK_STEP_MS = 1150;
/** 그 게임의 의견이 다 선 뒤 다음 게임으로 넘어가기까지(ms) */
export const HOME_TALK_HOLD_MS = 2600;
/** 멈췄다 다시 갈 때 적어도 이만큼은 기다린다(ms). 남은 시간이 0 이면 마우스를 떼자마자 툭 넘어간다 */
export const HOME_TALK_RESUME_MIN_MS = 400;
/** 의견이 써지는 빠르기: 한 글자에 걸리는 시간(ms). 사람이 치는 것보다 빠르게 — 읽는 흐름을 막지 않을 만큼 */
export const HOME_TALK_TYPE_CHAR_MS = 32;
/** 긴 의견도 이 안에 다 써진다(ms). 다음 의견이 서기(HOME_TALK_STEP_MS) 전에 끝나야 한다 */
export const HOME_TALK_TYPE_MAX_MS = 750;

/** 써지기 시작한 지 elapsedMs 가 지났을 때 보일 글자 수. 긴 글은 빠르기를 올려 HOME_TALK_TYPE_MAX_MS 안에 끝낸다 */
export function typedCount(elapsedMs: number, length: number): number {
  if (length <= 0) return 0;
  const total = Math.min(length * HOME_TALK_TYPE_CHAR_MS, HOME_TALK_TYPE_MAX_MS);
  if (elapsedMs >= total) return length;
  return Math.max(0, Math.floor((elapsedMs / total) * length));
}

/** 말풍선 한 줄에 싣는 글자 수. 넘으면 말줄임으로 끊는다(휴대폰 폭에서 한 줄에 드는 양) */
export const HOME_TALK_LINE_MAX = 60;

/** 쓴 사람의 이름과 프로필 원(사진, 도감 캐릭터, 없으면 이름 첫 글자)을 같이 싣는다 — 게시판 댓글 줄과 같은 값이다(lib/crew/avatar) */
export type HomeTalkComment = { id: string; body: string; authorName: string; avatar: AvatarDto };

export type HomeTalkGame = {
  slug: string;
  title: string;
  tagline: string;
  developerName: string;
  coverUrl: string;
  /** 오래된 것부터. 적어도 하나는 있다 */
  comments: HomeTalkComment[];
};

/** 줄바꿈과 겹친 공백을 한 칸으로 접고 길면 끊는다 — 말풍선은 한 줄이다 */
export function talkLine(body: string, max = HOME_TALK_LINE_MAX): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat;
}

export type TalkStep = { game: number; shown: number };

/**
 * 다음 장면. 의견이 남았으면 하나 더 세우고, 다 섰으면 다음 게임의 첫 의견으로 간다.
 * counts 는 게임별 의견 수다. 비어 있으면 그대로 둔다
 */
export function nextTalkStep(step: TalkStep, counts: readonly number[]): TalkStep {
  if (counts.length === 0) return step;
  const total = counts[step.game] ?? 0;
  if (step.shown < total) return { game: step.game, shown: step.shown + 1 };
  const game = (step.game + 1) % counts.length;
  // 의견이 없는 게임은 0 에서 머문다(빈 대화 자리)
  return { game, shown: Math.min(1, counts[game] ?? 0) };
}

/** 움직임 줄이기 설정에서의 다음 장면 — 의견을 하나씩 세우지 않고 다음 게임의 의견을 한꺼번에 세운다 */
export function nextTalkGame(step: TalkStep, counts: readonly number[]): TalkStep {
  if (counts.length === 0) return step;
  const game = (step.game + 1) % counts.length;
  return { game, shown: counts[game] ?? 0 };
}

/** 움직임 줄이기 설정에서 한 게임을 세워 두는 시간(ms). 의견 넷을 한 번에 읽을 시간이다 */
export const HOME_TALK_STILL_MS = 8000;

/** 지금 장면에서 다음 장면까지 기다릴 시간 */
export function talkDelay(step: TalkStep, counts: readonly number[]): number {
  return step.shown < (counts[step.game] ?? 0) ? HOME_TALK_STEP_MS : HOME_TALK_HOLD_MS;
}

export type HomeVersion = "new" | "old";
/** 고른 버전을 브라우저에 적어 두는 이름. 주소로 두지 않는 이유: 홈이 정적 판이라 searchParams 를 읽으면 캐시가 풀린다 */
export const HOME_VERSION_KEY = "home-version";
/** 처음 온 사람이 보는 쪽 */
export const HOME_VERSION_DEFAULT: HomeVersion = "new";

export function readHomeVersion(raw: string | null | undefined): HomeVersion {
  return raw === "old" || raw === "new" ? raw : HOME_VERSION_DEFAULT;
}
