// 그림 부품의 모양. 종족은 몸, 머리, 얼굴 자리를 정하고, 클래스는 그 자리에 옷, 모자, 소품을 건다.

import type { FaceSpot, Mood } from "@/lib/crew/art/face";
import type { Mat } from "@/lib/crew/art/materials";
import type { Grid, Paint } from "@/lib/crew/art/pixel";

export type Hand = { x: number; y: number };

export type RaceArt = {
  /** 머리 맨 위 줄 */
  T: number;
  /** 모자가 걸리는 머리 폭 */
  hx0: number;
  hx1: number;
  /** 머리띠, 고글이 따라갈 재료 */
  headMats: readonly Mat[];
  skin: Mat;
  E: FaceSpot;
  /** 오른손, 왼손 */
  R: Hand;
  L: Hand;
  /** 작은 원에서 쓸 범위(32 기준 viewBox) */
  crop: string;
  /** 사람 모양 몸이 있어 클래스 옷을 입는가(슬라임, 유령은 아니다) */
  clothed: boolean;
  back?: (g: Grid) => void;
  body: (g: Grid) => void;
  head: (g: Grid) => void;
  top?: (g: Grid) => void;
  face: (o: Paint, mood: Mood) => void;
};

/** 클래스 그림이 받는 종족 정보. key 는 종족마다 다르게 그려야 하는 예외(공략 장인 안경)에만 쓴다. */
export type RaceRef = RaceArt & { key: string };

export type ClassArt = {
  /** 표정 후보 셋. 종족과 클래스 번호로 하나를 고른다(같은 클래스라도 종족마다 표정이 달라진다). */
  moods: readonly [Mood, Mood, Mood];
  cloth: (g: Grid, r: RaceRef) => void;
  hat: (g: Grid, r: RaceRef) => void;
  prop: (g: Grid, r: RaceRef) => void;
  detail: (o: Paint, r: RaceRef) => void;
};
