// 성장 사다리, 인디게임 허브, 라운지 홈 사다리 마디의 화면 문구(2026-11-30 라운지 고도화 기획안 v0.3). "-해요" 체.
// 단계 이름과 조건, 혜택은 lib/indie/ladder 의 LADDER 가 든다 — 여기는 화면 틀의 말만 둔다.
import { HOF_MIN_LIKES, HOF_TOP, ROOKIE_LIMIT, ROOKIE_WINDOW_DAYS } from "@/lib/indie/fame";

const n = (v: number) => v.toLocaleString("ko-KR");

export const LADDER_MESSAGES = {
  // 사다리 화면(/lounge/ladder)
  title: "성장 사다리",
  headTitle: "등록한 게임이 올라가는 길",
  lead: "운영진 승인을 받으면 인디 게임으로 노출되고, 쌓인 반응에 따라 슈퍼루키와 명예의 전당으로 올라가요.",
  step: (i: number) => `${i}단계`,
  conditions: "올라가는 조건",
  benefits: "받는 혜택",
  flowTitle: "한 달은 이렇게 흘러가요",
  flow: [
    { when: "매월 1일", title: "새 시즌 시작", body: "월간 점수가 0에서 다시 시작해요." },
    { when: "월중", title: "실시간 잠정 순위", body: "이번 달 순위는 반응이 쌓일 때마다 바뀌어요." },
    { when: "다음 달 1일 새벽", title: "확정, 저장", body: "지난달 순위를 확정하고 1위는 역대 선정작에 올라요." },
  ],
  scoreTitle: "점수는 이렇게 쌓여요",
  scoreNote: "혼자 새로고침한 조회와 내 글에 단 내 댓글은 세지 않아요. 슈퍼루키와 명예의 전당 자리는 돈으로 살 수 없어요.",
  ctaTitle: `승인되면 ${ROOKIE_WINDOW_DAYS}일 동안 슈퍼루키 후보가 돼요`,
  ctaBody: "정식 출시 전 게임도 개발 단계를 골라 올릴 수 있어요.",
  ctaAction: "내 게임 등록하기",
  footnote: "조건과 점수 식은 지금 적용 중인 기준이에요.",

  // 사다리 한 줄(라운지 홈, 내 게임 관리)
  stripTitle: "게임 성장 사다리",
  stripMore: "승급 조건 자세히 보기",
  myPosition: "내 게임 위치",

  // 내 게임 현황(라운지 홈)
  myTitle: "내 게임 현황",
  myRankLabel: "이번 달 순위",
  myRank: (r: number) => `${r}위`,
  myOutRank: "순위 밖",
  myLikes: "이번 달 찜(명예의 전당 문턱)",
  myLikesValue: (likes: number) => `${n(likes)} / ${HOF_MIN_LIKES}`,
  myRookie: `슈퍼루키 기간(승인 후 ${ROOKIE_WINDOW_DAYS}일)`,
  myRookieValue: (days: number) => `${n(days)}일째 / ${ROOKIE_WINDOW_DAYS}일`,
  myRookieOver: "기간이 끝났어요",
  myScore: "이번 달 점수",
  myScoreValue: (score: number) => `${n(score)}점`,
  myGap: (gap: number) => `다음 순위까지 ${n(gap)}점`,
  myPending: "운영진이 확인하고 있어요. 승인되면 인디 게임 목록에 올라가요.",
  howToRise: "점수 올리는 방법 보기",
  noGameTitle: "아직 올린 게임이 없어요",
  noGameLead: "게임을 등록하면 지금 어느 단계인지, 다음 단계까지 얼마 남았는지 여기서 보여요.",
  register: "내 게임 등록하기",
  signInLead: "로그인하면 내 게임의 순위와 남은 기간을 볼 수 있어요.",
  signIn: "로그인",

  // 승급 소식(라운지 홈)
  newsTitle: "이번 주 승급 소식",
  newsEmpty: "이번 주에는 아직 승급 소식이 없어요",
  newsEmptyLead: "새로 승인된 게임과 명예의 전당 윗자리가 여기 올라와요.",
  newsFame: (rank: number) => `명예의 전당 ${rank}위`,
  newsRookie: "슈퍼루키 진입",
  newsIndie: "인디 게임 입장",

  // 라운지 홈 머리 판
  heroEyebrow: "개발자 라운지",
  heroTitle: "내 게임, 손전등에서\n명예의 전당까지",
  heroLead: "운영진 승인을 받으면 인디 게임으로 노출되고, 찜, 댓글, 조회가 쌓이면 슈퍼루키와 명예의 전당에 올라요.",
  heroRegister: "내 게임 등록하기",
  heroLadder: "성장 사다리 보기",
  heroRankTitle: "이번 달 주목작",
  heroRankEmpty: `찜이 ${HOF_MIN_LIKES}개 이상 모인 게임부터 순위에 올라요.`,
  heroRankNote: `월 TOP ${HOF_TOP} 순위, 1위는 역대 선정작에 올라요.`,
  dDay: (d: number) => `D-${d}`,
  dDayLabel: (d: number) => `순위 확정까지 ${d}일`,

  // 인디게임 허브(/indie/hub)
  hubTitle: "이번 달 인디 게임 현황",
  hubLead: "명예의 전당, 슈퍼루키, 도전 중인 게임을 한 화면에서 확인해요.",
  hubRegister: "내 게임 올리기",
  statConfirm: "이번 달 순위 확정까지",
  statConfirmNote: "매월 1일 새벽 확정",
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
  fameAll: "명예의 전당 전체 보기",
  fameEmpty: "아직 이번 달 순위에 든 게임이 없어요",
  fameEmptyLead: `찜이 ${HOF_MIN_LIKES}개 이상 모인 게임부터 순위에 올라요.`,
  lastTop: (label: string, title: string) => `지난달 1위 ${title}(${label}), 역대 선정작에 올랐어요.`,
  rookieTitle: "슈퍼루키",
  rookieNote: `승인 후 ${ROOKIE_WINDOW_DAYS}일 안의 신작 중 점수 상위 ${ROOKIE_LIMIT}개`,
  rookieAll: "슈퍼루키 전체 보기",
  rookieEmpty: "아직 슈퍼루키가 없어요",
  rookieEmptyLead: `승인되면 ${ROOKIE_WINDOW_DAYS}일 동안 후보가 돼요.`,
  rookieRank: (r: number) => `슈퍼루키 ${r}위`,
  challengeTitle: "명예의 전당 도전 중",
  challengeNote: `이번 달 찜 ${HOF_MIN_LIKES}개 문턱까지`,
  challengeEmpty: "지금 문턱 앞에 선 게임이 없어요",
  challengeEmptyLead: "이번 달 찜을 받기 시작한 게임이 여기 올라와요.",
  challengeLeft: (k: number) => `문턱까지 ${n(k)}개`,
  challengeLikes: (k: number) => `찜 ${n(k)} / ${HOF_MIN_LIKES}`,
  recentTitle: "새로 올라온 인디 게임",
  recentAll: "모든 인디 게임",
  recentEmpty: "아직 공개된 인디 게임이 없어요",
  daysAgo: (d: number) => (d <= 0 ? "오늘" : `${n(d)}일 전`),
  ctaEyebrow: "개발자이신가요?",
  hubFootnote: "순위와 점수는 실시간 잠정 값이에요. 이번 달 순위는 다음 달 1일 새벽에 확정돼요.",

  // 게임 등록 화면 오른쪽 "등록하면 받는 것"(기획안 v0.3 화면 4)
  regTitle: "등록하면 받는 것",
  regItems: [
    "승인되면 모든 인디 게임 목록에 노출",
    `승인 후 ${ROOKIE_WINDOW_DAYS}일 동안 슈퍼루키 후보`,
    "이번 달 명예의 전당 순위에 참여",
    "내 게임 관리에서 순위, 통계 확인",
  ],
  regStageNote: "정식 출시 전이어도 개발 단계(개발 중, 데모, 앞서 해보기)를 골라 올릴 수 있어요.",
} as const;

/** 내 게임 관리 "다음에 할 일"(components/indie/ladder/next-actions) */
export const NEXT_ACTION_MESSAGES = {
  title: "다음에 할 일",
  note: "할 일마다 반응이 모이는 곳이 달라요",
  items: {
    devlog: { title: "개발일지 쓰기", body: "소식 받는 사람에게 알림이 가고, 댓글이 게임 점수에 더해져요.", tag: "댓글" },
    playtest: { title: "플레이테스트 열기", body: "출시 전 게임에 테스터를 모으고 피드백을 받아요.", tag: "찜, 댓글" },
    images: { title: "스크린샷 3장 이상 올리기", body: "그림이 많은 게임 페이지가 더 오래 읽혀요.", tag: "조회" },
    feedback: { title: "다른 개발자 글에 피드백 남기기", body: "질문/피드백 게시판에서 이름을 알려요.", tag: "교류" },
  },
} as const;
