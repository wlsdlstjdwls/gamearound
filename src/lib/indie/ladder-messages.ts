// 성장 사다리, 인디게임 허브, 라운지 홈 사다리 마디의 화면 문구(2026-11-30 라운지 고도화 기획안 v0.3).
// 문구는 목업 HTML 문장 그대로다(가운뎃점은 쉼표로, 화살표 글자는 말로). 사용자 "기획서 문구로", 문장 끝 마침표.
// 단계 이름과 조건, 혜택은 lib/indie/ladder 의 LADDER 가 든다 — 여기는 화면 틀의 말만 둔다.
import { HOF_MIN_LIKES, HOF_TOP, ROOKIE_LIMIT, ROOKIE_WINDOW_DAYS } from "@/lib/indie/fame";

const n = (v: number) => v.toLocaleString("ko-KR");

export const LADDER_MESSAGES = {
  // 사다리 화면(/lounge/ladder)
  title: "성장 사다리",
  headTitle: "등록한 게임이 올라가는 길",
  lead: "운영진 승인을 받으면 인디 게임으로 노출되고, 쌓인 반응에 따라 슈퍼루키와 명예의 전당으로 올라갑니다. 조건과 혜택을 한눈에 확인하세요.",
  step: (i: number) => `${i}단계`,
  conditions: "올라가는 조건",
  benefits: "받는 혜택",
  flowTitle: "한 달은 이렇게 흘러가요",
  flow: [
    { when: "매월 1일", title: "새 시즌 시작", body: "월간 점수가 0에서 다시 시작해요." },
    { when: "월말", title: "실시간 잠정 순위", body: "이번 달 순위는 매일 다시 계산돼요." },
    { when: "다음 달 1일", title: "확정, 저장", body: "지난달 순위를 확정하고 1위를 역대 선정작에 올려요." },
  ],
  scoreTitle: "점수는 이렇게 쌓여요",
  // 습니다체, 문장마다 줄을 바꾼다(2026-11-30 사용자). 화면은 whitespace-pre-line 으로 줄바꿈을 살린다
  scoreNote: `혼자 새로고침해서 조회만 올려도 찜 ${HOF_MIN_LIKES}개가 없으면 순위에 오를 수 없습니다.
슈퍼루키와 명예의 전당은 돈으로 살 수 없습니다.`,
  ctaTitle: `승인되면 ${ROOKIE_WINDOW_DAYS}일 동안 슈퍼루키 후보가 돼요`,
  ctaBody: "정식 출시 전 게임도 개발 단계를 골라 올릴 수 있어요.",
  ctaAction: "내 게임 등록하기",

  // 사다리 한 줄(라운지 홈, 내 게임 관리)
  stripTitle: "게임 성장 사다리",
  // 제목만으로는 무엇인지 안 읽혔다(2026-12-03 사용자 "이게 뭔지도 모르겠음, 성장 사다리라매")
  stripLead: "등록한 게임이 반응을 모아 명예의 전당까지 올라가는 네 단계예요.",
  stripGoal: "최종 목표",
  stepEn: (i: number) => `STEP ${i}`,
  // 칸 아래 수치 한 줄(목업 01 "이번 달 신청 12건, 등록 게임 31개, 12자리 중 6개, 역대 선정작 12개")
  // 칸 아래 수치는 이름표(작게)와 숫자(크게)를 갈라 세운다 — 한 문장에 묻히면 숫자가 안 읽혔다(2026-12-03)
  stripApplied: { label: "이번 달 신청", value: (k: number) => n(k), unit: "건" },
  stripLive: { label: "등록 게임", value: (k: number) => n(k), unit: "개" },
  stripRookies: { label: "슈퍼루키 자리", value: (k: number) => n(k), unit: ` / ${ROOKIE_LIMIT}` },
  stripFamed: { label: "역대 선정작", value: (k: number) => n(k), unit: "개" },
  /** 낭독기용 — 숫자와 단위를 한 문장으로 */
  stripCountLabel: (label: string, value: string, unit: string) => `${label} ${value}${unit}`,
  stripMore: "승급 조건 자세히 보기",
  myPosition: "내 게임 위치",

  // 내 게임 현황(라운지 홈)
  myTitle: "내 게임 현황",
  myEyebrow: "내 게임",
  // 내 게임 판 칸 셋(components/indie/ladder/my-status, 2026-11-30 칸 꼴)
  myLikesShort: "이번 달 찜",
  myLikesSub: `명예의 전당 문턱 ${HOF_MIN_LIKES}개`,
  myPassed: "통과",
  myRookieShort: "슈퍼루키 기간",
  myRookieDay: (d: number) => `${n(d)}일째`,
  myRookieEnd: "종료",
  myRookieSub: (left: number) => `${n(left)}일 남음 | 승인 후 ${ROOKIE_WINDOW_DAYS}일`,
  myGapTo: (rank: number, gap: number) => `${rank}위까지 ${n(gap)}점`,
  myTopNow: "지금 1위예요.",
  myRankLabel: "이번 달 순위",
  myRank: (r: number) => `${r}위`,
  myOutRank: "순위 밖",
  myLikes: `이번 달 찜 (명예의 전당 문턱 ${HOF_MIN_LIKES}개)`,
  myLikesValue: (likes: number) => `${n(likes)} / ${HOF_MIN_LIKES}`,
  myRookie: `슈퍼루키 기간 (승인 후 ${ROOKIE_WINDOW_DAYS}일)`,
  myRookieValue: (days: number) => `${n(days)}일째 / ${ROOKIE_WINDOW_DAYS}일`,
  myRookieOver: "기간이 끝났어요.",
  myScore: "이번 달 점수",
  /** 점수 막대 이름(목업 "이번 달 점수 (3위까지 6점)"). 순위 밖이면 10위까지 */
  myScoreTo: (rank: number, gap: number) => `이번 달 점수 (${rank}위까지 ${n(gap)}점)`,
  myScoreBar: (score: number, target: number) => `${n(score)} / ${n(target)}`,
  myFormula: "찜 3점, 댓글 쓴 사람 2점, 조회 20회당 1점이에요.",
  myScoreValue: (score: number) => `${n(score)}점`,
  myGap: (gap: number) => `다음 순위까지 ${n(gap)}점`,
  myPending: "운영진이 확인하고 있어요. 승인되면 인디 게임 목록에 올라가요.",
  howToRise: "점수 올리는 방법 보기",
  noGameTitle: "아직 올린 게임이 없어요.",
  noGameLead: "게임을 등록하면 지금 어느 단계인지, 다음 단계까지 얼마 남았는지 여기서 보여요.",
  register: "내 게임 등록하기",
  signInLead: "로그인하면 내 게임의 순위와 남은 기간을 볼 수 있어요.",
  signIn: "로그인",

  // 승급 소식(라운지 홈)
  newsTitle: "이번 주 승급 소식",
  newsEmpty: "이번 주에는 아직 승급 소식이 없어요.",
  newsEmptyLead: "새로 승인된 게임과 명예의 전당 윗자리가 여기 올라와요.",
  newsFame: (rank: number) => `명예의 전당 ${rank}위`,
  newsRookie: "슈퍼루키 진입",
  newsIndie: "인디 게임 입장",
  /** 목업 "빛의 조각 슈퍼루키 승급", "말랑게임즈 첫 개발일지 작성" */
  newsRookieUp: "슈퍼루키 승급",
  newsFameUp: (rank: number) => `명예의 전당 ${rank}위`,
  newsFirstLog: "첫 개발일지 작성",
  /** 명예의 전당 윗자리는 이번 달 내내 유효한 소식이라 날짜 대신 */
  newsThisMonth: "이번 달",
  newsKind: { fame: "명예의 전당", rookie: "슈퍼루키", indie: "입장", log: "개발일지" },

  // 라운지 홈 급상승 탭, 답변을 기다리는 글(목업 01)
  risingNote: "최근 3일 반응이 몰린 글",
  risingTabs: "급상승 인기글 갈래",
  tabAll: "전체",
  tabDevlog: "개발일지",
  tabQna: "질문/피드백",
  stepIndie: "인디",
  stepRookie: "슈퍼루키",
  stepFame: "명예의 전당",
  waitingTitle: "답변을 기다리는 글",
  waitingNote: "먼저 도와주면 '도움왕' 배지가 쌓여요.",
  waitingEmpty: "지금 답변을 기다리는 글이 없습니다.",
  waitingMeta: (comments: number, ago: string) => `댓글 ${n(comments)} | ${ago}`,

  // 라운지 홈 머리 판
  heroEyebrow: "개발자 라운지",
  heroTitle: "내 게임, 손전등에서\n명예의 전당까지",
  heroLead: "운영진 승인을 받으면 인디 게임으로 노출되고, 찜, 댓글, 조회가 쌓이면 슈퍼루키와 명예의 전당에 오릅니다. 지금 내 게임의 위치를 확인해 보세요.",
  heroRegister: "내 게임 등록하기",
  heroLadder: "성장 사다리 보기",
  heroRankTitle: (month: number) => `${month}월 주목작 마감까지`,
  heroRankEmpty: `찜이 ${HOF_MIN_LIKES}개 이상 모인 게임부터 순위에 올라요.`,
  heroRankNote: `월 TOP ${HOF_TOP} 순위, 1위는 역대 선정작에 올라요.`,
  dDay: (d: number) => `D-${d}`,
  dDayLabel: (d: number) => `순위 확정까지 ${d}일`,

  // 인디게임 허브(/indie/hub)
  hubTitle: "이번 달 인디 게임 현황",
  hubLead: "명예의 전당, 슈퍼루키, 도전 중인 게임을 한 화면에서 확인하세요.",
  hubEyebrow: "인디게임 허브",
  hubRegister: "내 게임 올리기",
  statConfirm: "이번 달 순위 확정까지",
  statConfirmNote: "매월 1일 확정",
  statRookie: "슈퍼루키",
  statRookieValue: (k: number) => `${ROOKIE_LIMIT}자리 중 ${n(k)}`,
  statRookieNote: `승인 후 ${ROOKIE_WINDOW_DAYS}일 안`,
  statChallenge: "명예의 전당 도전 중",
  statChallengeValue: (k: number) => `${n(k)}개`,
  statChallengeNote: `찜 ${HOF_MIN_LIKES}개 문턱 직전`,
  statTotal: "전체 인디 게임",
  statTotalValue: (k: number) => `${n(k)}개`,
  statTotalNote: (k: number) => `이번 주 신규 ${n(k)}개`,
  fameTitle: "이번 달 명예의 전당",
  fameNote: `월 점수 TOP ${HOF_TOP} 중 상위 5개`,
  fameAll: "전체 보기",
  fameEmpty: "아직 이번 달 순위에 든 게임이 없어요.",
  fameEmptyLead: `찜이 ${HOF_MIN_LIKES}개 이상 모인 게임부터 순위에 올라요.`,
  // 게임 이름 뒤 조사(은/는)가 이름마다 달라 쉼표로 끊는다(2026-11-30 사용자). 이름은 화면이 굵게 사이에 끼운다
  lastTopLead: "지난달 1위",
  lastTopTail: ", 역대 선정작에 올랐어요.",
  rookieTitle: "슈퍼루키",
  rookieNote: `승인 후 ${ROOKIE_WINDOW_DAYS}일 안의 신작 중 점수 상위 ${ROOKIE_LIMIT}개`,
  rookieAll: "전체 보기",
  rookieEmpty: "아직 슈퍼루키가 없어요.",
  rookieEmptyLead: `승인되면 ${ROOKIE_WINDOW_DAYS}일 동안 후보가 돼요.`,
  rookieBadge: (days: string) => `슈퍼루키 | ${days}`,
  rookieStats: (score: number, views: number) => `점수 ${n(score)} | 조회 ${n(views)}`,
  monthRank: (r: number) => `이번 달 ${r}위`,
  rookieRankLabel: (r: number) => `슈퍼루키 ${r}위`,
  fameScore: (score: number) => `점수 ${n(score)}`,
  rankUp: (k: number) => `${k}계단 올랐어요`,
  rankDown: (k: number) => `${k}계단 내려갔어요`,
  rankNew: "NEW",
  challengeTitle: "명예의 전당 도전 중",
  challengeNote: `찜 ${HOF_MIN_LIKES}개 문턱까지`,
  challengeEmpty: "지금 문턱 앞에 선 게임이 없어요.",
  challengeEmptyLead: "이번 달 찜을 받기 시작한 게임이 여기 올라와요.",
  challengeLeft: (k: number) => `문턱까지 ${n(k)}개`,
  challengeLikes: (k: number) => `찜 ${n(k)}/${HOF_MIN_LIKES}`,
  challengePct: (pct: number) => `${pct}%`,
  // "새로 올라온" 은 걷었다(2026-12-15 사용자 "43~62일 전 등록작이라 문구랑 안 맞아") — 기간을 자르지 않고 최근 순 몇 개라 그 사실대로 쓴다
  recentTitle: "최근 등록된 인디 게임",
  /** 순위 낱말 풀이 판(components/indie/ranking-terms) */
  termsTitle: "순위는 이렇게 정해요",
  termsMore: "성장 사다리 전체 보기",
  recentAll: "모든 인디 게임",
  ctaHubBody: "슈퍼루키와 명예의 전당은 돈으로 살 수 없고, 반응으로만 올라가요. 출시 전 게임도 올릴 수 있어요.",
  recentEmpty: "아직 공개된 인디 게임이 없어요.",
  /**
   * 명예의 전당, 슈퍼루키, 도전 중이 모두 빈 달(2026-12-15 사용자 "빈 섹션 3개가 화면 대부분이라 비어 보인다").
   * 빈 판 셋을 세우지 않고 한 판에서 어떻게 오르는지만 말한다
   */
  emptyBoardsTitle: "이번 달 순위는 아직 비어 있어요",
  emptyBoardsLead: `찜이 ${HOF_MIN_LIKES}개 모이면 명예의 전당 순위에 오르고, 승인 후 ${ROOKIE_WINDOW_DAYS}일 안의 신작은 슈퍼루키 후보가 돼요.`,
  daysAgo: (d: number) => (d <= 0 ? "오늘" : `${n(d)}일 전`),
  ctaEyebrow: "개발자이신가요?",

  // 게임 등록 화면 오른쪽 "등록하면 받는 것"(기획안 v0.3 화면 4)
  regHeadline: "출시 전 게임도, 출시한 게임도 올려요",
  regLead: "승인 후 인디 게임에 노출되고, 그 달 순위에 들어가요.",
  regTitle: "등록하면 바로 받는 것",
  regItems: ["승인 후 이번 달 순위에 참여", "개발일지, 질문 게시판 이용", "내 게임 관리에서 순위, 통계 확인", "승인 후 인디 게임 목록에 노출"],
} as const;

