import { describe, expect, it } from "vitest";
import { acronymPattern, ACRONYM_MAX_CHARS, buildPhrasePattern, JS_FLAVOR, matchesAcronym, subsequenceLike } from "./acronym";

const phrase = (p: string, rest: string, title: string) => new RegExp(buildPhrasePattern(p, rest, JS_FLAVOR)!, "iu").test(title);

describe("matchesAcronym", () => {
  it("낱말 첫 글자를 이은 말은 그 제목이다 — 약어를 등록하지 않아도 제목만으로 걸린다", () => {
    expect(matchesAcronym("프풋2", "프리스타일 풋볼 2")).toBe(true);
    expect(matchesAcronym("발게3", "발더스 게이트 3")).toBe(true);
    expect(matchesAcronym("호포웨", "호라이즌 포비든 웨스트 컴플리트 에디션")).toBe(true);
    expect(matchesAcronym("갓오워", "갓 오브 워 라그나로크")).toBe(true);
    expect(matchesAcronym("gta", "Grand Theft Auto V")).toBe(true);
  });

  it("한 낱말에서 여러 글자를 이어 읽어도 된다", () => {
    expect(matchesAcronym("레데리2", "레드 데드 리뎀션 2")).toBe(true);
    expect(matchesAcronym("몬헌와일즈", "몬스터 헌터 와일즈")).toBe(true);
    expect(matchesAcronym("엘든", "엘든 링")).toBe(true);
  });

  it("제목 중간 낱말에서 시작해도 된다", () => {
    expect(matchesAcronym("동숲", "모여봐요 동물의 숲")).toBe(true);
  });

  it("낱말 첫머리가 아닌 글자에서는 시작하지 않는다 — 몬헌이 데몬 헌터에 걸리면 안 된다", () => {
    expect(matchesAcronym("몬헌", "데몬 헌터: 프로 팩")).toBe(false);
    expect(matchesAcronym("몬헌", "몬스터 헌터 와일즈")).toBe(true);
  });

  it("낱말을 통째로 건너뛰지 않는다", () => {
    expect(matchesAcronym("몬헌", "몬스터 서바이버즈: 헌팅 와일즈")).toBe(false);
  });

  it("로마 숫자로 적힌 편 번호를 아라비아 숫자로 찾는다", () => {
    expect(matchesAcronym("디아4", "디아블로 IV")).toBe(true);
    expect(matchesAcronym("gta5", "Grand Theft Auto V")).toBe(true);
    expect(matchesAcronym("디아블로4", "디아블로 IV")).toBe(true);
    expect(matchesAcronym("디아4", "디아블로 III")).toBe(false);
  });

  it("로마 숫자는 따로 떨어진 낱말일 때만 숫자다", () => {
    expect(matchesAcronym("d4", "Divinity")).toBe(false);
    expect(matchesAcronym("문6", "문명 VIP")).toBe(false);
  });

  it("숫자는 낱말 전체가 같아야 한다", () => {
    expect(matchesAcronym("프풋2", "프리스타일 풋볼 2024")).toBe(false);
    expect(matchesAcronym("프풋2", "프리스타일 풋볼 12")).toBe(false);
  });

  it("글자에 붙은 숫자도 받는다", () => {
    expect(matchesAcronym("용같8", "용과 같이8")).toBe(true);
    expect(matchesAcronym("철8", "철권 8")).toBe(true);
  });

  it("글자와 숫자 사이의 낱말을 숫자가 건너뛰지 않는다", () => {
    expect(matchesAcronym("p5r", "Persona 5 Royal")).toBe(true);
    expect(matchesAcronym("p5", "Persona Dancing 5")).toBe(false);
  });

  it("길이가 규칙 밖이면 줄임말로 보지 않는다", () => {
    expect(matchesAcronym("프", "프리스타일 풋볼 2")).toBe(false);
    expect(acronymPattern("프")).toBeNull();
    expect(acronymPattern("가".repeat(ACRONYM_MAX_CHARS + 1))).toBeNull();
    expect(acronymPattern("프풋2")).toContain("[[:alnum:]]");
  });
});

describe("buildPhrasePattern", () => {
  it("풀이는 띄어쓰기만 달라도 맞고, 뒤에 붙은 번호는 줄임말 규칙으로 잇는다", () => {
    expect(phrase("residentevil", "4", "Resident Evil 4")).toBe(true);
    expect(phrase("파이널판타지", "7", "파이널 판타지 VII 리버스")).toBe(true);
    expect(phrase("residentevil", "4", "Resident Evil Village")).toBe(false);
  });

  it("풀이의 글자는 건너뛰지 않는다 — fifa 가 Final Fantasy 에 걸리면 안 된다", () => {
    expect(phrase("fifa", "", "FINAL FANTASY VII REBIRTH")).toBe(false);
    expect(phrase("fifa", "", "FIFA 23")).toBe(true);
  });

  it("풀이는 낱말 첫머리에서 시작한다", () => {
    expect(phrase("diablo", "", "Diablo IV")).toBe(true);
    expect(phrase("ablo", "", "Diablo IV")).toBe(false);
  });
});

describe("subsequenceLike", () => {
  it("글자를 순서대로 잇고 숫자는 뺀다 — 로마 숫자로 적힌 제목에는 그 숫자가 없다", () => {
    expect(subsequenceLike("프풋2")).toBe("%프%풋%");
    expect(subsequenceLike("p5r")).toBe("%p%r%");
  });
});
