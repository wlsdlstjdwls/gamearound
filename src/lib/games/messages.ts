// 게임 상세, 회사 화면의 사용자 문구. "-해요"체, 가운뎃점과 화살표 글자를 쓰지 않는다.
// 문구를 컴포넌트에 흩어 두면 같은 개념이 화면마다 다른 말로 불린다.
import type { CompanyRole, ContentType, DeckCompat, OsFamily, RequirementTier, UpgradeKind } from "@/server/db/schema";

export const COMPANY_ROLE_LABEL: Record<CompanyRole, string> = {
  developer: "개발",
  publisher: "배급",
};

/**
 * 콘텐츠 종류 배지 문구. 본편(game)은 없다 — 게임 화면에 "게임" 이라고 적어 봐야 아무것도 안 말한다.
 * DLC 와 에디션도 자기 상세를 갖는데, 종류를 안 적으면 본편 화면과 구분이 안 돼
 * "이 게임은 왜 1,900원이지" 로 읽힌다.
 */
export const CONTENT_KIND_LABEL: Record<Exclude<ContentType, "game">, string> = {
  /** 사운드트랙, 코스튬, 재화가 전부 이 갈래로 들어온다 — 좁게 "DLC" 라고 적으면 거짓말이 된다(dlcHeading 주석) */
  dlc: "추가 콘텐츠",
  edition: "에디션",
  bundle: "번들",
  demo: "체험판",
  /** 본편에 딸린 것이 아니라 혼자 서는 사운드트랙 상품. 딸린 쪽은 dlc 로 온다 */
  music: "사운드트랙",
  /** 게임이 아닌 앱(영상 편집기, 배경화면 도구). 목록에는 안 나오고 주소로만 열린다 */
  software: "소프트웨어",
};

/**
 * 스팀덱 등급 칩 문구. 밸브가 단언한 값이라 미지원까지 그대로 적는다 —
 * 멀티플레이 칩에서 미지원을 지운 것과 다른 경우다(그쪽은 false 가 "스토어가 안 알려 줌" 을 겸했다).
 * 여기서는 "모름" 이 아예 null 로 와서, 값이 있다는 것 자체가 밸브가 봤다는 뜻이다.
 */
export const DECK_COMPAT_LABEL: Record<DeckCompat, string> = {
  verified: "스팀덱 검증됨",
  playable: "스팀덱 구동 가능",
  unsupported: "스팀덱 미지원",
};

/** 줄 이름이 이미 "스팀덱" 인 자리(game-detail/perf-row)의 값 — 같은 낱말을 두 번 적지 않는다 */
export const DECK_COMPAT_SHORT: Record<DeckCompat, string> = {
  verified: "검증됨",
  playable: "구동 가능",
  unsupported: "미지원",
};

/** 네이티브로 도는 OS 칩. 참인 것만 적는다 — 우회 실행(Proton, 포팅 툴킷)은 우리가 보증할 값이 아니다 */
export const NATIVE_OS_LABEL = {
  mac: "맥 지원",
  linux: "리눅스 지원",
} as const;

/**
 * 한국어 칩. 판마다 다르므로 칩 옆에 그 판의 스토어 이름을 붙인다(components/korean-support-badges).
 * "지원" 은 화면이나 자막 중 하나라도 한국어라는 뜻이다 — 둘을 가르는 스토어가 없어 한 말로 묶는다.
 */
/** 상세 커버 밑 사실 줄의 이름표(ui/fact-row). 값 글자에 갈래 이름이 이미 들어 있어도(스팀덱 미지원) 줄 머리가 먼저 갈래를 말한다 */
/**
 * "PC" 줄은 둘로 갈랐다(2026-11-23 사용자 "PC 라 써 놓고 스팀덱 구동 가능이냐"). 스팀덱은 제 이름표를 갖고 값은 등급만,
 * 운영체제 줄은 네이티브로 도는 OS(윈도우, 맥, 리눅스)다
 */
export const FACT_ROW_LABEL = { genre: "장르", play: "플레이", os: "운영체제", korean: "한국어" } as const;

export const KOREAN_SUPPORT_LABEL = {
  text: "한국어 지원",
  voice: "한국어 음성",
  none: "한국어 미지원",
} as const;

/**
 * 사전예약 배지(lib/games/preorder). "예약 구매" 가 아니라 "사전예약" 인 이유: 한국 스토어와 매장이 다 이 말을 쓴다.
 * 말풍선 문구는 배지가 무엇을 근거로 섰는지 말한다 — 우리 판정이 아니라 스토어가 출시 전에 값을 붙였다는 사실이다.
 */
export const PREORDER_LABEL = "사전예약";

