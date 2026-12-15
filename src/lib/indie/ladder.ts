// 성장 사다리 — 입장, 인디 게임, 슈퍼루키, 명예의 전당 네 단계의 순수 규칙(2026-11-30 라운지 고도화 기획안 v0.3).
// 사다리 화면(/lounge/ladder), 라운지 홈의 사다리 한 줄, 인디게임 허브, 내 게임 관리가 같은 표를 읽는다 — 네 곳이 따로 들고 있으면
// 조건 문구가 반드시 한 곳 어긋난다.
//
// 조건은 지금 구현 그대로다(기획안 "현재 승급 정책, 구현 그대로"). 숫자는 lib/indie/fame 의 상수에서 끌어 쓴다 — 점수 식이 바뀌면 이 문구도 따라 바뀐다.
// 문구는 기획안 목업(03_성장사다리) 문장 그대로다(가운뎃점만 쉼표로, 2026-11-30 사용자 "기획서 문구로"). [신규] 혜택(배지, 공유 카드)도 함께 싣는다.
import {
  HOF_COMMENT_WEIGHT,
  HOF_LIKE_WEIGHT,
  HOF_MIN_LIKES,
  HOF_TOP,
  HOF_VIEWS_PER_POINT,
  ROOKIE_COMMENT_WEIGHT,
  ROOKIE_LIKE_WEIGHT,
  ROOKIE_LIMIT,
  ROOKIE_VIEWS_PER_POINT,
  ROOKIE_WINDOW_DAYS,
} from "@/lib/indie/fame";

export const LADDER_STEPS = ["entry", "indie", "rookie", "fame"] as const;
export type LadderStep = (typeof LADDER_STEPS)[number];

export type LadderStepInfo = {
  key: LadderStep;
  name: string;
  /** 단계 카드 한 줄 요약(라운지 홈 사다리 줄, 허브) */
  short: string;
  /** 사다리 화면의 이름 아래 설명 */
  lead: string;
  conditions: readonly string[];
  benefits: readonly string[];
};

export const LADDER: readonly LadderStepInfo[] = [
  {
    key: "entry",
    name: "입장",
    short: "게임 등록 후 승인",
    lead: "등록 신청 후 운영진 승인을 받아요.",
    conditions: ["게임 정보를 4단계 폼으로 등록 신청", "운영진이 승인 또는 반려(반려 사유 안내)"],
    benefits: ["내 게임 관리에서 진행 상태 확인", "반려되면 수정해서 다시 신청"],
  },
  {
    key: "indie",
    name: "인디 게임",
    short: "모든 인디 게임 목록에 노출",
    lead: "승인되면 전체 인디 게임에 노출돼요.",
    conditions: ["승인됨, 숨김 아님, 대표 이미지 1장 이상"],
    benefits: ["전체 인디 게임 목록, 검색 노출", "개발 단계 칩: 개발 중, 데모, 출시", "게임 상세에 플레이하기, 댓글, 소식 받기", "내 게임 통계(30일 조회, 찜, 클릭)"],
  },
  {
    key: "rookie",
    name: "슈퍼루키",
    short: `승인 ${ROOKIE_WINDOW_DAYS}일 안, 점수 상위 ${ROOKIE_LIMIT}개`,
    lead: `승인 후 ${ROOKIE_WINDOW_DAYS}일 안의 신작 중 반응 좋은 ${ROOKIE_LIMIT}개예요.`,
    conditions: [`승인 후 ${ROOKIE_WINDOW_DAYS}일 미만`, `주목도 점수 상위 ${ROOKIE_LIMIT}개(5분마다 자동 계산)`],
    benefits: ["인디 게임 메뉴의 슈퍼루키에 노출(돈으로 살 수 없음)", "카드에 N일 전 등록 표시", "라운지 홈 승급 소식에 소개", "슈퍼루키 배지(스토어, SNS용)"],
  },
  {
    key: "fame",
    name: "명예의 전당",
    short: `월 점수 TOP ${HOF_TOP}, 1위는 역대 선정작`,
    lead: `매달 점수 TOP ${HOF_TOP}, 1위는 역대 선정작에 올라요.`,
    conditions: [`그 달 찜 ${HOF_MIN_LIKES}개 이상`, `월간 점수 상위 ${HOF_TOP}위 안`, "순위는 매달 새로 시작"],
    benefits: [`이번 달 주목작 TOP ${HOF_TOP} 노출(돈으로 살 수 없음)`, "지난달 대비 변화, 다음 순위까지 남은 점수 표시", "매달 1위는 역대 선정작에 누적", "배지, 공유 카드, 프로필 선정 이력"],
  },
];

export function ladderInfo(step: LadderStep): LadderStepInfo {
  return LADDER.find((s) => s.key === step) ?? LADDER[0];
}

