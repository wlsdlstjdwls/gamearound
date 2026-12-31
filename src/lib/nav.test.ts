import { describe, expect, it } from "vitest";
import { isInPlaceNav, isSubScreen, NAV_SECTIONS, resolveNav, trailKind } from "@/lib/nav";

const q = (s = "") => new URLSearchParams(s);

describe("resolveNav", () => {
  it("목록은 전체 게임, sale=1 이어도 전체 게임(할인 게임 칸은 걷었다)", () => {
    expect(resolveNav("/games", q()).sub?.label).toBe("전체 게임");
    expect(resolveNav("/games", q("sale=1&sort=price")).sub?.label).toBe("전체 게임");
  });

  it("게임 상세는 메뉴만 켜고 칸은 켜지 않는다", () => {
    const r = resolveNav("/games/elden-ring", q());
    expect(r.section?.key).toBe("explore");
    expect(r.sub).toBeNull();
  });

  it("라운지 고도화 칸: 플레이테스트, 성장 사다리(2026-11-30)", () => {
    expect([resolveNav("/lounge/playtests", q()).section?.key, resolveNav("/lounge/playtests", q()).sub?.label]).toEqual(["lounge", "플레이테스트"]);
    // 성장 사다리는 띠에 칸이 없다(2026-12-29) — 라운지 홈의 별칭으로 띠가 선다
    expect(resolveNav("/lounge/ladder", q()).sub?.label).toBe("라운지 홈");
  });

  it("긴 경로가 이긴다: /indie/mine 은 내 게임 관리", () => {
    expect(resolveNav("/indie/mine", q()).sub?.label).toBe("내 게임 관리");
    // 인디 게임이 첫 칸이 되어(2026-12-30) 상세에서는 메뉴만 켜고 칸은 켜지 않는다 — 게임 상세와 같은 규칙
    expect([resolveNav("/indie/some-game", q()).section?.key, resolveNav("/indie/some-game", q()).sub]).toEqual(["indie", null]);
  });

  it("통계, 플레이테스트 관리, 광고 걸기와 결제 화면은 모두 내 게임 관리를 켠다", () => {
    for (const path of ["/indie/mine/stats", "/indie/mine/abc/playtest", "/indie/mine/abc/boost", "/indie/mine/plans", "/indie/mine/membership", "/indie/mine/ads", "/indie/mine/payments"]) {
      expect(resolveNav(path, q()).sub?.label).toBe("내 게임 관리");
    }
    expect(trailKind("/indie/mine/plans", resolveNav("/indie/mine/plans", q()).sub)).toBe("back");
    // 고치기(/indie/mine/<id>)도 내 게임 관리
    expect(resolveNav("/indie/mine/abc", q()).sub?.label).toBe("내 게임 관리");
  });

  it("라운지 전체 글은 라운지 홈을 켠다(목업 subOf lga)", () => {
    expect(resolveNav("/lounge/all", q("page=2")).sub?.label).toBe("라운지 홈");
    expect(trailKind("/lounge/all", resolveNav("/lounge/all", q()).sub)).toBeNull();
    // 라운지 글 상세는 여전히 칸을 켜지 않는다
    expect(resolveNav("/lounge/p/abc", q()).sub).toBeNull();
  });

  it("하위 칸 밖 소속 경로와 메뉴 밖 화면", () => {
    expect(resolveNav("/search", q("q=a")).section?.key).toBe("explore");
    // 게임 게시판은 메뉴에서 걷었다(2026-11-16) — 화면은 남아 열리지만 어느 메뉴도 켜지 않는다
    expect(resolveNav("/board/reviews", q()).section).toBeNull();
    expect(resolveNav("/", q()).section).toBeNull();
    // 계정 화면은 메뉴 넷 밖의 내 정보 띠(ACCOUNT_SECTION)에 선다
    expect(resolveNav("/settings", q()).section?.key).toBe("account");
    expect(resolveNav("/settings/devices", q()).sub?.label).toBe("설정");
  });
});

describe("trailKind", () => {
  it("하위 칸 그 자체에는 서지 않는다 — 띠가 같은 말을 한다", () => expect(trailKind("/hall-of-fame", resolveNav("/hall-of-fame", q()).sub)).toBeNull());
  it("내 게임 관리(등록현황)에도 서지 않는다", () => expect(trailKind("/indie/mine", resolveNav("/indie/mine", q()).sub)).toBeNull());
  it("댓글함은 되돌아가기만", () => expect(trailKind("/lounge/comments", resolveNav("/lounge/comments", q()).sub)).toBe("back"));
  it("인디 상세는 되돌아가기만 — 경로 줄은 화면이 게임 이름으로 직접 세운다", () => expect(trailKind("/indie/some-game", resolveNav("/indie/some-game", q()).sub)).toBe("back"));
  it("인디 고치기(/indie/mine/<id>)는 세우지 않는다", () => expect(trailKind("/indie/mine/abc", resolveNav("/indie/mine/abc", q()).sub)).toBeNull());
  it("내 게임 등록, 글쓰기에는 서지 않는다(10-29 경로 줄 걷음)", () => {
    expect(trailKind("/indie/new", resolveNav("/indie/new", q()).sub)).toBeNull();
    expect(trailKind("/lounge/write", resolveNav("/lounge/write", q()).sub)).toBeNull();
  });
  it("계정 화면은 내 정보 띠가 서서 세우지 않는다", () => expect(trailKind("/alerts", resolveNav("/alerts", q()).sub)).toBeNull());
  it("홈은 아무것도 없다", () => expect(trailKind("/", resolveNav("/", q()).sub)).toBeNull());
});