/** 출시까지 남은 날(lib/games/release-left). 출시 예정 카드의 큰 글자다 — 사실만 적는다("곧 나와요" 같은 말을 붙이지 않는다) */
export const UPCOMING_LEFT_MESSAGES = {
  today: "오늘 출시",
  tomorrow: "내일",
  days: (n: number) => `${n}일 뒤`,
  weeks: (n: number) => `${n}주 뒤`,
  months: (n: number) => `약 ${n}개월 뒤`,
} as const;
/** 출시 당일 표지(ui/release-today-mark). 날짜 글자만으로는 "오늘" 인지 셈해야 알았다(2026-11-19 사용자) */
export const RELEASE_TODAY_LABEL = "오늘 출시";
/** 가격 그래프의 출시일 세로선 이름표(price-chart). 그 앞 구간은 PREORDER_LABEL 로 덮는다 */
export const PRICE_CHART_RELEASE_LABEL = "출시";
export const PREORDER_HINT = "출시 전이지만 이 스토어에서 지금 예약 구매할 수 있어요";

/**
 * 상세 값 자리의 예약 안내(2026-10-06, 사용자 지적: "사전예약인지 플랫폼에 다니까 모르겠던데").
 * 배지가 스토어 줄에만 있으면 화면 맨 위의 큰 값이 "지금 살 수 있는 값" 으로 읽힌다 — 언제 받는지를 값 바로 밑에서 말한다.
 */
export const preorderHeadlineNote = (date: string) => `${date} 출시 예정 | 지금 예약 구매할 수 있어요`;

/** 제목 밑 줄의 출시일. 아직 안 나온 게임에 "출시" 라고만 적으면 이미 나온 것으로 읽힌다 */
export const releaseLineText = (date: string, upcoming: boolean) => `${date} ${upcoming ? "출시 예정" : "출시"}`;

/** 사양표의 OS 이름. "PC" 라고 적지 않는다 — 맥도 리눅스도 PC 다 */
export const OS_FAMILY_LABEL: Record<OsFamily, string> = {
  windows: "윈도우",
  mac: "맥",
  linux: "리눅스",
};

/** 사양 등급. 최소는 "돌아가나", 권장은 "쾌적한가" 에 답한다 */
export const REQUIREMENT_TIER_LABEL: Record<RequirementTier, string> = {
  minimum: "최소",
  recommended: "권장",
};

/** 사양표의 줄 이름. 스토어 라벨(영문)을 그대로 쓰지 않고 우리 말로 적는다 */
export const REQUIREMENT_ROW_LABEL = {
  osText: "운영체제",
  cpuText: "프로세서",
  ramMb: "메모리",
  gpuText: "그래픽",
  vramMb: "비디오 메모리",
  directxText: "DirectX",
  storageMb: "저장공간",
  /*
   * "그 밖에"(note_text)를 표에서 걷었다(2026-09-22, 사용자 물음: "그 밖에 영역은 뭐니?
   * 꼭 필요한건가...?"). 실측하고 답이 나왔다 — 사양 8,799벌 중 6,161벌에 값이 있는데
   * 가장 흔한 것이 "Requires a 64-bit processor and operating system" 1,436건이고,
   * 그 다음이 "Network:: Broadband Internet connection", "Sound Card:: DirectX compatible" 이다.
   * 스팀이 남긴 영문 잡줄이고, 한국어 화면에서 사람이 할 수 있는 일이 없는 말이다.
   * 게다가 사양표에서 유일하게 번역되지 않은 칸이라 그 줄만 튀었다.
   *
   * 값은 지우지 않는다(game_requirements.note_text 그대로) — 언젠가 "SSD 필요" 처럼
   * 쓸모 있는 조각만 골라 쓸 수 있고, 그때 다시 줄을 세우면 된다.
   */
} as const;

