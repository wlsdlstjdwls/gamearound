// 도감 캐릭터 목록 — 종족 12 × 클래스 16 = 192장. 카드 코드, 번호, 이름, 계열, 능력치, 표정을 한곳에서 정한다.
// 목록을 DB 가 아니라 코드에 두는 이유: 그림이 앱 코드에 있어서 목록과 그림이 늘 같이 배포돼야 한다(기획서 8장).
// 순서가 번호다(종족 순서 × 16 + 클래스 순서 + 1). 새 종족, 새 클래스는 끝에 붙이고 기존 순서를 바꾸지 않는다(기획서 10장).

import { WORLD } from "@/lib/crew/world";
import type { Mood } from "@/lib/crew/art/face";

export const CREW_RACES = [
  { key: "human", name: "인간" },
  { key: "elf", name: "엘프" },
  { key: "dwarf", name: "드워프" },
  { key: "orc", name: "오크" },
  { key: "goblin", name: "고블린" },
  { key: "slime", name: "슬라임" },
  { key: "skeleton", name: "해골" },
  { key: "ghost", name: "유령" },
  { key: "robot", name: "로봇" },
  { key: "cat", name: "고양이" },
  { key: "dragon", name: "꼬마 용" },
  { key: "mushroom", name: "버섯" },
] as const;

export const CREW_FAMILIES = ["adventure", "sale", "lounge", "indie"] as const;
export type CrewFamily = (typeof CREW_FAMILIES)[number];

export const CREW_CLASSES = [
  { key: "warrior", name: "전사", family: "adventure" },
  { key: "wizard", name: "마법사", family: "adventure" },
  { key: "archer", name: "궁수", family: "adventure" },
  { key: "healer", name: "힐러", family: "adventure" },
  { key: "saleHunter", name: "세일 헌터", family: "sale" },
  { key: "wishCollector", name: "찜 수집가", family: "sale" },
  { key: "bundleHunter", name: "번들 사냥꾼", family: "sale" },
  { key: "priceJudge", name: "최저가 감별사", family: "sale" },
  { key: "guideMaster", name: "공략 장인", family: "lounge" },
  { key: "reviewer", name: "방구석 리뷰어", family: "lounge" },
  { key: "nightGamer", name: "밤샘 게이머", family: "lounge" },
  { key: "achievementHunter", name: "업적 사냥꾼", family: "lounge" },
  { key: "indieExplorer", name: "인디 탐험가", family: "indie" },
  { key: "betaTester", name: "선행 체험단", family: "indie" },
  { key: "speedrunner", name: "스피드러너", family: "indie" },
  { key: "pixelArtisan", name: "도트 장인", family: "indie" },
] as const satisfies readonly { key: string; name: string; family: CrewFamily }[];

export type CrewRaceKey = (typeof CREW_RACES)[number]["key"];
export type CrewClassKey = (typeof CREW_CLASSES)[number]["key"];
/** DB 에 저장하는 카드 코드. 점으로 잇는다(주소, 로그에 그대로 써도 안전하다). */
export type CrewCode = `${CrewRaceKey}.${CrewClassKey}`;

/** 표정 후보 셋(그림의 ClassArt.moods 와 같은 값). 그림 모듈을 끌어오지 않고 표정만 알 수 있게 여기도 둔다. */
const CLASS_MOODS: Record<CrewClassKey, readonly [Mood, Mood, Mood]> = {
  warrior: ["brave", "grin", "smug"], wizard: ["smug", "star", "smile"], archer: ["brave", "wink", "smile"],
  healer: ["smile", "wink", "teary"], saleHunter: ["grin", "star", "smug"], wishCollector: ["star", "smile", "wink"],
  bundleHunter: ["grin", "brave", "open"], priceJudge: ["smug", "brave", "star"], guideMaster: ["smile", "smug", "star"],
  reviewer: ["open", "smile", "wink"], nightGamer: ["sleepy", "teary", "grin"], achievementHunter: ["star", "grin", "smug"],
  indieExplorer: ["open", "smile", "brave"], betaTester: ["star", "open", "smile"], speedrunner: ["open", "brave", "grin"],
  pixelArtisan: ["wink", "smile", "star"],
};

/** 능력치는 1~9 로 자른다 — 카드 칸에 한 자리로 들어가야 한다. */
const STAT_MIN = 1;
const STAT_MAX = 9;
/** 체력 = 바탕 40 + 클래스 + 종족, 10 단위로 맞춘다(카드게임 관례, 시안 app.js). */
const HP_BASE = 40;
const HP_STEP = 10;

export type CrewCard = {
  code: CrewCode;
  no: number;
  race: CrewRaceKey;
  cls: CrewClassKey;
  name: string;
  raceName: string;
  className: string;
  family: CrewFamily;
  mood: Mood;
  hp: number;
  stats: readonly [number, number, number, number];
};

const clampStat = (v: number) => Math.max(STAT_MIN, Math.min(STAT_MAX, v));

function build(ri: number, ci: number): CrewCard {
  const r = CREW_RACES[ri], c = CREW_CLASSES[ci];
  const wr = WORLD.races[r.key], wc = WORLD.classes[c.key];
  const s = wc.base.map((v, i) => clampStat(v + wr.mod[i]));
  return {
    code: `${r.key}.${c.key}`,
    no: ri * CREW_CLASSES.length + ci + 1,
    race: r.key, cls: c.key,
    name: `${c.name} ${r.name}`, raceName: r.name, className: c.name,
    family: c.family,
    mood: CLASS_MOODS[c.key][(ri + ci) % 3],
    hp: Math.round((HP_BASE + wc.hp + wr.hp) / HP_STEP) * HP_STEP,
    stats: [s[0], s[1], s[2], s[3]],
  };
}

export const CREW_CARDS: readonly CrewCard[] = CREW_RACES.flatMap((_r, ri) => CREW_CLASSES.map((_c, ci) => build(ri, ci)));
export const CREW_TOTAL = CREW_CARDS.length;

const BY_CODE = new Map<string, CrewCard>(CREW_CARDS.map((c) => [c.code, c]));

export const isCrewCode = (v: string): v is CrewCode => BY_CODE.has(v);
export const crewCard = (code: CrewCode): CrewCard => BY_CODE.get(code)!;
export const findCrewCard = (code: string): CrewCard | null => BY_CODE.get(code) ?? null;

/** 설명 글: 종족 한 줄 + 클래스 한 줄. 클래스 줄은 종족 순서로 돌려 192장이 모두 다르게. */
export function crewFlavor(card: CrewCard): string {
  const wr = WORLD.races[card.race], wc = WORLD.classes[card.cls];
  const ri = CREW_RACES.findIndex((r) => r.key === card.race);
  return `${wr.who} ${card.className}. ${wc.lines[ri % wc.lines.length]}`;
}

export const padNo = (n: number) => String(n).padStart(3, "0");
