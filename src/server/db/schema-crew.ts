// 도감(캐릭터 카드 뽑기) 스키마(docs/기획_캐릭터카드_뽑기_도감_2026-12-11.md 8장).
// 캐릭터 목록 자체는 코드 상수(lib/crew/catalog)다 — 그림이 앱에 있어 목록도 앱과 같이 배포된다. 여기는 회원이 가진 것만 적는다.
// 사람이 쓰는 세계라 크롤러가 건드리지 않는다. 파일을 가른 이유는 schema.ts 의 다른 잎 파일과 같다.
import { sql } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { auditColumns } from "./audit";
import { users } from "./schema";

/**
 * 팩 종류(기획서 4장). welcome: 첫 방문 5개, daily: 오늘의 팩, sale: 찜한 게임 가격 알림, pick: 별로 바꾼 고르는 팩.
 * 라운지 팩, 테스트 팩은 2차라 아직 값을 두지 않는다(enum 은 나중에 ADD VALUE 로 늘린다).
 */
export const crewPackKindEnum = pgEnum("crew_pack_kind", ["welcome", "daily", "sale", "pick"]);
export type CrewPackKind = (typeof crewPackKindEnum.enumValues)[number];

/**
 * 회원이 가진 카드. 캐릭터 하나에 한 줄 — 등급은 새 줄이 아니라 같은 칸의 값이다(기획서 5.1).
 * 2026-12-14 fitin 등급 사다리, 시크릿 색(0124): 등급(grade 0 일반, 1 레어, 2 에픽)을 더하고, 시크릿 색은 따로 한 줄이다 —
 * 같은 캐릭터의 오리지널과 시크릿이 등급을 따로 쌓아서 기본 키가 (회원, 코드, 시크릿) 이다.
 */
export const crewCards = pgTable(
  "crew_cards",
  {
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    /** lib/crew/catalog 의 CrewCode("human.warrior"). 목록에 없는 코드가 들어오지 않게 쓰기 경로가 거른다 */
    code: text("code").notNull(),
    /** 레어 이상인가(grade >= 1). grade 이전 화면, 질의가 읽던 값이라 쓰기 경로가 grade 와 같이 맞춘다 */
    rare: boolean("rare").default(false).notNull(),
    /** 가장 높은 등급(lib/crew/grades). 오르기만 한다 */
    grade: smallint("grade").default(0).notNull(),
    /** 시크릿 색 카드인가. 오리지널과 다른 줄이다 */
    shiny: boolean("shiny").default(false).notNull(),
    /** 처음 얻은 길(팩 종류 또는 "first": 첫 카드). 도감에서 "어디서 얻었나" 를 보여 줄 때 쓴다 */
    via: text("via").notNull(),
    rareAt: timestamp("rare_at", { withTimezone: true }),
    ...auditColumns(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.code, t.shiny] })],
);

/**
 * 받은 팩과 연 결과. 오늘의 팩도 열 때 줄을 만든다 — 근거 키(날짜#순번)의 유일 제약이 하루 두 개를 넘지 않게 막는다.
 * 같은 근거(같은 가격 알림, 같은 날의 오늘의 팩)로 두 번 주지 않는 일은 (user_id, kind, grant_key) 유일 제약이 한다(기획서 9장).
 */
export const crewPacks = pgTable(
  "crew_packs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    kind: crewPackKindEnum("kind").notNull(),
    /** 지급 근거. welcome#1, daily:2026-12-11#2, sale:{게임 id}:{한국 날짜}, pick:{시각} */
    grantKey: text("grant_key").notNull(),
    /** 이 시각이 지나면 열 수 없다. 오늘의 팩은 그날 자정(한국 시간) */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    /** 연 결과 카드 코드와 레어 여부, 중복이라 받은 별. 연출과 기록에만 쓴다 — 가진 카드의 기준은 crew_cards 다 */
    resultCode: text("result_code"),
    resultRare: boolean("result_rare"),
    resultStars: integer("result_stars"),
    /** 결과 등급, 시크릿 색이었나(0124) */
    resultGrade: smallint("result_grade"),
    resultShiny: boolean("result_shiny"),
    ...auditColumns(),
  },
  (t) => [
    uniqueIndex("crew_packs_grant_uq").on(t.userId, t.kind, t.grantKey),
    index("crew_packs_unopened_idx").on(t.userId, t.expiresAt).where(sql`${t.openedAt} is null`),
  ],
);

/** 회원별 별, 프로필 카드. 이 줄이 있으면 도감을 한 번 연 회원이다(첫 방문 팩, 첫 카드를 이미 받았다). */
export const crewWallets = pgTable("crew_wallets", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  /** 중복 카드로 모은 별. 음수가 되지 않게 쓰기 경로가 조건부 UPDATE 로 뺀다 */
  stars: integer("stars").default(0).notNull(),
  /** 프로필로 정한 카드 코드. 가진 카드만 들어온다 */
  profileCode: text("profile_code"),
  /** 프로필 카드를 시크릿 색으로 보일지(0124). 그 시크릿 카드를 가진 경우만 참이 된다 */
  profileShiny: boolean("profile_shiny").default(false).notNull(),
  /**
   * 사진이 있어도 캐릭터를 보일지(기획서 7.3). 사진이 없는 회원은 이 값과 상관없이 캐릭터가 보인다 —
   * "사진이 없으면 첫 카드가 저절로 프로필" 을 따로 쓰기 없이 지키려고 읽는 쪽(lib/crew/avatar)이 정한다
   */
  preferCrew: boolean("prefer_crew").default(false).notNull(),
  ...auditColumns(),
});