/** 내 기기 화면과 폼의 문구 */
export const DEVICE_MESSAGES = {
  heading: "내 기기",
  lead: "등록해 두면 게임 상세에서 이 기기로 돌아가는지 바로 알려줘요.",
  labelHint: "데스크탑과 노트북처럼 여러 대를 등록할 수 있어요.",
  /** 사전에 없는 부품은 판정에서 빠진다는 사실을 미리 말해 둔다 */
  partHint: "적어 두면 우리가 알아볼게요. 모르는 부품이면 그 항목만 판정에서 빠져요.",
  empty: "아직 등록한 기기가 없어요.",
  addHeading: "기기 추가",
  editHeading: "기기 수정",
  primary: "기본 기기",
  makePrimary: "기본으로",
  remove: "지우기",
  /** 비회원 안내. 로그인을 요구하면 이 기능을 아무도 안 쓴다(설계 §4) */
  guestNote: "로그인하면 여러 대를 저장하고 어디서나 같은 판정을 받아요.",
  /** 자동 감지. 버튼 문구가 "다시" 인 이유는 아래 autoFilled 주석에 있다 — 간이 폼은 이미 한 번 읽고 시작한다 */
  detect: "브라우저에서 다시 불러오기",
  /**
   * 폼이 열리자마자 스스로 읽은 결과(2026-09-22). 버튼을 누르게 하지 않는 이유:
   * 누를 이유를 설명해야 누르고, 그 설명을 읽는 사람은 적다. 브라우저가 이미 아는 값이라 비용도 없다.
   * 대신 무엇이 어디서 왔는지는 말해 둔다 — 안 그러면 "내가 안 적은 값이 왜 여기 있지" 가 된다.
   */
  autoFilled: "그래픽과 운영체제는 브라우저에서 읽어 채웠어요. 프로세서와 메모리만 적어 주세요.",
  autoFailed: "이 브라우저는 그래픽을 알려 주지 않아요. 아래 세 칸을 적어 주세요.",
  /**
   * 브라우저가 읽는 그래픽이 **실제 게임용 그래픽이 아닐 수 있다**(2026-09-22, 사용자 지적).
   *
   * 읽는 값 자체는 진짜다 — WebGL 이 내주는 렌더러 문자열은 지금 브라우저가 그림을 그리는
   * 그 장치의 이름이다. 문제는 **어느 장치로 그리느냐** 다: 그래픽이 둘인 노트북에서 브라우저는
   * 대개 전력을 아끼려고 내장(Intel Iris, Radeon Graphics)으로 그린다. 게임은 외장으로 돌아가는데
   * 우리가 받은 이름은 내장인 경우가 생긴다 — 그때 판정은 실제보다 박하다.
   * 그래서 채워는 주되 **고칠 자리라는 것을 옆에 적어 둔다.** 추측으로 외장 이름을 지어내지 않는다.
   */
  gpuHint: "노트북이면 내장 그래픽이 잡힐 수 있어요. 게임용 그래픽이 따로 있으면 바꿔 주세요.",
  cpuHint: "세대까지 적어 주세요. i5 처럼만 적으면 판정에서 빠져요.",
  detectDone: "그래픽과 운영체제를 채웠어요. 나머지는 적어 주세요",
  detectOsOnly: "운영체제만 알아냈어요. 그래픽은 적어 주세요",
  /** 지문 방지 설정이나 사파리에서는 확장이 막힌다. 실패를 고장처럼 말하지 않는다 */
  detectFailed: "이 브라우저에서는 못 읽어요. 직접 적어 주세요",
  /** 메모리를 안 채우는 이유를 사람에게도 말해 둔다 — 안 그러면 "왜 저것만 비나" 가 된다 */
  detectRamNote: "메모리는 브라우저가 8GB 까지만 알려 줘서 채우지 않아요.",
} as const;

/** 판정 결과 문구. 단정하지 않는다 — 스토어가 적어 둔 값을 견준 결과일 뿐이다(설계 §6) */
export const VERDICT_LABEL = {
  below_minimum: "최소 사양에 못 미쳐요",
  meets_minimum: "최소 사양을 넘어요",
  meets_recommended: "권장 사양을 넘어요",
  unknown: "판정할 수 없어요",
} as const;

/**
 * 제목 옆 한 마디(2026-09-22, 사용자 지정). 위의 VERDICT_LABEL 과 다른 말을 쓰는 이유:
 * 저쪽은 결론 면 안에서 문장으로 서고("최소 사양을 넘어요"), 이쪽은 제목 옆 배지라 명사형이 짧게 붙어야 한다.
 * "판정할 수 없어요" 에 해당하는 말이 없는 것은 그때 배지 자체를 안 세우기 때문이다(verdict-note).
 */
export const VERDICT_SHORT_LABEL = {
  /** "미달" 이 아니라 "미충족" 이다(2026-09-22, 사용자 지정) — 아래 below 와 같은 말을 써야
      배지와 부위 표가 한 화면에서 두 낱말로 갈리지 않는다 */
  below_minimum: "최소 사양 미충족",
  meets_minimum: "최소 사양 충족",
  meets_recommended: "권장 사양 충족",
  unknown: "판정 불가",
} as const;

export const VERDICT_PART_LABEL = {
  cpu: "프로세서",
  gpu: "그래픽",
  ram: "메모리",
  storage: "저장공간",
} as const;

