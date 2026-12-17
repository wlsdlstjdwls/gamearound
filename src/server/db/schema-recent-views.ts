// 회원의 "최근 본 게임"(2026-12-17 사용자 "로그인한 회원은 기기 아니고 계정에 속하게"). 찜 목록 화면의 최근 본 게임 탭이 읽는다.
//
// 손님은 브라우저에만 쌓고(components/recent-viewed), 회원은 이 표에 쌓는다 — 다른 기기에서 로그인해도 같은 목록이다.
// 손님일 때 쌓인 브라우저 목록은 회원이 그 탭을 처음 열 때 이 표로 옮기고 브라우저에서 지운다.
//
// 게임과 인디 게임을 한 표에 둔다: 둘을 한 줄로 섞어 본 순서대로 세우는 목록이라, 표가 둘이면 읽을 때마다 합쳐 다시 줄 세워야 한다.
// 그래서 ref_id 에 외래키를 걸지 않는다(가리키는 표가 kind 마다 다르다). 지워진 게임, 내려간 글은 읽을 때 이어 붙지 않아 저절로 빠진다.
// 제목, 표지는 담지 않는다 — 읽을 때 지금 값을 붙인다(게임 이름, 표지가 바뀌어도 목록이 낡지 않는다).
// 회원이 탈퇴하면 같이 지워진다(ON DELETE CASCADE). 한 사람에 최대 RECENT_VIEWED_MAX 줄만 남긴다(services/recent-views).
import { index, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./schema";

export const recentViews = pgTable("recent_views", {
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  /** "game" | "indie"(lib/recent-viewed 의 RecentViewed["kind"]) */
  kind: text("kind").notNull(),
  /** games.id 또는 indie_posts.id */
  refId: uuid("ref_id").notNull(),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.kind, t.refId] }),
  index("recent_views_user_viewed_idx").on(t.userId, t.viewedAt),
]);
