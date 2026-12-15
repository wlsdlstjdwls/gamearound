// 도감 서비스(기획서 docs/기획_캐릭터카드_뽑기_도감_2026-12-11.md). 호출부는 이 경로만 import 한다.
export { readDex, ensureCrew, countOpenablePacks } from "@/server/services/crew/read";
export { openPacks, openPick, upgradeGrade, setCrewProfile, type PickOutcome, type UpgradeOutcome } from "@/server/services/crew/open";
export { grantSalePack } from "@/server/services/crew/grant";
export { avatarsOf, crewChoiceOf, crewProfilesOf } from "@/server/services/crew/avatar";
export type { DexDto, OpenedCardDto, OwnedCardDto, CrewActionResult } from "@/server/services/crew/dto";