export const COMPAT_MESSAGES = {
  /** 2026-11-23 사용자 "문구 수정" — 옆 칸 "구동 사양" 과 같은 명사 꼴로. 판정 한 마디(사양 충족 등)가 한 줄에 같이 서는 길이다 */
  heading: "내 PC 구동 확인",
  /** 기기를 아직 안 고른 사람에게 */
  cta: "기기 여러 대 관리하기",
  /** 첫 줄 안내는 없앴다(2026-09-22, 사용자 지정) — 칸 이름과 버튼이 이미 무엇을 하는 자리인지 말한다 */
  check: "확인하기",
  /**
   * 판정 기기 줄(2026-11-23 사용자 "서비스 기획 관점에서 개선, 정보 입력이 없어진 건가").
   * 기기를 한 번 적으면 입력 칸이 사라지고 무엇으로 판정했는지, 어디서 고치는지가 안 보였다 — 판정 위에 늘 한 줄로 세운다
   */
  judgedWith: "판정 기기",
  /** 사양표 맨 오른쪽 칸 머리(2026-11-23 판정과 사양표 합침) */
  mineColumn: "내 PC",
  changeSpec: "사양 수정",
  cancel: "취소",
  /** 기기가 없을 때 판정 기기 줄 — 입력은 팝업 단추가 연다 */
  noDevice: "아직 입력한 사양이 없어요.",
  enterSpec: "사양 입력",
  sheetTitle: "내 PC 사양",
  /** 한 부위라도 못 본 경우. 조용히 통과시키지 않는다 */
  partial: "일부 항목은 확인하지 못했어요.",
  /**
   * 판정의 기준(2026-09-22, 사용자 결정). 전에는 이 자리에 "실제 구동은 게임 설정과 기기 상태에 따라
   * 달라요" 가 있었다 — 맞는 말이지만 읽는 사람이 할 수 있는 일이 없는 말이었다. 모든 판정에
   * "다를 수 있어요" 를 붙이면 판정이 아무것도 말하지 않는 것과 같다.
   *
   * 그래서 면책 대신 **기준을 못 박는다**. 옵션을 말하지 않으면 "돌아간다" 가 사람마다 다른 뜻이 된다 —
   * 누구는 최저 옵션 30프레임을, 누구는 평옵 60프레임을 생각한다. 스토어가 최소, 권장을 적을 때
   * 업계가 쓰는 통념이 아래 두 줄이고, 우리 판정도 그 통념 위에 선다.
   */
  basis: [
    { label: "최소 기준", value: "1080p 낮은 옵션 30프레임" },
    { label: "권장 기준", value: "1080p 평균 옵션 60프레임" },
  ],
  unknownPart: "미확인",
  meets: "충족",
  /** "모자람" 에서 바꿨다(2026-09-22, 사용자 지정) — 옆 칸이 "충족" 이라 그 반대말이 서야 한 쌍으로 읽힌다 */
  below: "미충족",
  /**
   * 결론 밑 한 줄 — "그래서 뭘 보라는 건가" 에 답한다(2026-09-21).
   *
   * 부위 표만 있던 때는 판정이 "최소 사양을 넘어요" 한 줄이고 그 아래 네 줄이 충족, 충족, 충족,
   * 확인 못 함이었다. 읽는 사람은 네 줄을 다 훑어야 어디가 걸리는지 알았다 — 그 일을 우리가 한다.
   * 항목 이름을 앞에 두고 조사를 안 붙이는 이유: "그래픽이" 와 "메모리가" 가 섞이면 목록마다
   * 조사를 골라야 하는데, 그 규칙을 문구 함수에 넣으면 문구가 로직이 된다.
   */
  /* 부위별 판정의 근거 문구 둘(`need`, `mine`)을 지웠다(2026-09-22, 사용자 지정).
     요구값은 옆 기둥의 사양표가 이미 적고, 내 값은 항목 이름 바로 옆에 숫자로만 선다 —
     남은 값이 하나뿐이라 "내 기기" 라는 말머리가 붙을 이유도 없어졌다(compat-section 주석). */
  /** 왜 못 봤는지. "미확인" 만 적으면 우리 잘못인지 기기 쪽인지 알 수 없다.
   *  스토어가 사양을 안 적은 경우의 한마디("스토어가 안 적었어요")는 2026-10-07 에 걷었다(사용자 지정) — 남의 탓을 적는 말로 읽혔다 */
  whyNoDevice: "사양을 입력해 주세요.",
  whyUnknownModel: "사전에 없는 부품이에요",
  /**
   * 네이티브 빌드 안내(설계 §5). 사양을 견주기 전에 답해야 하는 질문이라 문구를 따로 둔다.
   * "없어요" 와 "모르겠어요" 를 가려 말한다 — 스토어가 없다고 한 것과 아무 말 안 한 것은 다르다.
   */
  nativeNo: (os: string) => `이 게임은 ${os} 빌드가 없어요.`,
  nativeYesNoSpec: (os: string) => `${os} 에서 돌아가요. 다만 스토어가 ${os} 사양을 따로 적어 두지 않았어요.`,
  nativeUnknown: (os: string) => `${os} 사양이 없어요. 스토어가 ${os} 지원 여부를 알려 주지 않았어요.`,
} as const;

