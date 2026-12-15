// 작성자 원에 쓸 캐릭터(기획서 7.4). 글 목록처럼 여러 회원을 한 번에 읽는다 — 회원마다 질의하지 않는다.
// 표가 아직 없거나 읽기가 실패하면 빈 지도를 돌려준다. 원이 이름 첫 글자로 돌아갈 뿐 글 목록은 그대로 선다.

import { and, eq, inArray } from "drizzle-orm";
import { resolveAvatar, type AvatarDto, type CrewProfile } from "@/lib/crew/avatar";
import { isCrewCode, type CrewCode } from "@/lib/crew/catalog";
import { toGrade, type CrewGrade } from "@/lib/crew/grades";
import { getDb } from "@/server/db/client";
import { crewCards, crewWallets } from "@/server/db/schema-crew";

export async function crewProfilesOf(userIds: readonly string[]): Promise<Map<string, CrewProfile>> {
  const ids = [...new Set(userIds)].filter(Boolean);
  if (ids.length === 0) return new Map();
  try {
    const rows = await getDb()
      .select({ userId: crewWallets.userId, code: crewWallets.profileCode, preferCrew: crewWallets.preferCrew, shiny: crewWallets.profileShiny, grade: crewCards.grade })
      .from(crewWallets)
      .leftJoin(
        crewCards,
        and(eq(crewCards.userId, crewWallets.userId), eq(crewCards.code, crewWallets.profileCode), eq(crewCards.shiny, crewWallets.profileShiny)),
      )
      .where(inArray(crewWallets.userId, ids));
    return new Map(rows.map((r) => [r.userId, { code: r.code, grade: toGrade(r.grade), shiny: r.shiny, preferCrew: r.preferCrew }]));
  } catch (e) {
    console.error("[crew] 작성자 캐릭터 읽기 실패", e);
    return new Map();
  }
}

/** 한 회원의 프로필 카드(내 활동의 사진 | 캐릭터 고르기). 지갑이 없거나 코드가 목록에 없으면 null */
export async function crewChoiceOf(userId: string): Promise<{ code: CrewCode; grade: CrewGrade; shiny: boolean; preferCrew: boolean } | null> {
  const p = (await crewProfilesOf([userId])).get(userId);
  return p?.code && isCrewCode(p.code) ? { code: p.code, grade: p.grade, shiny: p.shiny, preferCrew: p.preferCrew } : null;
}

/** 회원들의 프로필 원. 사진 주소는 부르는 쪽이 이미 읽은 값을 넘긴다. */
export async function avatarsOf(users: readonly { id: string; avatarUrl: string | null }[]): Promise<Map<string, AvatarDto>> {
  const crew = await crewProfilesOf(users.map((u) => u.id));
  return new Map(users.map((u) => [u.id, resolveAvatar(u.avatarUrl, crew.get(u.id) ?? null)]));
}
