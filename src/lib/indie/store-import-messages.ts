// 게임 등록 화면 문구(2026-11-30 라운지 고도화 기획안 v0.3 화면 4). 화면 문장은 목업 04_게임등록 그대로다(가운뎃점은 쉼표로).
// 목업에 없는 말(오류, 진행 안내)은 문장 끝 마침표를 찍는다.
import { ROOKIE_WINDOW_DAYS } from "@/lib/indie/fame";
import { OWNER_MAIL_CODE_LENGTH } from "@/lib/indie/store-import";

export const STORE_IMPORT_MESSAGES = {
  eyebrow: "내 게임 등록",
  headline: "출시 전 게임도, 출시한 게임도 올려요",
  lead: "운영진 승인 후 인디 게임에 노출되고, 그 달 순위에 들어가요.",
  steps: ["1. 게임 찾기", "2. 내 게임 확인", "3. 소개 보완하고 제출"],
  stepsLabel: "등록 단계",

  storeTitle: "스토어 주소",
  storeTitleNote: "(개발 중이라 없으면 비워도 돼요)",
  storeHint: "Steam, Google Play, App Store, itch.io 주소를 붙여넣으면 이름, 설명, 이미지를 가져와요.",
  storePlaceholder: "https://store.steampowered.com/app/...",
  storeLoad: "불러오기",
  storeLoading: "불러오는 중",
  storeLoaded: "스토어에서 이름, 설명, 이미지를 가져왔습니다. 아래 소개에서 고쳐 쓸 수 있어요.",

  stageTitle: "개발 단계",
  noStoreTitle: "스토어에 아직 없다면",
  noStoreBody: "직접 입력해서 등록 할 수 있어요.",
  noStoreAction: "직접 입력하기",

  matchTitle: "혹시 이 게임이세요?",
  matchLead: "손전등이 이미 수집해 둔 게임 중에 내 게임이 있다면 인증하고 직접 관리하세요.",
  matchNote: "인증하면 게임 탐색의 게임과 연결되고, 설명, 이미지, 링크를 직접 고칠 수 있어요. 후보 자동 추천",
  matchClaim: "내 게임으로 인증하기",
  matchClaimed: "연결했어요",
  matchUnclaim: "연결 풀기",
  matchNone: "수집해 둔 게임 중에 맞는 게임을 찾지 못했습니다.",
  matchEmpty: "스토어 주소를 불러오거나 게임 이름을 적으면 후보를 찾아 드려요.",
  matchSearch: "다른 게임 찾기",
  noInfo: "개발자 정보 없음",
  noPlatform: "플랫폼 정보 없음",

  ownTitle: "내 게임이 맞는지 확인해요",
  ownNeedLink: "먼저 \"혹시 이 게임이세요?\" 에서 내 게임을 연결해 주세요.",
  ownNeedStore: "스토어 주소를 불러온 뒤에 확인할 수 있습니다.",
  ownMailTitle: "스토어 개발자 이메일로 인증",
  ownMailBody: "스토어에 공개된 연락처로 인증 메일을 보내요.",
  ownMailSend: "인증 메일 보내기",
  ownMailSent: (to: string) => `${to} 로 인증 코드를 보냈습니다.`,
  ownMailCodeLabel: "받은 인증 코드",
  ownMailCodePlaceholder: "0".repeat(OWNER_MAIL_CODE_LENGTH),
  ownMailVerify: "확인",
  ownCodeTitle: "인증 코드 한 줄 추가",
  ownCodeBody: "스토어 소개글에 코드를 잠시 넣었다가 지워요.",
  ownCodeShow: "인증 코드 받기",
  ownCodeCopy: "복사",
  ownCodeCopied: "복사했어요",
  ownCodeGuide: "스토어 소개글 아무 곳에 이 코드를 넣고 저장한 뒤 확인을 눌러 주세요. 확인되면 지워도 됩니다.",
  ownCodeVerify: "소개글 확인",
  ownDone: "내 게임으로 확인됐습니다. 등록하면 게임 탐색의 게임과 연결됩니다.",

  previewTitle: "승인 후 이렇게 보여요",
  previewName: "내 게임 이름",
  previewMeta: "개발자 이름 | 장르 | 플랫폼",
  previewIndie: "인디",
  previewRookie: `승인되면 ${ROOKIE_WINDOW_DAYS}일 동안 슈퍼루키 후보가 돼요`,

  // 서버 오류(서비스가 던진다)
  badUrl: "Steam, Google Play, App Store, itch.io 게임 페이지 주소만 불러올 수 있습니다.",
  loadFailed: "스토어 페이지를 읽지 못했습니다. 주소를 확인하고 다시 시도해 주세요.",
  notThisGame: "이 스토어 주소는 연결한 게임의 스토어가 아닙니다.",
  codeNotFound: "소개글에서 인증 코드를 찾지 못했습니다. 저장한 뒤 잠시 후 다시 확인해 주세요.",
  noStoreEmail: "스토어에 공개된 개발자 메일이 없습니다. 인증 코드 한 줄 추가로 확인해 주세요.",
  mailCodeWrong: "인증 코드가 맞지 않습니다.",
  verifyUnavailable: "지금은 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  failed: "처리하지 못했습니다.",

  mailSubject: "[손전등] 내 게임 인증 코드",
  mailText: (code: string) => `손전등 게임 등록에서 내 게임 인증을 요청했습니다.\n인증 코드: ${code}\n요청하지 않았다면 이 메일을 무시해 주세요.`,
  mailHtml: (code: string) =>
    `<p>손전등 게임 등록에서 내 게임 인증을 요청했습니다.</p><p style="font-size:22px;font-weight:800;letter-spacing:4px">${code}</p><p style="color:#667085">요청하지 않았다면 이 메일을 무시해 주세요.</p>`,
} as const;