/**
 * 목록의 "내 기기" 필터 문구 — 설계 문서 §7 의 3단계.
 * 칩 문구가 "돌아가요" 인 이유: 이 필터가 답하는 것은 쾌적함이 아니라 구동 여부다(최소 사양만 본다).
 */
export const RIG_FILTER_MESSAGES = {
  group: "내 기기",
  chip: "내 기기로 돌아가요",
  setup: "내 기기 적기",
  edit: "기기 수정하기",
  lead: "기기를 적어 두면 돌아가는 게임만 골라 볼 수 있어요. 로그인 없이도 돼요.",
  /** 적기는 적었는데 부품을 하나도 못 알아본 경우. 조용히 안 걸린 채로 두지 않는다 */
  unmatched: "적어 주신 부품을 못 알아봤어요. 다른 이름으로 적어 보세요.",
  /** 사양을 아직 모으지 못한 게임은 이 필터에서 빠진다는 사실을 숨기지 않는다 */
  note: "사양을 아는 PC 게임만 이 조건으로 걸러요.",
} as const;

/**
 * 목록 기둥의 "조건" 무리 문구.
 *
 * "무료 게임 제외" 가 아니라 "무료 제외" 인 이유: 기둥 폭이 232px 이고 칩이 한 줄에 서야 한다.
 * 무리 이름("조건")이 이미 거르는 자리임을 말하므로 칩은 무엇을 빼는지만 말하면 된다.
 */
export const GAMES_FILTER_MESSAGES = {
  hideFree: "무료 제외",
  /** 자막만 있어도 켠다 — 음성까지 가르는 스토어가 적다(상세 칩이 화면, 음성을 따로 보여 준다) */
  korean: "한국어 지원",
  /** 할인 중인 게임만. "할인 게임" 메뉴를 걷고 전체 게임의 조건으로 옮겼다(2026-12-30 사용자 "전체 게임에서 필터 추가하면 되잖아") */
  onSale: "할인 중",
  /*
   * 켜고 끄는 칩의 상태를 말로 적은 짝. 화면에는 네모와 체크로만 서 있어(ui/chip 의 ChipCheck)
   * 읽어 주는 기기에는 글자가 없다 — 칩 안 sr-only 로만 쓴다.
   */
  toggleOn: "적용 중, 누르면 해제해요",
  toggleOff: "누르면 적용해요",
  /** 좁은 화면의 여는 단추이자 시트 머리. 한 낱말인 이유는 game-filters/index 머리 주석에 있다 */
  sheetTitle: "필터",
  /** 시트 바닥. "닫기" 가 아니라 "결과 보기" 인 이유: 닫는 것이 목적이 아니라 고른 결과를 보는 것이 목적이다 */
  sheetDone: "결과 보기",
  /** 목록 위 가로 막대(game-filters/bar, 기획서 v2.0 S-02) */
  listSearchLabel: "이 목록에서 게임 이름 검색",
  listSearchPlaceholder: "이 목록에서 게임 이름 검색",
  genreLabel: "장르",
  allGenres: "전체 장르",
  platformLabel: "플랫폼",
  allPlatforms: "전체 플랫폼",
  sortLabel: "정렬",
  reset: "필터 초기화",
  topGenres: "요즘 많이 찾는 장르",
  /**
   * 결과 줄 왼쪽 안내(목업 목록 머리, 기획서 v2.0 p8 "전역 검색과 별개로 현재 목록에만 적용").
   * 머리띠 검색창과 이 막대의 검색창이 둘 다 서 있어, 어느 쪽이 무엇을 거르는지 말해 두지 않으면 헷갈린다
   */
  /** 결과 줄 오른쪽 건수(목업 "N개 결과") */
  resultCount: (n: number) => `${n.toLocaleString("ko-KR")}개 결과`,
} as const;

/** 자식 화면에서 본편으로 돌아가는 줄. 부모를 아는 자식에게만 보인다 */
export const PARENT_LINK_LABEL = "본편";

/** 목록 화면(스크롤 페이징) 문구 */
export const GAMES_LIST_MESSAGES = {
  loadingMore: "더 불러오는 중이에요",
  loadFailed: "더 불러오지 못했어요.",
  retry: "다시 시도",
  /** 끝을 말해 주지 않으면 사람이 바닥에서 계속 기다린다 */
  listEnd: "목록의 끝이에요",
} as const;

