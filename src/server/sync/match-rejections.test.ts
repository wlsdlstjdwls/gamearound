// 거절한 상품을 후보에서 빼는 순수 함수만 본다. DB 없음
import { describe, expect, it } from "vitest";
import { pickBestCandidate } from "@/server/sync/match";
import { withoutRejected } from "@/server/sync/match-rejections";

describe("withoutRejected", () => {
  // 2026-12-16 실측: "Call of Duty" 행에서 뗀 PS 상품 10001130 은 여전히 "콜 오브 듀티" 로 검색되면 1.00 으로 맞는다
  const candidates = [
    { externalId: "10001130", title: "Call of Duty", url: "a" },
    { externalId: "999", title: "Call of Duty Collection", url: "b" },
  ];

  it("거절한 상품을 빼면 다음으로 닮은 후보가 최선이 된다", () => {
    expect(pickBestCandidate("Call of Duty", null, candidates)?.candidate.externalId).toBe("10001130");
    const best = pickBestCandidate("Call of Duty", null, withoutRejected(candidates, new Set(["10001130"])));
    expect(best?.candidate.externalId).toBe("999");
  });

  it("후보가 모두 거절됐으면 후보 없음이다", () => {
    expect(pickBestCandidate("Call of Duty", null, withoutRejected(candidates, new Set(["10001130", "999"])))).toBeNull();
  });

  it("거절이 없으면 후보를 그대로 둔다", () => {
    expect(withoutRejected(candidates, new Set())).toBe(candidates);
  });
});
