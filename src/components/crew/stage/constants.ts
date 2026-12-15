// 팩 열기 무대 수치(2026-12-14). fitin-app 의 카드팩 무대(Mobile_CharacterPanel_Stage.ts)에서 사용자가 여러 번 만져 보고
// 확정한 값을 그대로 옮겼다(사용자 "fitin-app 참고해서 한 거 맞냐, 이벤트가 왜 이렇게 다르냐"). 바꿀 때는 그쪽 주석의 사연을 먼저 읽는다.
// 서버 컴포넌트도 읽을 수 있게 "use client" 파일과 떼어 둔다(규약 6장 푸터 사고).

/** 팩 찢기: 이만큼(px) 밀면 끝까지, 80% 넘게 찢고 놓아도 열린다. 아니면 다시 붙는다 */
export const TEAR = {
  fullPx: 190,
  autoOpen: 0.8,
  /** 누르기만 했을 때 저절로 찢기는 시간 */
  tapMs: 420,
  /** 80% 넘게 찢고 놓았을 때 끝까지 가는 시간 */
  snapMs: 160,
  /** 덜 찢고 놓았을 때 다시 붙는 시간 */
  backMs: 420,
  /** 이 거리(px) 안에서 놓으면 누른 것으로 본다 */
  tapSlop: 8,
  /** 찢긴 띠가 기울어지는 최대 각(도) */
  maxTilt: 26,
  /** 찢긴 띠가 날아가는 시간 */
  flingMs: 900,
  /** 찢긴 종잇조각 수 */
  shreds: 18,
} as const;

/** 카드 돌리기: 끄는 만큼 돌고(배율), 놓으면 관성으로 돌다 멈춘다 */
export const SPIN = {
  dragGain: 0.6,
  friction: 0.965,
  /** 뒤집기, 제자리 찾기 속도(한 프레임에 남은 각의 몇 배) */
  flipEase: 0.14,
  settleEase: 0.1,
  /** 이보다 느리면 관성이 끝난 것으로 본다(도/프레임) */
  stopSpeed: 0.4,
  /** 이 거리(px) 안에서 놓으면 누른 것(뒤집기)으로 본다 */
  tapSlop: 6,
  /** 손을 뗀 뒤 "가만히 있음" 이 차오르는 빠르기. 다 차면 카드를 평평한 2D 로 내려 글자를 또렷하게 그린다(fx.applySpin) */
  idleIn: 0.05,
  idleOut: 0.2,
  /** 앞면 각도에 이만큼(도) 다가오면 딱 붙인다 — 0.1도 기운 채 남으면 3D 로 남아 흐려 보였다 */
  snapDeg: 0.3,
} as const;

/** 시간(ms) */
export const TIMING = {
  /** 팩이 열리고 카드가 나오기 시작할 때까지 */
  afterOpen: 120,
  /** 카드가 봉지 안에서 기다렸다 제자리로 커지는 시간, 봉지가 빠지기 시작할 때, 빠지는 시간, 처음 눌림(tear.unwrap, fitin 값. 카드만 1.5초에서 조금 늘렸다) */
  unwrapMs: 1700,
  dropDelay: 300,
  dropMs: 950,
  squashMs: 300,
  /** 공개 뒤 결과 단추를 켜는 때(일반, 큰 등장) */
  readyMs: 700,
  bigReadyMs: 1900,
  /** 공개 뒤 문구가 뜨는 때 */
  captionIn: 250,
  /** 업그레이드: '가진 카드' 로 뒤집히고 두구두구가 시작될 때까지 */
  upgradeDelay: 650,
  /** 두구두구 길이. globals.css --duration-crew-drum 과 같은 값이어야 한다 */
  drumMs: 2200,
  /** 큰 등장: 무대가 어두워졌다가 터질 때까지 */
  bigDelay: 350,
  /** 공개 뒤 둘레 반짝이가 피는 주기. 주기적으로 앞면을 훑던 빛은 뺐다(2026-12-14 사용자 "읽기 피곤하고 흐려 보여") */
  sparkleEvery: 450,
  /** 카드 묶음: 올라온 뒤 첫 카드를 보여 줄 때까지 */
  deckStart: 1400,
  deckFlyMs: 340,
  deckNext: 220,
  deckNextRare: 380,
  /** 레어 차례: 어두워진 뒤 뒤집기 시작, 뒤집는 시간 */
  rareDark: 450,
  rareFlipMs: 700,
  rareSparkEvery: 260,
  /** 결과 모음 카드가 하나씩 놓이는 간격 */
  gridStagger: 70,
} as const;

/** 무대 안 배치(px). 무대는 시트 본문을 꽉 채우고, 카드는 남은 높이에 맞춰 줄어든다(스크롤 없음) */
export const LAYOUT = {
  /** 위: 건너뛰기, 장 수 자리 */
  top: 44,
  bottom: 12,
  /** 카드 아래 문구 두 줄의 높이와 카드 사이 */
  captionH: 56,
  captionGap: 16,
  side: 16,
  cardW: 280,
  packW: 224,
  packH: 330,
  /** 반짝이가 카드 둘레에 피는 거리(카드 반폭, 반높이의 배수) */
  sparkReach: 1.25,
  /**
   * 카드를 돌릴 때 가까워진 쪽 모서리가 원근으로 커지는 몫. 이만큼 자리를 비워 두지 않으면 돌리는 동안
   * 카드가 아래 문구를 덮고 무대 위, 아래 끝에 잘렸다(2026-12-15 사용자 "돌릴 때 UI 깨짐", 390 × 844 실측 약 1.1배)
   */
  spinGrow: 1.12,
} as const;

/** 카드 묶음 넘기기 */
export const DECK = {
  swipePx: 90,
  flickPx: 30,
  flickSpeed: 0.6,
  tapSlop: 8,
  /** 이보다 깊은 카드는 그리지 않는다(9장을 다 그리면 폰에서 무거웠다, fitin 2026-12-10) */
  maxDepth: 3,
  depthY: 16,
  depthScale: 0.05,
  flyX: 560,
  maxTiltY: 28,
  maxTiltX: 18,
  tiltGain: 0.22,
} as const;

/** 두구두구 진동(울림, 쉼, 울림 …). 점점 빨라진다 */
export const DRUM_BUZZ = [20, 260, 20, 220, 20, 180, 20, 150, 20, 120, 20, 95, 20, 75, 20, 58, 20, 44, 20, 32, 20, 24, 20, 18, 20];

/** 반짝이 색 수(globals.css --crew-fx-0 ~ 5) */
export const FX_TONES = 6;