/**
 * 인디 게임 메뉴 화면 머리(허브와 같은 꼴: 이름표, 큰 제목, 설명, 오른쪽 "내 게임 올리기"). 2026-11-30 사용자 "상단에 이 구조로 다른 화면들도"
 */
export const INDIE_SCREEN_INTROS = {
  hallOfFame: { eyebrow: "명예의 전당", headline: "플레이어 반응으로 뽑은 이번 달 주목작", lead: "매달 플레이어 반응이 가장 뜨거웠던 인디 게임을 소개해요. 1위는 역대 선정작에 올라요." },
  rookies: { eyebrow: "슈퍼루키", headline: `승인 ${ROOKIE_WINDOW_DAYS}일 안의 신작 중 반응 좋은 ${ROOKIE_LIMIT}개`, lead: "찜, 댓글, 조회 반응으로 5분마다 다시 골라요. 슈퍼루키 자리는 돈으로 살 수 없어요." },
  all: { eyebrow: "모든 인디 게임", headline: "손전등에 등록된 모든 인디 게임", lead: "개발자가 직접 올리고 운영진이 확인한 인디 게임이에요. 출시 전 게임도 함께 있어요." },
  action: "내 게임 올리기",
} as const;

/** 내 게임 관리 "다음에 할 일"(components/indie/ladder/next-actions) */
export const NEXT_ACTION_MESSAGES = {
  title: "다음에 할 일",
  note: "하나씩 하면 승급이 빨라져요.",
  // 꼬리표의 목업 "↑" 는 화살표 글자라(AGENTS 4장) 위로 솟는 그림(TrendUpIcon)으로 그린다 — 글자는 무엇이 오르는지만
  items: {
    devlog: { title: "개발일지 쓰기", body: "소식 받는 사람에게 알림이 가요.", tag: "소식 알림", up: false },
    playtest: { title: "플레이테스트 모집 열기", body: "테스터 신청으로 반응을 모아요.", tag: "찜, 댓글", up: true },
    images: { title: "스크린샷 3장 이상 올리기", body: "이미지가 많은 게임 페이지가 더 오래 읽혀요.", tag: "조회", up: true },
    feedback: { title: "다른 개발자 글에 피드백 남기기", body: "내 이름과 게임이 함께 보여요.", tag: "노출", up: true },
  },
  go: "개발일지 쓰러 가기",
  // 공개 전(승인 대기, 반려, 숨김) 게임 — 개발일지, 플레이테스트는 공개된 게임에만 열려 있어 공개 전에도 되는 일만 세운다
  prelive: {
    note: "공개되기 전에 해 두면 첫 반응이 빨라져요.",
    items: {
      fix: { title: "반려 사유 보고 다시 신청하기", body: "수정해서 저장하면 바로 다시 심사를 받아요.", tag: "심사", up: false },
      images: { title: "스크린샷 3장 이상 올리기", body: "공개되자마자 게임 페이지가 더 오래 읽혀요.", tag: "조회", up: true },
      intro: { title: "소개글과 링크 채우기", body: "스토어, 데모 링크가 있으면 찜이 더 붙어요.", tag: "찜", up: true },
      feedback: { title: "다른 개발자 글에 피드백 남기기", body: "내 이름이 먼저 알려져요.", tag: "노출", up: true },
    },
    go: "게임 정보 다듬으러 가기",
  },
} as const;

