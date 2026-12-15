// 남에게 보이는 프로필 원: 사진이냐 캐릭터냐(기획서 7.3, 7.4). 서버가 작성자 DTO 에 이 값을 실어 보낸다.
// 규칙: 캐릭터를 앞세우기로 했으면 캐릭터, 아니면 사진, 사진이 없으면 캐릭터, 둘 다 없으면 null(이름 첫 글자).
// "사진이 없으면 첫 카드가 저절로 프로필" 을 쓰기 없이 지키려고 읽을 때 정한다 — 사진을 지우면 따로 바꾸지 않아도 캐릭터로 돌아간다.

import { isCrewCode, type CrewCode } from "@/lib/crew/catalog";
import { toGrade, type CrewGrade } from "@/lib/crew/grades";

/** 캐릭터 원은 등급(레어 은빛 고리, 에픽 진주 고리)과 시크릿 색(무지개 별 표시)을 같이 싣는다(2026-12-14 fitin) */
export type AvatarDto = { kind: "photo"; url: string } | { kind: "crew"; code: CrewCode; grade: CrewGrade; shiny: boolean } | null;

export type CrewProfile = { code: string | null; grade: CrewGrade; shiny: boolean; preferCrew: boolean } | null;

/** 머리띠처럼 도감 값을 아직 못 받은 자리: 받은 값이 있으면 그것, 없으면 사진, 사진도 없으면 null */
export function menuAvatar(user: { avatar?: AvatarDto; avatarUrl: string | null }): AvatarDto {
  if (user.avatar !== undefined) return user.avatar;
  return user.avatarUrl ? { kind: "photo", url: user.avatarUrl } : null;
}

/**
 * 질의 한 칸으로 받은 작성자 캐릭터("코드|앞세움|등급|시크릿", services/community/columns 의 authorCrewSql)를 푼다.
 * 글 목록 한 쪽 20줄이 질의 한 번에 끝나게 하위 질의 하나에 세 값을 이어 받는다. 모양이 틀리면 캐릭터 없음으로 본다.
 */
export function parseCrewField(v: string | null | undefined): CrewProfile {
  if (!v) return null;
  const [code, prefer, grade, shiny] = v.split("|");
  return code ? { code, preferCrew: prefer === "1", grade: toGrade(Number(grade) || 0), shiny: shiny === "1" } : null;
}

export function resolveAvatar(photoUrl: string | null, crew: CrewProfile): AvatarDto {
  const card = crew?.code && isCrewCode(crew.code) ? { kind: "crew" as const, code: crew.code, grade: crew.grade, shiny: crew.shiny } : null;
  if (card && crew?.preferCrew) return card;
  if (photoUrl) return { kind: "photo", url: photoUrl };
  return card;
}