describe("개발자 라운지 칸", () => {
  it("개발일지, 질문/피드백이 라운지 띠에 선다(2026-11-16)", () => {
    expect(resolveNav("/lounge/devlogs", q()).sub?.label).toBe("개발일지");
    expect(resolveNav("/lounge/qna", q()).sub?.label).toBe("질문/피드백");
  });
  it("인원 모집, 개발 팁은 띠에 서지 않는다(2026-11-30 기획안대로)", () => {
    const lounge = NAV_SECTIONS.find((s) => s.key === "lounge");
    expect(lounge?.subs.map((s) => s.label)).toEqual(["라운지 홈", "개발일지", "질문/피드백", "플레이테스트", "내 게임 관리"]);
  });
});

describe("인디 게임 메뉴", () => {
  it("두 칸이다: 둘러보기, 명예의 전당(2026-12-30 네 칸에서 줄임)", () => {
    const indie = NAV_SECTIONS.find((s) => s.key === "indie");
    expect(indie?.subs.map((s) => s.label)).toEqual(["둘러보기", "명예의 전당"]);
    expect(indie?.href).toBe("/indie");
  });
});

describe("인디 상세의 출처(?from=)", () => {
  it("명예의 전당에서 오면 그 칸을 켠다. 슈퍼루키 칸은 걷어서(2026-12-30) 옛 출처는 메뉴만 켠다", () => {
    const hof = resolveNav("/indie/some-game", q("from=hof"));
    expect([hof.section?.key, hof.sub?.label]).toEqual(["indie", "명예의 전당"]);
    const rookies = resolveNav("/indie/some-game", q("from=rookies"));
    expect([rookies.section?.key, rookies.sub]).toEqual(["indie", null]);
  });
  it("등록현황에서 오면 내 게임 관리, 출처가 없거나 모르는 값이면 메뉴만", () => {
    expect(resolveNav("/indie/some-game", q("from=mine")).sub?.label).toBe("내 게임 관리");
    expect(resolveNav("/indie/some-game", q("from=zzz")).sub).toBeNull();
  });
  it("출처는 상세 한 칸에만 먹는다 — 목록, 고치기 화면은 그대로", () => {
    expect(resolveNav("/indie", q("from=hof")).sub?.label).toBe("둘러보기");
    expect(resolveNav("/indie/mine/abc", q("from=hof")).sub?.label).toBe("내 게임 관리");
  });
});

describe("isSubScreen", () => {
  const band = (path: string, q = "") => isSubScreen(path, resolveNav(path, new URLSearchParams(q)).sub);
  it("하위 메뉴 칸 화면에서만 띠가 선다", () => {
    expect(band("/games")).toBe(true);
    expect(band("/games", "sale=1")).toBe(true);
    expect(band("/indie")).toBe(true);
  });
  it("칸의 별칭 화면에도 띠가 선다 — 라운지 전체 글", () => {
    expect(band("/lounge/all")).toBe(true);
  });
  it("칸에 속하지 않은 상세 화면에서는 서지 않는다", () => {
    expect(band("/games/007-first-light")).toBe(false);
    expect(band("/indie/some-game")).toBe(false);
    expect(band("/")).toBe(false);
  });
});

describe("isInPlaceNav", () => {
  it("같은 경로의 주소 조건만 바뀌면 제자리 이동이다", () => {
    expect(isInPlaceNav("/games", "/games?sale=1&sort=discount")).toBe(true);
  });
  it("경로가 갈리면 가는 화면의 loading 을 띄워야 한다", () => {
    expect(isInPlaceNav("/games", "/upcoming")).toBe(false);
    expect(isInPlaceNav("/me", "/wishlist")).toBe(false);
  });
  it("라운지처럼 맨 앞 마디가 같으면 한 묶음이다", () => {
    expect(isInPlaceNav("/lounge", "/lounge/devlogs")).toBe(true);
    expect(isInPlaceNav("/lounge/qna", "/lounge/devlogs")).toBe(true);
  });
});