export const GAME_MESSAGES = {
  /** 회사 엔티티가 아직 없을 때 — 결함처럼 보이지 않게 조용한 문구를 쓴다 */
  /**
   * "DLC" 라고 적지 않는다(2026-09-16). 이 칸에는 확장팩만 오지 않는다 —
   * 코스튬 4,895건, 사운드트랙 580건, 재화 208건이 같은 칸에 들어 있다.
   * 사운드트랙을 DLC 라고 부르면 틀린 말이고, "추가 콘텐츠" 는 셋 다 참이다.
   */
  dlcHeading: "추가 콘텐츠",
  /** 상세 가격 비교 머리의 여는 단추(dlc-list 의 DlcSheetButton). 건수를 같이 적어 열기 전에도 몇 개인지 보인다 */
  dlcButton: (n: number) => `추가 콘텐츠 ${n}개`,
  /** 목록은 아직인데 스토어가 "추가 콘텐츠 있음"이라고만 알려준 경우 */
  dlcKnownButUnlisted: "추가 콘텐츠가 있어요. 목록은 아직 모으는 중이에요.",
  /** 있다는 것은 알지만 스토어에서 값을 아직 확인 못 한 추가 콘텐츠 줄(DlcDto.uncheckedPlatforms) */
  dlcPriceUnchecked: "가격 확인 전",
  dlcNone: "지금은 확인된 추가 콘텐츠가 없어요.",
  /** 에디션, 기종 변형 칸. "에디션, 기종별 판" 으로 둘을 함께 적었다가 2026-10-07 에 걷었다(사용자: 문구가 구리다).
   *  "PS4 & PS5 버전" 류도 행 이름이 스스로 말한다 — 제목이 그걸 미리 설명할 필요가 없었다 */
  editionHeading: "에디션",
  /** 그 플랫폼에 이 게임 행이 없는 자리(플랫폼 정보의 빈 타일). 2026-10-07 "서비스 확인 중이에요" 로 바꿨다가
   *  2026-10-27 되돌렸다(사용자: "출시하지 않는 플랫폼은 동일하게 서비스 안 한다고"). "확인 중" 은 끝나지 않는 기다림으로 읽혀
   *  콜 오브 듀티 상세의 빈 Nintendo 카드가 고장처럼 보였다. 출시 예정인 플랫폼은 행이 있어 이 타일이 아니라 출시 예정 카드가 선다 */
  // 2026-11-18 사용자 지정 "서비스하지 않습니다" — 이 두 줄만 -습니다체다(사용자 "습니다/합니다 체로"). 빈 카드 안 한 줄이라 단정한 말이 낫다
  storeAbsent: "서비스하지 않습니다.",
  /** 좁은 화면에서 안 파는 플랫폼을 카드 대신 한 줄로 모을 때의 머리말(platform-prices/prices, 2026-11-20 사용자 "뒤로 밀고 1행으로 간단하게") */
  storeAbsentHead: "서비스하지 않는 플랫폼",
  /** 스토어는 찾았는데 값을 아직 못 받은 자리. 전에는 "-" 한 글자라 0원인지 고장인지 몰랐다 */
  // 2026-11-18 사용자 "습니다/합니다 체로". "확인 중" 은 끝나지 않는 기다림으로 읽혀(storeAbsent 주석) 사실만 말한다
  pricePending: "아직 가격 정보가 없습니다",
  patchHeading: "패치 기록",
  /** 요약 바에 최저가 말고는 아직 아는 값이 없을 때. 빈 칸을 "-" 로 채우는 대신 한 줄로 말한다 */
  summaryPending: "플레이타임과 평점은 아직 파밍 중이에요.",
  /** 출시 전 게임의 평점 자리(기획서 v2.0 S-05: 평점은 출시작만) */
  scoresAfterRelease: "출시 후 평점이 표시돼요.",
  /**
   * 기록상 최저가 칸. "역대" 라고 쓰지 않는다 — 우리가 본 기간은 스냅샷을 쌓기 시작한 뒤뿐이고
   * 그 전 가격은 알 수 없다. "기록" 은 그 한계를 문구 안에 담는 말이다.
   */
  recordedLowLabel: "기록 최저가",
  /**
   * 역대 최저가 배지(카드, 상세 가격 칸). 기록이 60일 넘게 쌓인 상품에만 붙는다(lib/games/historic-low) —
   * 그 조건이 "역대" 를 말할 근거라 "기록 기준" 같은 단서는 달지 않는다(2026-11-11 사용자 지정)
   */
  historicLowLabel: "역대 최저가",
  /** 카드에 올렸을 때 뜨는 말풍선의 줄 이름(components/game-card-tip). 카드에서 걷은 기기 표기와 출시일을 여기서 돌려준다 */
  tipDevices: "기기",
  tipRelease: "출시",
  /** 가격 비교 카드 이름 옆 곁말(platform-prices/tile 의 HeadMarks) */
  historicLowShort: "역대최저가",
  recordedLowNote: (gap: string, at: string) => `지금보다 ${gap} 쌌어요 | ${at}`,
  patchNone: "아직 모은 패치 기록이 없어요.",
  /** 사양표 아래 한 줄은 없앴다(2026-09-22, 사용자 결정) — 표 자체가 "스토어가 적은 값" 이고,
      기준이 필요한 자리는 판정 쪽이다(COMPAT_MESSAGES.basis) */
  requirementHeading: "구동 사양",
  subscriptionHeading: "구독",
  upgradeHeading: "업그레이드",
  freeUpgradeNote: "원본을 가지고 있어야 해요.",
} as const;

