// 남에게 보이는 프로필 원: 사진이냐 캐릭터냐(기획서 7.3, 7.4). 서버가 작성자 DTO 에 이 값을 실어 보낸다.
// 규칙: 캐릭터를 앞세우기로 했으면 캐릭터, 아니면 사진, 사진이 없으면 캐릭터, 둘 다 없으면 null(이름 첫 글자).
// "사진이 없으면 첫 카드가 저절로 프로필" 을 쓰기 없이 지키려고 읽을 때 정한다 — 사진을 지우면 따로 바꾸지 않아도 캐릭터로 돌아간다.

import { isCrewCode, type CrewCode } from "@/lib/crew/catalog";

export type AvatarDto = { kind: "photo"; url: string } | { kind: "crew"; code: CrewCode; rare: boolean } | null;

export type CrewProfile = { code: string | null; rare: boolean; preferCrew: boolean } | null;

export function resolveAvatar(photoUrl: string | null, crew: CrewProfile): AvatarDto {
  const card = crew?.code && isCrewCode(crew.code) ? { kind: "crew" as const, code: crew.code, rare: crew.rare } : null;
  if (card && crew?.preferCrew) return card;
  if (photoUrl) return { kind: "photo", url: photoUrl };
  return card;
}
