// 이번 달 순위 알림의 때와 글(2026-12-03, 라운지 고도화 기획안 v0.3 1쪽 "월간 순위 알림", 7쪽 "이번 달 순위 알림: 월초 시작, 월말 마감 임박").
// 보내는 일은 services/indie/fame-alerts 가, 언제 무엇을 쓰는지는 여기서 정한다(순수 함수라 테스트로 붙잡는다). 문구는 lib/notifications/messages.
//
// 받는 사람은 공개 중인 인디 게임이 있는 개발자다. 게이머에게는 보내지 않는다 — 순위는 개발자가 움직일 수 있는 숫자이고,
// 게이머에게 "마감 임박" 은 할 일이 없는 소식이다.
// 마감 임박 글은 개발자 한 사람에게 한 통이다. 게임이 여럿이면 가장 높은 자리의 게임 하나를 말한다(pickMyStanding, 내 게임 판과 같은 고르기).
import { fameNextLine, type MyFameStanding } from "@/lib/indie/fame";
import { daysToMonthConfirm, kstParts } from "@/lib/indie/ladder";
import { NOTIFICATION_MESSAGES as M } from "@/lib/notifications/messages";

/**
 * 월초 알림을 보낼 수 있는 날(한국 1일부터 이날까지). 1일 하루만 보면 그날 크론이 실패한 달은 시작 알림이 영영 안 간다
 * (명예의 전당 확정을 매일 돌리는 것과 같은 사정, api/cron/daily). 두 번 가는 것은 알림함에 이미 있는지 보고 막는다
 */
export const FAME_ALERT_START_DAYS = 3;
/**
 * 마감 임박 알림을 여는 D-n(daysToMonthConfirm). 사흘이면 주말을 끼어도 개발일지 하나, 플레이테스트 모집 하나를 낼 틈이 있다.
 * 하루 전이면 찜을 모을 시간이 없어 알림이 소식에 그친다
 */
export const FAME_ALERT_CLOSING_DAYS = 3;

export type FameAlertPhase = "start" | "closing";

/** 오늘(한국) 보낼 알림 갈래. 둘 다 아니면 null. 2월(28일)에도 두 구간은 겹치지 않는다(1~3일, 26~28일) */
export function fameAlertPhase(now: Date): FameAlertPhase | null {
  if (daysToMonthConfirm(now) <= FAME_ALERT_CLOSING_DAYS) return "closing";
  if (kstParts(now).day <= FAME_ALERT_START_DAYS) return "start";
  return null;
}

/** 한국 달의 시작 시각. 같은 달에 같은 알림이 이미 갔는지 알림함을 이 시각부터 본다 */
export function kstMonthStart(ym: string): Date {
  return new Date(`${ym}-01T00:00:00+09:00`);
}

/** 마감 임박 글의 "지금 자리" 한 마디 — 순위 안이면 몇 위인지와 한 계단 위까지, 밖이면 내 게임 판과 같은 다음 목표 줄 */
export function fameAlertWhere(s: MyFameStanding): string {
  const next = fameNextLine(s);
  if (s.rank) return `${M.fameNowRank(s.rank)}. ${next ?? M.fameKeepFirst}`;
  return next ?? "";
}