/**
 * 시간당 가격 문구.
 *
 * 눈금의 기준선을 "평균"이라 부르지 않는 이유: 우리가 쓰는 값은 중간값이다.
 * 5,000시간짜리 몇 개가 평균을 통째로 끌고 가서 백분위를 쓰기로 했는데,
 * 화면에서만 평균이라 부르면 읽는 사람이 다른 계산을 상상한다.
 */
export const PER_HOUR_MESSAGES = {
  heading: "시간당 가격",
  unit: "/시간",
  basis: "메인 스토리 기준",
  medianTick: "중간",
  meTick: "이 게임",
  axisStart: "싼 쪽",
  axisEnd: "비싼 쪽",
} as const;

/** 분포 안에서의 자리. 단정하지 않는 말로 적는다 - 우리가 모은 범위 안에서만 참인 값이다 */
export const PER_HOUR_VERDICT_LABEL = {
  cheap: "싼 편",
  mid: "보통",
  pricy: "비싼 편",
} as const;

/**
 * 눈금 밑 한 줄. 몇 개와 견준 값인지를 밝혀야 "싼 편" 이 말이 된다.
 * 표본이 원화 가격과 플레이타임을 둘 다 가진 게임뿐이라는 사정은 적지 않는다 —
 * 읽는 사람이 할 수 있는 일이 없고, 우리 데이터 사정을 화면에 옮겨 적는 일이다.
 */
export function perHourScopeText(sampleSize: number): string {
  return `게임 ${sampleSize.toLocaleString("ko-KR")}개와 비교했어요.`;
}

/**
 * 구독 칩 문구 — 플랫폼 탭 안에 한 칩씩 선다. 서비스 이름은 구독 레코드가 들고 있고 여기서는 꼬리말만 붙인다.
 * 문장이 아니라 칩인 이유: 이미 그 스토어의 탭 안이라 "어디서" 를 다시 말할 필요가 없다.
 */
export function subscriptionChipText(label: string, orHigher = false): string {
  // orHigher: 같은 서비스의 위 등급으로도 할 수 있다(lib/subscription-tiers). "PS Plus 스페셜 이상"
  // "포함" 은 뺐다(2026-11-23 사용자 "컴팩트하게") — 줄 이름이 이미 "구독" 이다. 서비스 이름은 줄이지 않는다:
  // "Essential" 만 남기면 PS Plus 에센셜과 Game Pass Essential 이 갈리지 않는다(같은 날 사용자가 둘을 헷갈렸다)
  return `${label}${orHigher ? " 이상" : ""}`;
}

/**
 * 업그레이드 한 줄.
 * 유료면 가격을 함께 말한다 — "유료"라는 말만으로는 살지 말지 정할 수 없다.
 */
export function upgradeText(kind: UpgradeKind, toLabel: string, price: string | null): string {
  switch (kind) {
    case "free":
      return `${toLabel} 로 무료 업그레이드할 수 있어요`;
    case "paid":
      return price ? `${toLabel} 업그레이드 ${price}` : `${toLabel} 업그레이드는 유료예요`;
    case "subscription_included":
      return `구독 중이면 ${toLabel} 로 무료 업그레이드할 수 있어요`;
  }
}

/**
 * 출시예정 화면 문구.
 * "미정" 을 세지 않는 이유를 화면에 적는다 — 스토어가 날짜를 주지 않는 게임이 많고
 * (PlayStation 은 아예 주지 않는다) 그 사정을 숨기면 목록이 비어 보이는 것으로만 읽힌다.
 */
