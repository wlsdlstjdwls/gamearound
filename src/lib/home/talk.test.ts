import { describe, expect, it } from "vitest";
import {
  HOME_TALK_HOLD_MS,
  HOME_TALK_STEP_MS,
  HOME_TALK_TYPE_CHAR_MS,
  HOME_TALK_TYPE_MAX_MS,
  nextTalkGame,
  nextTalkStep,
  readHomeVersion,
  talkDelay,
  talkLine,
  typedCount,
} from "./talk";

describe("talkLine", () => {
  it("줄바꿈과 겹친 공백을 한 칸으로 접는다", () => {
    expect(talkLine("  음악이\n\n정말   좋아요 ")).toBe("음악이 정말 좋아요");
  });
  it("길면 끊고 말줄임을 붙인다", () => {
    expect(talkLine("가나다라마바사", 4)).toBe("가나다라…");
  });
  it("딱 맞으면 그대로 둔다", () => {
    expect(talkLine("가나다라", 4)).toBe("가나다라");
  });
});

describe("nextTalkStep", () => {
  const counts = [3, 1, 2];
  it("의견이 남았으면 하나 더 세운다", () => {
    expect(nextTalkStep({ game: 0, shown: 1 }, counts)).toEqual({ game: 0, shown: 2 });
  });
  it("다 섰으면 다음 게임의 첫 의견으로 간다", () => {
    expect(nextTalkStep({ game: 0, shown: 3 }, counts)).toEqual({ game: 1, shown: 1 });
  });
  it("마지막 게임 다음은 첫 게임이다", () => {
    expect(nextTalkStep({ game: 2, shown: 2 }, counts)).toEqual({ game: 0, shown: 1 });
  });
  it("게임이 없으면 그대로 둔다", () => {
    expect(nextTalkStep({ game: 0, shown: 1 }, [])).toEqual({ game: 0, shown: 1 });
  });
});

describe("nextTalkGame", () => {
  it("다음 게임의 의견을 한꺼번에 세운다", () => {
    expect(nextTalkGame({ game: 0, shown: 1 }, [3, 2])).toEqual({ game: 1, shown: 2 });
    expect(nextTalkGame({ game: 1, shown: 2 }, [3, 2])).toEqual({ game: 0, shown: 3 });
  });
});

describe("talkDelay", () => {
  it("의견이 남았으면 짧게, 다 섰으면 길게 기다린다", () => {
    expect(talkDelay({ game: 0, shown: 1 }, [2])).toBe(HOME_TALK_STEP_MS);
    expect(talkDelay({ game: 0, shown: 2 }, [2])).toBe(HOME_TALK_HOLD_MS);
  });
});

describe("readHomeVersion", () => {
  it("적힌 값이 없거나 모르는 값이면 새 화면이다", () => {
    expect(readHomeVersion(null)).toBe("new");
    expect(readHomeVersion("x")).toBe("new");
  });
  it("적힌 값을 그대로 읽는다", () => {
    expect(readHomeVersion("old")).toBe("old");
  });
});

describe("typedCount", () => {
  it("처음에는 0 글자, 시간이 갈수록 늘고, 끝나면 전체다", () => {
    expect(typedCount(0, 10)).toBe(0);
    expect(typedCount(HOME_TALK_TYPE_CHAR_MS * 5, 10)).toBe(5);
    expect(typedCount(HOME_TALK_TYPE_CHAR_MS * 10, 10)).toBe(10);
    expect(typedCount(99999, 10)).toBe(10);
  });
  it("긴 글도 정해 둔 시간 안에 끝난다", () => {
    expect(typedCount(HOME_TALK_TYPE_MAX_MS, 60)).toBe(60);
    expect(typedCount(HOME_TALK_TYPE_MAX_MS / 2, 60)).toBe(30);
  });
  it("다 써지는 시간이 다음 의견이 서는 간격보다 짧다", () => {
    expect(HOME_TALK_TYPE_MAX_MS).toBeLessThan(HOME_TALK_STEP_MS);
  });
  it("빈 글은 0 이다", () => {
    expect(typedCount(100, 0)).toBe(0);
  });
});

describe("nextTalkStep, 의견이 없는 게임", () => {
  it("의견 없는 게임으로 넘어가면 0 에서 머물고, 다음에는 그다음 게임으로 간다", () => {
    expect(nextTalkStep({ game: 0, shown: 2 }, [2, 0, 3])).toEqual({ game: 1, shown: 0 });
    expect(nextTalkStep({ game: 1, shown: 0 }, [2, 0, 3])).toEqual({ game: 2, shown: 1 });
  });
});