/** 내 게임 관리(목업 05) — 머리, 게임 고르기 칩, 현재 단계 판, 이번 주 조회, 잠긴 통계 */
export const MINE_MESSAGES = {
  title: "내 게임 관리",
  addGame: "게임 추가 등록",
  pickLabel: "관리할 게임",
  chip: (title: string, state: string) => `${title} | ${state}`,
  pending: "승인 대기",
  rejected: "반려",
  stageTitle: "현재 단계",
  rankNow: (r: number) => `이번 달 순위 ${r}위`,
  rankOut: "이번 달 순위 밖",
  rookieIn: `슈퍼루키 ${ROOKIE_LIMIT}자리 안`,
  rookieOn: (left: number) => `슈퍼루키 후보 | ${n(left)}일 남음`,
  fameIn: `명예의 전당 TOP ${HOF_TOP} 안`,
  fameTry: `명예의 전당 TOP ${HOF_TOP} 도전 중`,
  scoreLabel: "이번 달 점수",
  score: (v: number) => `${n(v)}점`,
  weekTitle: "이번 주 조회",
  weekTotal: "합계",
  lockTag: "LOCK",
  lockTitle: "날짜별 통계와 유입 경로는 메이커 멤버십에서 열려요",
  lockBody: "어디서 들어온 게이머가 찜을 눌렀는지 날짜별로 볼 수 있어요.",
  lockAction: "멤버십 보기",
  openStats: "날짜별 통계 보기",
  listTitle: "내가 올린 게임",
  // 멤버십 보기 준비 중 판(2026-11-30 사용자). "준비 중" 딱지는 판이 따로 달아서 굵은 줄은 무엇이 준비 중인지만 말한다
  soonLead: "메이커 멤버십을 준비하고 있어요",
  soonBody: "곧 열려요. 열리면 날짜별 통계와 유입 경로를 볼 수 있어요.",
  reviewPending: "운영진이 확인하고 있어요. 승인되면 인디 게임 목록에 올라가요.",
  reviewRejected: "반려됐어요. 아래에서 사유를 확인하고 수정해서 다시 신청해 주세요.",
} as const;
