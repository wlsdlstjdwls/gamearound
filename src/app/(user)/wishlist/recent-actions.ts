"use server";
// 최근 본 게임 Server Action. 쓰기는 서비스가 requireUser() 로 다시 확인하고 그 사람의 줄만 건드린다(server/services/recent-views).
// 상세 화면의 기록(recordViewAction)도 여기 둔다 — 그 기록을 읽는 곳이 찜 목록 화면이다.
import { z } from "zod";
import { actionError } from "@/lib/db-errors";
import { ACTION_MESSAGES } from "@/lib/messages";
import { cardSlugSchema } from "@/lib/wishlist/schemas";
import { RECENT_VIEWED_MAX } from "@/lib/recent-viewed";
import { clearViews, mergeViews, recordView, removeView } from "@/server/services/recent-views";

type Result = { ok: true } | { ok: false; error: string };

const refSchema = z.object({ kind: z.enum(["game", "indie"]), slug: cardSlugSchema });
/** 옮겨 담는 목록. 브라우저 목록의 상한을 넘는 배열은 받지 않는다 */
const mergeSchema = z.array(refSchema.extend({ at: z.number().finite() })).max(RECENT_VIEWED_MAX);

async function run(fn: () => Promise<void>): Promise<Result> {
  try {
    await fn();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: actionError(e, ACTION_MESSAGES.failed) };
  }
}

/**
 * 상세를 열 때. revalidatePath 를 부르지 않는다 — 찜 목록 화면은 요청마다 그려서(쿠키를 읽는다) 다음에 열 때 어차피 새 값이고,
 * 부르면 응답이 지금 화면(상세)을 통째로 다시 그려 싣는다(찜 토글과 같은 사정, wishlist/actions)
 */
export async function recordViewAction(ref: unknown): Promise<Result> {
  const p = refSchema.safeParse(ref);
  if (!p.success) return { ok: false, error: ACTION_MESSAGES.failed };
  return run(() => recordView(p.data));
}

export async function mergeViewsAction(items: unknown): Promise<Result> {
  const p = mergeSchema.safeParse(items);
  if (!p.success) return { ok: false, error: ACTION_MESSAGES.failed };
  return run(() => mergeViews(p.data));
}

export async function removeViewAction(ref: unknown): Promise<Result> {
  const p = refSchema.safeParse(ref);
  if (!p.success) return { ok: false, error: ACTION_MESSAGES.failed };
  return run(() => removeView(p.data));
}

export async function clearViewsAction(): Promise<Result> {
  return run(() => clearViews());
}
