// 데이터 점검기 한 회차 — 읽고(load), 판정하고(rules), 확실한 것은 고치고(apply), 나머지는 관리자 줄로 남긴다(issues).
// 하루 크론(/api/cron/daily, UTC 18시)이 부른다. 수집 창 안이라 DB 를 따로 깨우지 않는다.
//
// 항목 하나의 실패가 회차를 멈추지 않는다(AGENTS §7). 실패한 auto 는 사람에게 넘긴다 — 기계가 못 고친 것을 버리면
// 문제가 조용히 남는다.
import "server-only";
import { getDb } from "@/server/db/client";
import { errorMessage } from "@/lib/errors";
import { escapeHtml } from "@/lib/html-entities";
import { ROUTES } from "@/lib/routes";
import { QUALITY_MESSAGES as M } from "@/lib/admin/messages";
import { DEFAULT_NOTIFY_CHANNEL } from "@/lib/codes/groups";
import { SYSTEM_TEMPLATES } from "@/lib/notify/system-templates";
import { dispatchSystemNotice } from "@/server/notify/dispatch";
import { ERROR_SAMPLE_MAX, QUALITY_AUTO_FIX_MAX, QUALITY_NOTICE_SAMPLE_MAX, QUALITY_SOURCE } from "../constants";
import { revalidateGameTags } from "../revalidate";
import { applyQualityFix, StaleFixError } from "./apply";
import { deleteOpenIssues, upsertIssues } from "./issues";
import { issueKey, loadGameSlugs, loadQualityInput } from "./load";
import { findParentChains, findParentMoreSpecific, findReleaseDateGaps, findSharedStoreIds, type QualityFinding, type QualityRule } from "./rules";
import { findDuplicateTitles, findGamesWithParent } from "./rules-structure";
import { findMixedIdentity } from "./rules-identity";
import { findOrphanStoreRows } from "./rules-orphan";

/** 이 회차가 판정하는 규칙. 아래 findings 에 규칙 함수를 더하면 여기에도 더한다 */
const QUALITY_RUN_RULES: ReadonlySet<string> = new Set<QualityRule>([
  "parent_more_specific",
  "release_date_gap",
  "parent_chain",
  "self_parent",
  "shared_store_id",
  "game_with_parent",
  "duplicate_title",
  "mixed_identity",
  "orphan_store_row",
]);

export interface QualityRunResult {
  found: number;
  autoApplied: number;
  /** 이번 회차에 처음 사람 줄에 오른 수 */
  newlyOpened: number;
  open: number;
  /** 판정 뒤 값이 바뀌어 버린 고침 */
  stale: number;
  vanished: number;
  failed: number;
  errors: string[];
}

