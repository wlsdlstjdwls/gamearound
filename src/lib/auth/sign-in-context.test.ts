import { describe, expect, it } from "vitest";
import { gateReasonOf, signInContextOf } from "@/lib/auth/sign-in-context";

describe("signInContextOf", () => {
  it("인디 등록, 내 인디 게임 쪽 주소면 indie", () => {
    expect(signInContextOf("/indie/new")).toBe("indie");
    expect(signInContextOf("/indie/new?from=hub")).toBe("indie");
    expect(signInContextOf("/indie/mine/abc/boost")).toBe("indie");
  });
  it("이름만 비슷한 주소, 그 밖의 주소는 default", () => {
    expect(signInContextOf("/indie/newest")).toBe("default");
    expect(signInContextOf("/indie/some-game")).toBe("default");
    expect(signInContextOf("/")).toBe("default");
  });
});

describe("gateReasonOf", () => {
  it("동작 이름의 종류로 이유를 고른다", () => {
    expect(gateReasonOf("wish:g1")).toBe("wish");
    expect(gateReasonOf("wish-card:game:elden-ring")).toBe("wish");
    expect(gateReasonOf("alert:g1:headbar")).toBe("alert");
    expect(gateReasonOf("reply:p1:c1")).toBe("comment");
    expect(gateReasonOf("indie-follow:u1")).toBe("follow");
  });
  it("모르는 종류, 빈 값은 default", () => {
    expect(gateReasonOf("mystery:1")).toBe("default");
    expect(gateReasonOf(null)).toBe("default");
  });
});
