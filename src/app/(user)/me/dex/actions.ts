"use server";
// 도감 액션(기획서 5장, 7장). 판정은 서버만 한다 — 클라이언트는 결과를 받아 연출만 한다.
// 입력은 코드북(lib/crew/catalog)에 있는 값만 받는다. 목록에 없는 카드, 종족, 계열은 zod 에서 거른다.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError } from "@/lib/db-errors";
import { CREW_FAMILIES, CREW_RACES, isCrewCode, type CrewCode } from "@/lib/crew/catalog";
import { CREW_OPEN_MAX } from "@/lib/crew/constants";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import { ROUTES } from "@/lib/routes";
import { openPacks, openPick, setCrewProfile, upgradeRare, type CrewActionResult, type OpenedCardDto } from "@/server/services/crew";
import { requireUser } from "@/server/services/users";

const code = z.string().refine(isCrewCode);
const countInput = z.number().int().min(1).max(CREW_OPEN_MAX);
const pickInput = z.object({
  race: z.enum(CREW_RACES.map((r) => r.key) as [string, ...string[]]),
  family: z.enum(CREW_FAMILIES),
});

export async function openPacksAction(count: number): Promise<CrewActionResult<OpenedCardDto[]>> {
  try {
    const u = await requireUser();
    const p = countInput.safeParse(count);
    if (!p.success) return { ok: false, error: M.failed };
    const data = await openPacks(u.id, p.data, Date.now());
    revalidatePath(ROUTES.meDex);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}

export async function pickPackAction(raw: { race: string; family: string }): Promise<CrewActionResult<OpenedCardDto>> {
  try {
    const u = await requireUser();
    const p = pickInput.safeParse(raw);
    if (!p.success) return { ok: false, error: M.failed };
    const res = await openPick(u.id, p.data.race as (typeof CREW_RACES)[number]["key"], p.data.family, Date.now());
    if (!res.ok) return { ok: false, error: res.reason === "stars" ? M.notEnoughStars : M.pickDone };
    revalidatePath(ROUTES.meDex);
    return { ok: true, data: res.card };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}

export async function upgradeRareAction(raw: string): Promise<CrewActionResult<null>> {
  try {
    const u = await requireUser();
    const p = code.safeParse(raw);
    if (!p.success) return { ok: false, error: M.failed };
    const res = await upgradeRare(u.id, p.data as CrewCode);
    if (!res.ok) return { ok: false, error: res.reason === "stars" ? M.notEnoughStars : M.failed };
    revalidatePath(ROUTES.meDex);
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}

/** 프로필 카드와 사진, 캐릭터 중 무엇을 앞세울지. 머리띠 원은 /api/auth/me 가 도감 표에서 바로 읽어 세션 사본을 지울 일이 없다 */
export async function setCrewProfileAction(raw: { code: string | null; preferCrew: boolean }): Promise<CrewActionResult<null>> {
  try {
    const u = await requireUser();
    const c = raw.code === null ? null : code.safeParse(raw.code);
    if (c && !c.success) return { ok: false, error: M.failed };
    const ok = await setCrewProfile(u.id, c ? (c.data as CrewCode) : null, Boolean(raw.preferCrew));
    if (!ok) return { ok: false, error: M.failed };
    revalidatePath(ROUTES.meDex);
    revalidatePath(ROUTES.me);
    return { ok: true, data: null };
  } catch (e) {
    return { ok: false, error: actionError(e, M.failed) };
  }
}