export async function runDataQuality(now: Date = new Date()): Promise<QualityRunResult> {
  const db = getDb();
  const input = await loadQualityInput(db, now);
  const findings: QualityFinding[] = [
    ...findParentChains(input.games, input.lockedParent),
    ...findParentMoreSpecific(input.games, input.lockedParent, input.pricedGameIds),
    ...findReleaseDateGaps(input.platforms, now),
    ...findSharedStoreIds(input.shared),
    ...findGamesWithParent(input.games, input.lockedParent),
    ...findDuplicateTitles(input.games, input.storeIds),
    ...findMixedIdentity(input.games, input.titledRefs),
    ...findOrphanStoreRows(input.orphans),
  ];

  const result: QualityRunResult = { found: findings.length, autoApplied: 0, newlyOpened: 0, open: 0, stale: 0, vanished: 0, failed: 0, errors: [] };
  const touched = new Set<string>();
  const applied: QualityFinding[] = [];
  const toOpen: QualityFinding[] = [];
  const seen = new Set<string>();
  let budget = QUALITY_AUTO_FIX_MAX;

  for (const f of findings) {
    const key = issueKey(f.rule, f.subjectKey);
    if (seen.has(key)) continue;
    seen.add(key);
    const prev = input.issues.get(key);
    // 사람이 "아니에요" 로 넘긴 것은 다시 묻지 않는다
    if (prev?.status === "dismissed") continue;
    if (f.verdict === "auto" && f.fix && budget > 0) {
      budget--;
      try {
        for (const id of await applyQualityFix(db, f.fix, { source: QUALITY_SOURCE, adminUserId: null })) touched.add(id);
        applied.push(f);
        continue;
      } catch (e) {
        if (e instanceof StaleFixError) {
          result.stale++;
          continue;
        }
        result.failed++;
        if (result.errors.length < ERROR_SAMPLE_MAX) result.errors.push(`[${f.rule}:${f.subjectKey}] ${errorMessage(e)}`);
      }
    }
    toOpen.push(f);
    if (prev?.status !== "open") result.newlyOpened++;
  }

  await upsertIssues(db, applied.map((f) => ({ ...f, status: "applied" as const })), QUALITY_SOURCE);
  await upsertIssues(db, toOpen.map((f) => ({ ...f, status: "open" as const })), QUALITY_SOURCE);
  // 이 회차가 판정하는 규칙의 줄만 지운다. 같은 표에 다른 손이 쌓는 줄(검색 추가 요청, Game Pass 에디션 짝)은
  // 점검기가 다시 낼 수 없어서, 가리지 않으면 매일 새벽 "사라진 것" 으로 지워졌다(2026-12-15 발견)
  const vanishedIds = [...input.issues.entries()]
    .filter(([key, v]) => v.status === "open" && QUALITY_RUN_RULES.has(v.rule) && !seen.has(key))
    .map(([, v]) => v.id);
  result.vanished = await deleteOpenIssues(db, vanishedIds);
  result.autoApplied = applied.length;
  result.open = toOpen.length;

  try {
    await revalidateGameTags(await loadGameSlugs(db, [...touched]));
  } catch (e) {
    result.errors.push(`[revalidate] ${errorMessage(e)}`);
  }
  await notify(result, applied);
  return result;
}

/** 고친 것이나 새로 물을 것이 있을 때만 관리자 채널에 한 통. 아무 일 없는 날까지 보내면 아무도 안 읽는다.
 * 글은 알림템플릿관리의 quality.run 템플릿이 정한다(2026-10-30). 템플릿이 없을 때만 아래 코드의 글로 물러선다 */
async function notify(r: QualityRunResult, applied: QualityFinding[]): Promise<void> {
  if (r.autoApplied === 0 && r.newlyOpened === 0 && r.failed === 0) return;
  const link = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}${ROUTES.adminDataIssues}`;
  const samples = applied.slice(0, QUALITY_NOTICE_SAMPLE_MAX).map((f) => f.reason);
  const fallback = () =>
    [
      `<b>${escapeHtml(M.noticeTitle)}</b>`,
      "",
      `${M.noticeAuto}  ${r.autoApplied}`,
      `${M.noticeNew}  ${r.newlyOpened}`,
      `${M.noticeOpen}  ${r.open}`,
      ...(r.failed > 0 ? [`${M.noticeFailed}  ${r.failed}`] : []),
      ...(samples.length > 0 ? ["", ...samples.map((s) => `<blockquote>${escapeHtml(s)}</blockquote>`)] : []),
      "",
      `<a href="${escapeHtml(link)}">${escapeHtml(M.noticeOpenLink)}</a>`,
    ].join("\n");
  try {
    await dispatchSystemNotice(
      SYSTEM_TEMPLATES.qualityRun,
      { 자동수정: String(r.autoApplied), 신규: String(r.newlyOpened), 미확인: String(r.open), 실패: String(r.failed), 사례: samples.join("\n") || M.noticeNoSamples, 링크: link },
      { fallback, fallbackChannel: DEFAULT_NOTIFY_CHANNEL, source: "cron:quality" },
    );
  } catch (e) {
    console.warn(`[quality] 알림 실패: ${errorMessage(e)}`);
  }
}
