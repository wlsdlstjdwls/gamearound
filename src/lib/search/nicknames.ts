// 통칭 사전 — 제목 글자로는 만들 수 없는 부름말("옵치", "사펑", "바하")을 제목에 있는 말로 바꿔 준다(2026-12-22).
//
// 게임마다 별칭을 다는 대신 **검색어 쪽**을 바꾸는 이유: 통칭은 대개 게임 하나가 아니라 시리즈를 가리킨다.
// 별칭으로 달면 "바하" 를 바이오하자드 수십 편에 하나씩 넣어야 하고 새 편이 나올 때마다 또 넣어야 한다.
// 검색어를 바꾸면 내일 등록되는 속편도 제목만으로 걸린다. 바꾼 말은 줄임말 규칙(lib/search/acronym)을 그대로 타서
// "바하4" 가 "Resident Evil 4" 에, "파판7" 이 "파이널 판타지 VII" 에 닿는다.
//
// 무엇을 넣나: 제목에서 유도되지 않는 말만. "프풋2", "모동숲" 처럼 낱말 첫 글자로 풀리는 말은 넣지 않는다 —
// 다만 한글 제목이 비어 영문 제목뿐인 게임이 많아(예: Monster Hunter Wilds) 첫 글자로 풀릴 말도 영문 풀이가 필요하면 넣는다.
// 게임 하나만 가리키는 말은 관리자 게임 상세의 별칭으로 넣어도 된다(services/admin-aliases). 여기는 코드라 배포가 필요하다.
//
// 열쇠는 정규화한 꼴(소문자, 띄어쓰기 없음)로 적는다. 풀이는 스토어 제목에 실제로 쓰이는 한글, 영문 표기다.
import { normalizeForSearch } from "@/lib/slug";

export const SEARCH_NICKNAMES: Readonly<Record<string, readonly string[]>> = {
  // 닌텐도
  야숨: ["브레스 오브 더 와일드", "breath of the wild"],
  왕눈: ["티어스 오브 더 킹덤", "tears of the kingdom"],
  동숲: ["동물의 숲", "animal crossing"],
  모동숲: ["모여봐요 동물의 숲", "animal crossing new horizons"],
  마카: ["마리오 카트", "mario kart"],
  스플: ["스플래툰", "splatoon"],
  대난투: ["스매시브라더스", "smash bros"],
  제노블: ["제노블레이드", "xenoblade"],
  파엠: ["파이어 엠블렘", "fire emblem"],
  // 시리즈
  몬헌: ["몬스터 헌터", "monster hunter"],
  몬월: ["몬스터 헌터 월드", "monster hunter world"],
  몬라: ["몬스터 헌터 라이즈", "monster hunter rise"],
  바하: ["바이오하자드", "resident evil"],
  레지던트이블: ["바이오하자드", "resident evil"],
  파판: ["파이널 판타지", "final fantasy"],
  드퀘: ["드래곤 퀘스트", "dragon quest"],
  스파: ["스트리트 파이터", "street fighter"],
  용과같이: ["용과 같이", "yakuza", "like a dragon"],
  레데리: ["레드 데드 리뎀션", "red dead redemption"],
  라오어: ["라스트 오브 어스", "the last of us"],
  갓오워: ["갓 오브 워", "god of war"],
  호제던: ["호라이즌 제로 던", "horizon zero dawn"],
  호포웨: ["호라이즌 포비든 웨스트", "horizon forbidden west"],
  고오쓰: ["고스트 오브 쓰시마", "ghost of tsushima"],
  데스스: ["데스 스트랜딩", "death stranding"],
  닼소: ["다크 소울", "dark souls"],
  블본: ["블러드본", "bloodborne"],
  어크: ["어쌔신 크리드", "assassin's creed"],
  콜옵: ["콜 오브 듀티", "call of duty"],
  배필: ["배틀필드", "battlefield"],
  레식: ["레인보우 식스", "rainbow six"],
  발게: ["발더스 게이트", "baldur's gate"],
  디아: ["디아블로", "diablo"],
  위쳐: ["위쳐", "위처", "witcher"],
  위처: ["위쳐", "위처", "witcher"],
  문명: ["문명", "civilization"],
  크킹: ["크루세이더 킹즈", "crusader kings"],
  토탈워: ["토탈 워", "total war"],
  피파: ["ea sports fc", "fifa"],
  // 한 작품
  옵치: ["오버워치", "overwatch"],
  사펑: ["사이버펑크", "cyberpunk"],
  스듀: ["스타듀 밸리", "stardew valley"],
  할나: ["할로우 나이트", "hollow knight"],
  에펙: ["에이펙스 레전드", "apex legends"],
  마크: ["마인크래프트", "minecraft"],
  슬더스: ["슬레이 더 스파이어", "slay the spire"],
  뱀서: ["뱀파이어 서바이버즈", "vampire survivors"],
  데바데: ["데드 바이 데이라이트", "dead by daylight"],
  패오엑: ["패스 오브 엑자일", "path of exile"],
  스카이림: ["스카이림", "skyrim"],
  폴아웃: ["폴아웃", "fallout"],
};

/** 긴 열쇠부터 본다 — "모동숲" 이 "동숲" 보다, "몬월" 이 "몬헌" 과 겹치지 않게 먼저 잡혀야 한다 */
const KEYS_LONGEST_FIRST = Object.keys(SEARCH_NICKNAMES).sort((a, b) => b.length - a.length);

/** 통칭을 푼 결과 하나. phrase 는 풀이(정규화), rest 는 통칭 뒤에 붙어 있던 말("바하4" 의 "4") */
export type NicknameVariant = { phrase: string; rest: string };

/**
 * 검색어가 통칭으로 시작하면 풀어 쓴 말들을 돌려준다. 뒤에 붙은 말은 따로 돌려준다("바하4" → 바이오하자드 + 4, residentevil + 4).
 * 통칭이 아니면 빈 배열.
 *
 * 앞머리만 보는 이유: 통칭 뒤에 편 번호나 부제가 붙는다("몬헌와일즈"). 우연히 같은 글자로 시작하는 말("마크로스")도
 * 풀리지만, 풀린 말("마인크래프트" + "로스")은 어느 제목에도 걸리지 않아 결과를 더하지도 빼지도 않는다.
 */
export function expandNickname(norm: string): NicknameVariant[] {
  const key = KEYS_LONGEST_FIRST.find((k) => norm.startsWith(k));
  if (!key) return [];
  const rest = norm.slice(key.length);
  const phrases = new Set(SEARCH_NICKNAMES[key].map(normalizeForSearch));
  // 풀이가 열쇠와 같은 말(위쳐 → 위쳐)이면 원래 검색어가 이미 본다
  phrases.delete(key);
  return [...phrases].filter(Boolean).map((phrase) => ({ phrase, rest }));
}
