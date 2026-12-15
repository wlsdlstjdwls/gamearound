// Game Pass 목록의 에디션 ID 를 우리 Xbox 행이 가진 같은 게임의 다른 에디션 ID 로 잇는 별칭표.
//
// 왜 필요한가: Game Pass 목록은 게임을 에디션 하나의 ID 로 싣는다. 우리 행이 같은 게임의 다른 에디션 ID 를 갖고 있으면
// ID 를 글자 그대로 맞추는 반영(sync/run-subscriptions)에서 포함 표시가 빠진다. 프리스타일 풋볼 2 는 목록에 스탠다드 에디션이,
// 우리 행에는 디럭스 에디션이 있어 표시가 없었다(2026-12-15 사용자 제보).
//
// 왜 손으로 적나(자동으로 넓히지 않는 이유, 2026-12-15 실측): displaycatalog 관계로 "같은 게임" 을 묶어 보았다.
//  - 본편의 Bundle 목록으로 넓히면 우리 행 494개가 붙었다. 여러 게임 묶음(배틀필드 1 + 타이탄폴 2), 재화 묶음(War Thunder 시작 꾸러미)까지
//    본편의 Bundle 로 실려 있다. 운영 DB 에 한 번 반영됐다가 되돌렸다.
//  - 본편을 Extends 로 가리키는 것만 남겨도 191개였다. 어쌔신 크리드 신화 팩, War Thunder 재화 묶음도 본편을 Extends 로 가리킨다.
//  - Parent 는 EA Play 패스까지 가리켜 Battlefield: Bad Company 와 Mirror's Edge 같은 남남을 잇는다.
//  관계만으로는 "그 게임을 하는 다른 판" 과 "그 게임을 담은 다른 상품" 을 가를 수 없다. 틀린 포함 표시는 빠진 표시보다 해롭다 —
//  구독으로 할 수 있다고 믿고 산 사람을 속인다. 그래서 확인한 짝만 여기에 적는다.
//
// 별칭은 목록에 실린 ID 가 있을 때만 붙는다. 목록에서 빠지면 별칭 행도 같이 이탈로 찍힌다(반영 규칙이 같다).
// 같은 날 KR 목록 722개 대조에서 찾은 짝 가운데 확실한 다섯만 넣었다. 넣지 않은 것과 이유:
//  - 디아블로 IV 증오의 시대 컬렉션: 확장팩까지 담은 상품이다. 목록은 일반판이라 확장팩은 구독으로 못 한다.
//  - 알케론 서포터 에디션: 꾸미기 팩을 담은 상품이다. 목록은 게임 미리 보기다.
//  - 알케론 친구 패스: 친구가 같이 하도록 주는 무료 패스다. 게임을 얻는 길이 아니다.
//  - Battlefield: Bad Company: Mirror's Edge 와 EA Play 패스로만 엮였다.

/** 목록에 실린 제품 ID → 그 게임의 다른 에디션으로 우리 행이 가진 제품 ID 들 */
export const GAMEPASS_EDITION_ALIASES: ReadonlyMap<string, readonly string[]> = new Map([
  // 프리스타일 풋볼 2: 목록은 스탠다드 에디션, 우리 행은 디럭스 에디션
  ["9N40V65R2R3R", ["9N1JBH05J0VM"]],
  // 디아블로 IV: 목록은 일반판, 우리 행은 본편
  ["9N8117TM8JL3", ["9NQRCD3W41L3"]],
  // 아노 1800: 목록은 아노 1800, 우리 행은 콘솔 에디션 디럭스
  ["9PHKWCSZ0SQJ", ["9PBB49G96Q4J"]],
  // Killer Instinct: 목록은 Anniversary Edition, 우리 행은 본편
  ["9N2HB4MWG7HM", ["BP4S3XLJG78M"]],
  // 알케론: 목록은 게임 미리 보기, 우리 행은 본편
  ["9NFZHXPSB473", ["9PF4B4MD1QZC"]],
]);

/** 목록 ID 에 별칭을 더한다. 목록 ID 자체는 늘 남는다 */
export function withEditionAliases(catalogIds: readonly string[], aliases: ReadonlyMap<string, readonly string[]> = GAMEPASS_EDITION_ALIASES): string[] {
  const out = new Set(catalogIds);
  for (const id of catalogIds) for (const alias of aliases.get(id) ?? []) out.add(alias);
  return [...out];
}