/** 점수 식 한 줄씩(사다리 화면의 "점수는 이렇게 쌓여요"). 숫자는 fame 상수에서 온다 */
export const LADDER_SCORE_ROWS: readonly { label: string; value: string }[] = [
  { label: "찜", value: `${HOF_LIKE_WEIGHT}점 (그 달 찜 ${HOF_MIN_LIKES}개 이상만 순위 진입)` },
  { label: "댓글", value: `댓글 쓴 사람 수 × ${HOF_COMMENT_WEIGHT}점 (글쓴이 제외)` },
  { label: "조회", value: `${HOF_VIEWS_PER_POINT}회당 1점` },
  { label: "슈퍼루키", value: `(찜×${ROOKIE_LIKE_WEIGHT} + 댓글 쓴 사람×${ROOKIE_COMMENT_WEIGHT} + 조회÷${ROOKIE_VIEWS_PER_POINT}) × (1 − 경과일÷${ROOKIE_WINDOW_DAYS})` },
];

/**
 * 순위 낱말 풀이(components/indie/ranking-terms). 2026-12-15 사용자: "월 점수", "슈퍼루키", "찜 5개 문턱" 같은 말이
 * 허브, 명예의 전당, 슈퍼루키 화면에 풀이 없이 섰다. 식은 위 LADDER_SCORE_ROWS 와 같은 상수에서 오지만 기호(×, ÷) 대신 말로 푼다 —
 * 처음 보는 사람이 읽는 자리다. 실제 계산은 server/services/indie/fame 이 한다
 */
export const RANKING_TERMS: readonly { term: string; body: string }[] = [
  {
    term: "월 점수",
    body: `이번 달에 받은 찜 1개에 ${HOF_LIKE_WEIGHT}점, 댓글 쓴 사람 1명에 ${HOF_COMMENT_WEIGHT}점(글쓴이 제외), 조회 ${HOF_VIEWS_PER_POINT}회에 1점을 더해요. 매달 1일에 0점부터 다시 세요.`,
  },
  {
    term: `찜 ${HOF_MIN_LIKES}개 문턱`,
    body: `이번 달 찜이 ${HOF_MIN_LIKES}개가 되어야 명예의 전당 순위에 들 수 있어요. 도전 중은 찜을 받기 시작했지만 아직 문턱에 닿지 않은 게임이에요.`,
  },
  {
    term: "명예의 전당",
    body: `문턱을 넘은 게임 중 월 점수 상위 ${HOF_TOP}개예요. 이번 달 순위는 5분마다 바뀌고, 매달 1일에 확정해요. 1위는 역대 선정작에 올라요.`,
  },
  {
    term: "슈퍼루키",
    body: `승인 후 ${ROOKIE_WINDOW_DAYS}일이 안 된 게임 중 점수 상위 ${ROOKIE_LIMIT}개예요. 찜 1개에 ${ROOKIE_LIKE_WEIGHT}점, 댓글 쓴 사람 1명에 ${ROOKIE_COMMENT_WEIGHT}점, 조회 ${ROOKIE_VIEWS_PER_POINT}회에 1점을 더하고, 승인 뒤 날이 지날수록 점수가 줄어요.`,
  },
];

/**
 * 내 게임이 지금 선 단계. 높은 단계부터 본다 — 명예의 전당 TOP 안이면 슈퍼루키이기도 하지만 더 높은 쪽을 말한다.
 * 공개가 아니면(승인 대기, 반려, 숨김, 대표 그림 없음) 입장 단계다
 */
export function ladderStepOf(s: { live: boolean; fameRank: number | null; rookieRank: number | null }): LadderStep {
  if (!s.live) return "entry";
  if (s.fameRank !== null) return "fame";
  if (s.rookieRank !== null) return "rookie";
  return "indie";
}

/** 한국 날짜(연, 월, 일). 순위 알림(lib/indie/fame-alerts)이 월초를 가를 때도 쓴다 */
export function kstParts(d: Date): { y: number; m: number; day: number } {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(d);
  const n = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { y: n("year"), m: n("month"), day: n("day") };
}

/**
 * 이번 달 순위 확정까지 남은 날(D-n). 확정은 다음 달 1일 새벽이다(api/cron/daily, 03:20 KST).
 * 말일이면 1 — "D-1" 은 "내일 확정" 이다
 */
export function daysToMonthConfirm(now: Date): number {
  const { y, m, day } = kstParts(now);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - day + 1;
}

/** 승인 뒤 지난 날로 슈퍼루키 남은 날. 기간이 끝났으면 null */
export function rookieDaysLeft(daysSince: number): number | null {
  const left = ROOKIE_WINDOW_DAYS - daysSince;
  return left > 0 ? left : null;
}
