// 단계별 배지(2026-11-30 라운지 고도화 기획안 v0.3 8쪽 "단계별 배지, 외부 유입") — 순수 규칙과 문구.
//   배지 셋(목업 05 "내 배지"): 인디(승인되면), 슈퍼루키(지금 슈퍼루키 안), 명예의 전당(이번 달 TOP 10 이거나 지난 확정 순위가 있으면)
//   배지 그림은 api/indie/badge/<slug>?kind= 가 PNG 로 그린다. 스토어 소개글, SNS 에 붙이면 손전등 게임 페이지로 이어진다(?from=badge)
//   공유 카드는 인디 상세의 링크 미리보기 그림(opengraph-image)이다. 공유 링크는 ?from=share 로 들어온다
// 디자인 방향은 기획안 "월계관 모티브 + 손전등 대표 마크, 디자인은 추후 확정" — 지금 그림은 그 방향의 첫 판이다.
import { HOF_TOP, ROOKIE_LIMIT, ymLabel } from "@/lib/indie/fame";

export const BADGE_KINDS = ["indie", "rookie", "fame"] as const;
export type BadgeKind = (typeof BADGE_KINDS)[number];

export function isBadgeKind(v: string | null | undefined): v is BadgeKind {
  return Boolean(v && (BADGE_KINDS as readonly string[]).includes(v));
}

/** 배지 한 장의 상태. caption 은 배지 아래 작은 줄("2026.11 | 신작 TOP 12") */
export type BadgeState = { kind: BadgeKind; earned: boolean; caption: string | null };

/** "2026-11" → "2026.11" */
export function ymDot(ym: string): string {
  return ym.replace("-", ".");
}

export const BADGE_MESSAGES = {
  name: { indie: "인디", rookie: "슈퍼루키", fame: "명예의 전당" } as Record<BadgeKind, string>,
  /** 배지 그림 아래 띠 글자 */
  ribbon: { indie: "인디 게임", rookie: "슈퍼루키", fame: "명예의 전당" } as Record<BadgeKind, string>,
  captionIndie: "손전등 인디 게임",
  captionRookie: (ym: string) => `${ymDot(ym)} | 신작 TOP ${ROOKIE_LIMIT}`,
  captionFame: (ym: string, rank: number) => `${ymDot(ym)} | 월간 ${rank}위`,
  captionFameTop: (ym: string) => `${ymDot(ym)} | 월간 TOP ${HOF_TOP}`,
  monthLabel: ymLabel,

  // 내 배지 판(목업 05, 8쪽)
  title: "내 배지",
  lead: "스토어 페이지에 붙일 수 있는 배지예요.",
  earned: "획득함",
  locked: "잠김",
  save: "이미지 저장",
  copyLink: "링크 복사",
  copyCode: "소개글용 코드 복사",
  copied: "복사했어요",
  visits: (n: number) => `배지로 들어온 방문 ${n.toLocaleString("ko-KR")}회`,
  visitsWindow: "최근 30일",
  shareTitle: "공유 카드",
  shareLead: "SNS, 커뮤니티에 링크를 올리면 순위와 점수가 적힌 카드가 미리보기로 떠요.",
  shareCopy: "공유 링크 복사",
  alt: (game: string, kind: BadgeKind) => `${game} 손전등 ${BADGE_MESSAGES_NAME[kind]} 배지`,
} as const;

const BADGE_MESSAGES_NAME: Record<BadgeKind, string> = { indie: "인디", rookie: "슈퍼루키", fame: "명예의 전당" };
