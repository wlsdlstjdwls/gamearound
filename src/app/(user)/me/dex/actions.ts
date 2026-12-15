"use server";
// 도감 액션(기획서 5장, 7장). 판정은 서버만 한다 — 클라이언트는 결과를 받아 연출만 한다.
// 입력은 코드북(lib/crew/catalog)에 있는 값만 받는다. 목록에 없는 카드는 zod 에서 거른다.
// 별로 카드를 고르는 액션(pickPackAction)은 2026-12-15 화면에서 빠졌다 — 별은 등급 올리기에만 쓴다(fitin 같음).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError } from "@/lib/db-errors";
import { isCrewCode, type CrewCode } from "@/lib/crew/catalog";
import { CREW_OPEN_MAX } from "@/lib/crew/constants";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import { ROUTES } from "@/lib/routes";
import type { CrewGrade } from "@/lib/crew/grades";
import { openPacks, setCrewProfile, upgradeGrade, type CrewActionResult, type OpenedCardDto } from "@/server/services/crew";
import { requireUser } from "@/server/services/users";

const code = z.string().refine(isCrewCode);
const countInput = z.number().int().min(1).max(CREW_OPEN_MAX);

export async function openPacksAction(count: number): Promise<CrewActionResult<OpenedCardDto[]>> {
  try {
    const u = await requireUser();
    const p = countInput.safeParse(count);
    if (!p.success) return { ok: false, error: M.failed };
    // 관리자는 팩이 떨어져도 계속 연다(화면 점검용, 2026-12-14 사용자 결정)
    const data = await openPacks(u.id, p.data, Date.now(), Math.random, { unlimited: u.role === "admin" });
    revalidatePath(ROUTES.meDex);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}

/** 등급 한 칸 올리기(레어 별 5, 에픽 별 10). 시크릿 색 카드도 같은 값이다 */
export async function upgradeGradeAction(raw: { code: string; shiny: boolean }): Promise<CrewActionResult<{ from: CrewGrade; to: CrewGrade }>> {
  try {
    const u = await requireUser();
    const p = code.safeParse(raw.code);
    if (!p.success) return { ok: false, error: M.failed };
    const res = await upgradeGrade(u.id, p.data as CrewCode, Boolean(raw.shiny));
    if (!res.ok) return { ok: false, error: res.reason === "stars" ? M.notEnoughStars : M.failed };
    revalidatePath(ROUTES.meDex);
    return { ok: true, data: { from: res.from, to: res.to } };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}

/** 프로필 카드와 사진, 캐릭터 중 무엇을 앞세울지. 머리띠 원은 /api/auth/me 가 도감 표에서 바로 읽어 세션 사본을 지울 일이 없다 */
export async function setCrewProfileAction(raw: { code: string | null; preferCrew: boolean; shiny?: boolean }): Promise<CrewActionResult<null>> {
  try {
    const u = await requireUser();
    const c = raw.code === null ? null : code.safeParse(raw.code);
    if (c && !c.success) return { ok: false, error: M.failed };
    const ok = await setCrewProfile(u.id, c ? (c.data as CrewCode) : null, Boolean(raw.preferCrew), raw.shiny === undefined ? undefined : Boolean(raw.shiny));
    if (!ok) return { ok: false, error: M.failed };
    revalidatePath(ROUTES.meDex);
    revalidatePath(ROUTES.me);
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}
