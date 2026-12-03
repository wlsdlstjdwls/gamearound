// 플레이테스트 모집 문구(2026-10-27) — 모아 보기, 인디 상세 신청 판, 개발자 관리 화면.
import type { PlaytestPhase } from "./playtest";

export const PLAYTEST_MESSAGES = {
  /** 모집 목록이 한 줄을 못 채울 때 남은 칸의 글(playtests 의 OpenSlot) */
  openSlot: "내 게임 테스트 열기",
  listTitle: "플레이테스트",
  // 머리 문장과 설명은 목업(02_플레이테스트) 그대로(2026-11-30 사용자 "기획서 문구로")
  listHeadline: "출시 전 게임, 먼저 해보고 의견을 남겨요",
  listLead: "개발자는 테스터를 모으고, 게이머는 먼저 해보며 피드백을 남겨요. 쌓인 반응은 게임의 찜, 댓글이 됩니다.",
  // 빈 자리 문구는 습니다체, 문장 끝 마침표(2026-11-30 사용자 지정)
  listEmpty: "지금 모집 중인 플레이테스트가 없습니다.",
  listEmptyLead: "새 모집이 열리면 이곳에 표시됩니다.",
  toIndie: "인디 게임 보기",

  section: "플레이테스트 모집",
  closesAt: (when: string) => `${when} 마감`,
  applicants: (n: number, slots: number) => `신청 ${n.toLocaleString("ko-KR")}명 / ${slots.toLocaleString("ko-KR")}명`,
  messageLabel: "개발자에게 한마디",
  messagePlaceholder: "연락받을 곳(디스코드, 메일 등)과 쓰는 기기를 적어 주세요",
  apply: "신청하기",
  applied: "신청했어요",
  appliedNote: "개발자가 적어 주신 곳으로 연락할 거예요",
  withdraw: "신청 취소",
  withdrawn: "신청을 취소했어요",
  signIn: "로그인하고 신청하기",
  failed: "처리하지 못했어요",
  ownerNote: "내 게임의 모집이에요. 신청자는 관리 화면에서 볼 수 있어요",
  manage: "모집 관리",

  manageTitle: (game: string) => `${game} 플레이테스트`,
  manageLead: "모집을 열면 게임 상세와 플레이테스트 모아 보기에 서요. 열린 모집은 한 번에 하나예요.",
  createTitle: "새 모집 열기",
  title: "모집 이름",
  titlePlaceholder: "예: 알파 테스트 1차",
  body: "안내",
  // "빌드" 는 만드는 사람 말이라 게이머에게 낯설다(2026-12-03 사용자) — 개발자가 쓰는 칸이지만 적힌 글은 게이머가 읽으니 예시부터 쉬운 말로
  bodyPlaceholder: "무엇을 해 보는지, 게임은 어떻게 받는지(다운로드 링크 등), 보상이 있는지 적어 주세요",
  slots: "모집 인원",
  days: "모집 기간",
  daysOption: (n: number) => `${n}일`,
  create: "모집 열기",
  /** 모집 열기, 고치기 폼(indie/playtest-manage) — 내 게임 등록 폼과 같은 문법(필수 표시, 글자 수, 보내는 중) */
  requiredMark: "필수",
  count: (n: number, max: number) => `${n.toLocaleString("ko-KR")}/${max.toLocaleString("ko-KR")}`,
  slotsAside: (max: number) => `최대 ${max.toLocaleString("ko-KR")}명`,
  /** 인원 칸 뒤에 붙는 단위 */
  slotsUnit: "명",
  creating: "모집을 여는 중",
  saving: "저장하는 중",
  created: "모집을 열었어요",
  edit: "모집 내용 수정",
  save: "저장",
  cancel: "취소",
  saved: "모집 내용을 수정했어요",
  slotsBelowApplied: (n: number) => `이미 ${n}명이 신청했어요. 인원을 그보다 적게 줄일 수 없어요`,
  close: "모집 마감",
  closeConfirm: "지금 마감할까요? 더 이상 신청을 받지 않아요",
  closed: "모집을 마감했어요",
  notLive: "게임이 공개된 뒤에 모집을 열 수 있어요",
  applicantsTitle: "신청자",
  applicantsEmpty: "아직 신청자가 없어요",
  history: "지난 모집",
  historyCount: (n: number) => `${n.toLocaleString("ko-KR")}건`,
  back: "내 게임 통계로",

  titleRequired: "모집 이름을 적어 주세요",
  bodyRequired: "안내를 적어 주세요",
  slotsRange: "인원을 다시 확인해 주세요",
  messageRequired: "연락받을 곳을 적어 주세요",
  alreadyOpen: "이미 열린 모집이 있어요. 마감한 뒤에 새로 열어 주세요",
  notOpen: "모집이 끝났어요",
  full: "모집 인원이 다 찼어요",
  ownGame: "내 게임에는 신청할 수 없어요",
  notFound: "모집을 찾지 못했어요",

  // 모아 보기 개편(2026-11-30 라운지 고도화 기획안 v0.3 화면 2)
  headAction: "테스트 모집하기",
  filterLabel: "모집 거르기",
  filterAll: "전체",
  filterOpen: "모집 중",
  filterSoon: "마감 임박",
  filterNone: "조건에 맞는 모집이 없습니다.",
  dDay: (d: number) => (d <= 0 ? "오늘 마감" : `D-${d}`),
  progress: "모집 현황",
  progressValue: (n: number, slots: number) => `${n.toLocaleString("ko-KR")} / ${slots.toLocaleString("ko-KR")}명`,
  feedback: (n: number) => `피드백 ${n.toLocaleString("ko-KR")}`,
  join: "테스트 참여하기",
  hostTitle: "내 게임 테스트 모집하기",
  hostSteps: [
    { title: "게임과 개발 단계 선택", body: "내 게임 중 테스트할 게임을 골라요." },
    { title: "테스트 링크, 기간 입력", body: "모집 인원과 마감일을 정해요." },
    { title: "모집 글 등록", body: "게임 페이지에 \"모집 중\"이 표시돼요." },
  ],
  hostAction: "모집 글 쓰기",
  feedbackTitle: "방금 올라온 피드백",
  feedbackEmpty: "아직 올라온 피드백이 없습니다.",
} as const;

export const PLAYTEST_PHASE_LABEL: Record<PlaytestPhase, string> = {
  open: "모집 중",
  full: "인원 마감",
  closed: "모집 끝",
};