export const UPCOMING_MESSAGES = {
  title: "출시 예정",
  note: "한국 스토어 기준이에요",
  /** 화면에서는 뗐다(2026-09-22, 사용자 지정) — 검색결과, SNS 카드의 설명으로만 남는다 */
  lead: "곧 나올 게임을 가까운 날짜부터 보여드려요. 스토어가 날짜를 밝힌 게임만 담겨요.",
  empty: "아직 날짜가 밝혀진 게임이 없어요.",
  /** 목록 안 조건(검색, 장르, 플랫폼)에 맞는 게임이 없을 때 */
  emptyFiltered: "조건에 맞는 출시 예정 게임이 없어요. 필터를 바꿔 보세요.",
  /** 달 머리 아래 첫 줄(2026-10-07, 사용자: "그 달에 GTA 같은 인기 유망주가 상단에") */
  /**
   * 달 이름을 적는다("1월의 기대작"). "이달의 기대작" 이었는데, 이달에 남은 출시작이 없으면 가장 가까운 달로 넘어가
   * 12월 말에 1월 게임이 "이달" 아래 섰다(2026-12-30 사용자 "지금 12월인데 1월 게 나오네?"). key 는 "2027-01"
   */
  picksTitle: (key: string) => `${Number(key.slice(5, 7))}월의 기대작`,
  /** 기대작 아래, 나머지 전부 */
  restTitle: "날짜순 전체",
  /** 달 탭과 따로 서는 DLC 줄(2026-10-12, 사용자: "기다리는 DLC도 좋다") */
  addonsTitle: "기다리는 추가 콘텐츠",
  addonsNote: "인기 게임의 확장팩과 추가 이야기를 날짜순으로 모았어요",
  /** 보기 전환(기획서 v2.0 S-03, 목업). 기본은 월별 */
  viewAll: "전체 보기",
  viewMonth: "월별 보기",
  viewLabel: "보기 방식",
  /** 좁은 화면 달 줄 맨 앞 칩 — 전체 보기로 간다(upcoming-month-nav, 2026-11-20 사용자 "선택할 게 많고 복잡해") */
  monthNavAll: "전체",
  /** 좁은 화면 달 스테퍼(upcoming-month-stepper, 2026-11-20 사용자 "여전히 날짜 선택이 불편" 뒤 고른 이전/다음 단추 안) */
  monthPrev: "이전 달",
  monthNext: "다음 달",
  /** 전체 보기에서 오른쪽 단추 — 월별 보기의 첫 달로 간다 */
  monthFirst: "첫 달 보기",
  monthSheetTitle: "달 고르기",
  /** 가운데 이름 단추의 낭독 이름. 누르면 달 목록 시트가 열린다 */
  monthSheetOpen: (current: string) => `${current}, 달 목록 열기`,
  monthAllCenter: "전체 출시 예정",
  leadMonth: "기대하는 게임의 출시일을 월별로 모아 보세요.",
  leadAll: "출시 예정 게임을 가까운 날짜부터 한눈에 모아 보세요.",
  /** 출시일 미정 상자(기획서 v2.0 4.4, 목업 월별 보기 아래). 날짜 칸에는 tbaDay 가 선다 */
  tbaTitle: "출시일 미정",
  tbaNote: "일정이 공개되면 월별 일정에 자동으로 표시돼요.",
  tbaDay: "미정",
} as const;

/** 미정 상자 제목 옆 건수. 넘치는 몫은 건수로만 알린다(services/games/upcoming 의 UPCOMING_TBA_LIMIT) */
export function upcomingTbaCountText(total: number): string {
  return `미정 게임 ${total.toLocaleString("ko-KR")}개`;
}

/** 추가 콘텐츠 카드의 부제 — 무엇에 붙는 콘텐츠인지. DLC 제목만으로는 본편을 모르는 게 흔하다("DayZ Badlands" 는 알아도 "Kinship" 은 모른다) */
export function upcomingAddonParentText(parentTitle: string): string {
  return `${parentTitle} 추가 콘텐츠`;
}

/** 달 머리 옆 건수. 그 달에 몇 개가 몰려 있는지가 훑는 사람의 다음 질문이다. 2026-10-07 부터 달은 잘리지 않는다 */
export function upcomingCountText(total: number): string {
  return `${total.toLocaleString("ko-KR")}개`;
}

/**
 * 카드의 판정 한 줄(lib/games/saving). 조사를 안 붙이려고 "에서" 로 잇는다 —
 * "Steam이", "Epic Games가" 처럼 스토어 이름마다 받침이 갈린다.
 */
export const SAVING_MESSAGES = {
  line: (store: string, amount: string) => `${store}에서 ${amount} 더 싸요`,
} as const;
