// 인디 홍보 축의 사용자 문구 한 곳 — AGENTS §2. 문체는 "-해요"(AGENTS §6).
import type { IndieStage } from "@/server/db/schema";
import { formatPrice } from "@/lib/currency";
import { isPaidPriceModel, storeLinkPlatform, type IndieGenre, type IndieLinkKind, type IndiePlatform, type IndiePriceModel } from "./constants";
import type { IndieSearchScope } from "./query";
import { ROOKIE_WINDOW_DAYS } from "./fame";

/**
 * 개발 단계를 고를 때 한 줄 설명(2026-10-28). 고르는 사람이 헷갈리지 않게 업계에서 쓰는 뜻을 적는다: 데모는 일부를 무료로 맛보는 판.
 * 앞서 해보기 단계는 2026-12-03 걷었다(lib/indie/constants 의 INDIE_STAGES).
 */
export const INDIE_STAGE_HINT: Record<IndieStage, string> = {
  in_development: "아직 해 볼 수 있는 판이 없어요",
  demo: "일부를 무료로 먼저 해 볼 수 있어요",
  released: "정식으로 나왔어요",
};

export const INDIE_STAGE_LABEL: Record<IndieStage, string> = {
  in_development: "개발 중",
  demo: "데모 공개",
  released: "출시",
};

/** 목록 검색 범위(목업 bsbar). 작성자 자리를 개발사로 부르는 이유는 lib/indie/query 의 INDIE_SEARCH_SCOPES 주석 */
export const INDIE_SEARCH_SCOPE_LABEL: Record<IndieSearchScope, string> = { all: "전체", title: "제목", body: "내용", developer: "개발사" };

export const INDIE_PLATFORM_LABEL: Record<IndiePlatform, string> = {
  pc: "PC",
  playstation: "PlayStation",
  xbox: "Xbox",
  switch: "Switch",
  mobile: "모바일",
  web: "웹",
};

/** 카탈로그에도 있는 장르는 카탈로그 이름과 글자까지 같아야 한다 — 스토어 불러오기가 이름으로 맞춘다(lib/indie/genre-match) */
/** 가격 방식 이름(lib/indie/constants 의 INDIE_PRICE_MODELS). 등록 칩과 상세 정보 줄이 같이 쓴다 */
export const INDIE_PRICE_LABEL: Record<IndiePriceModel, string> = {
  free: "무료",
  free_iap: "무료(인앱 결제 있음)",
  paid: "유료",
  paid_demo: "유료(무료 체험판 있음)",
  demo_only: "체험판만 공개(무료)",
};

/**
 * 카드 값 줄(2026-12-31 사용자 "인디 게임도 가격이 있어야 되지 않나"). main 은 굵은 값, note 는 옆의 작은 회색 글자다.
 * 유료 계열에 금액을 적었으면 금액("12,000원", 게임 카드와 같은 formatPrice), 안 적었으면 "유료" 다 — 0원이나 어림값을 지어 적지 않는다.
 * 방식을 적지 않은 글은 null 이라 값 줄이 빈다
 */
const PRICE_CARD: Record<IndiePriceModel, { main: string; note: string | null }> = {
  free: { main: "무료", note: null },
  free_iap: { main: "무료", note: "인앱 결제 있음" },
  paid: { main: "유료", note: null },
  paid_demo: { main: "유료", note: "체험판 있음" },
  demo_only: { main: "체험판", note: "본편 미정" },
};
export function indiePriceLine(model: IndiePriceModel | null, amount: number | null): { main: string; note: string | null } | null {
  if (!model) return null;
  const base = PRICE_CARD[model];
  return isPaidPriceModel(model) && amount ? { main: formatPrice(amount), note: base.note } : base;
}
/** 상세 정보 줄의 가격 한 줄. 금액이 있으면 "유료" 자리에 금액이 선다: "12,000원(무료 체험판 있음)" */
export function indiePriceText(model: IndiePriceModel | null, amount: number | null): string | null {
  if (!model) return null;
  return isPaidPriceModel(model) && amount ? INDIE_PRICE_LABEL[model].replace("유료", formatPrice(amount)) : INDIE_PRICE_LABEL[model];
}

export const INDIE_GENRE_LABEL: Record<IndieGenre, string> = {
  action: "액션",
  adventure: "어드벤처",
  rpg: "RPG",
  simulation: "시뮬레이션",
  strategy: "전략",
  casual: "캐주얼",
  puzzle: "퍼즐",
  shooting: "슈팅",
  platformer: "플랫포머",
  roguelike: "로그라이크",
  horror: "호러",
  visual_novel: "비주얼 노벨",
  card: "카드",
  board: "보드",
  sports: "스포츠",
  racing: "레이싱",
  fighting: "격투",
  arcade: "아케이드",
  music: "음악",
  party: "파티",
  other: "기타",
};

/** 저장된 장르 키를 이름으로. 목록에서 빠진 옛 키는 버린다 */
export function genreLabels(genres: readonly string[]): string[] {
  return genres.flatMap((g) => (g in INDIE_GENRE_LABEL ? [INDIE_GENRE_LABEL[g as IndieGenre]] : []));
}

export const INDIE_LINK_LABEL: Record<IndieLinkKind, string> = {
  store: "스토어",
  demo: "데모 받기",
  site: "공식 사이트",
  community: "커뮤니티",
  funding: "펀딩",
};

/** 링크 종류의 이름. 플랫폼별 스토어 링크("store:pc")는 "PC 스토어" 로 읽는다(lib/indie/constants 의 storeLinkKind) */
export function linkLabel(kind: string): string {
  const platform = storeLinkPlatform(kind);
  if (platform) return `${INDIE_PLATFORM_LABEL[platform]} 스토어`;
  return INDIE_LINK_LABEL[kind as IndieLinkKind] ?? kind;
}

/** 공개 화면(목록, 상세, 홈 줄, 게임 상세 마디) */
export const INDIE_MESSAGES = {
  /** 2026-10-07 "인디" 에서 늘렸다 — 낱말 하나로는 장르 필터처럼 읽혀 화면 이름(title)과 같은 말로 맞췄다 */
  navLabel: "인디 게임",
  title: "인디 게임",
  /** /indie 화면 이름(브라우저 탭, 낭독기용 h1). 메뉴 칸은 "둘러보기" 지만 탭 제목은 메뉴 밖에서도 읽혀 무엇의 목록인지 말한다 */
  listTitle: "인디 게임",
  lead: "인디 개발자가 직접 등록한 개성 있는 게임을 둘러보세요.",
  // 화면 맨 위 한 줄(components/indie/spotlight) — 이번 달 1위 판과 새로 나온 게임
  topTitle: "이번 달 1위",
  hofBannerCta: "명예의 전당 보기",
  freshTitle: "새로 나온 게임",
  freshNote: `등록 ${ROOKIE_WINDOW_DAYS}일 안`,
  /** 신작이 없는 달에 같은 자리를 채우는 줄. 기간을 자르지 않은 최근 순이라 "새로" 라고 쓰지 않는다(2026-12-15 사용자) */
  recentTitle: "최근 등록",
  /** 정렬 이름(lib/indie/query 의 INDIE_SORTS) */
  sortLabel: { new: "최신순", likes: "찜 많은 순", views: "조회 많은 순" },
  /** 조건을 걸었는데 맞는 게임이 없을 때. 안내 문구라 합니다체다 */
  emptyFilter: "조건에 맞는 게임이 없습니다.",
  emptyFilterLead: "장르나 플랫폼을 줄이거나 다른 검색어로 찾아보세요.",
  register: "내 게임 등록",
  searchLabel: "인디 게임 검색",
  searchScopeLabel: "검색 범위",
  // 좁은 화면에서 범위 고르기와 검색 단추 사이 칸이 글자 일곱 개 폭이다 — "게임 이름, 소개 검색" 은 "검" 에서 잘렸다(2026-10-30 390폭)
  searchPlaceholder: "이름, 소개 검색",
  search: "검색",
  searchReset: "검색 초기화",
  /** scope: 전체가 아닐 때만 범위 이름을 앞에 붙인다(게시판 검색 줄과 같은 모양) */
  searchResult: (q: string, n: number, scope?: string) => `${scope ? `${scope}: ` : ""}"${q}" 검색 결과 ${n.toLocaleString("ko-KR")}개`,
  emptySearch: "검색 결과가 없어요",
  emptySearchLead: "다른 검색어로 다시 찾아보세요.",
  likesLabel: "찜",
  genres: "장르",
  buyTitle: "플랫폼별 구매하러 가기",
  storeOf: (platform: string) => `${platform} 스토어`,
  /** 스토어 단추 끝의 짧은 행동 말(새 창으로 스토어를 연다) */
  storeGo: "열기",
  /** 고른 플랫폼이 아니거나 스토어 링크를 적지 않은 칸(2026-12-15 사용자 "다른 플랫폼 없어도 노출은 해줘") */
  storeNone: "준비 중",
  countSuffix: "개",
  cta: "내 게임 소개하기",
  mine: "내가 쓴 글",
  allStages: "전체",
  stageFilterLabel: "개발 단계로 거르기",
  empty: "아직 올라온 게임이 없어요",
  emptyStage: "이 단계의 게임이 아직 없어요",
  emptyDescription: "직접 만든 게임이 있다면 첫 번째로 소개해 보세요.",
  homeTitle: "인디 게임",
  seeAll: "전체 보기",
  back: "인디 게임 목록으로",
  by: "제작자",
  platforms: "플랫폼",
  release: "출시",
  price: "가격",
  links: "바로 가기",
  newWindow: "(새 창에서 열림)",
  trailer: "영상",
  screenshots: "스크린샷",
  about: "소개",
  catalogLink: "가격 비교 보기",
  /** 게임 상세에 붙는 마디 */
  gameSectionTitle: "개발자가 직접 소개해요",
  gameSectionMore: "소개 글 전체 보기",
  /** 게임 상세의 인디 추천 한 칸(광고 자리 겸) */
  suggestTitle: "이런 인디 게임은 어때요",
  coverAlt: (title: string) => `${title} 대표 이미지`,
  shotAlt: (title: string, n: number) => `${title} 스크린샷 ${n}`,
  rail: { prev: "이전 게임", next: "다음 게임" },
  edit: "수정하기",
  hiddenNotice: "이 글은 지금 숨겨져 있어서 나만 볼 수 있어요.",
  noCoverShort: "대표 이미지를 올려야 목록에 보여요",
  hiddenShort: "숨겨져 있어 나만 볼 수 있어요",
  noCoverNotice: "대표 이미지가 없어서 목록과 홈에는 아직 안 보여요. 수정 화면에서 이미지를 올려 주세요.",
  notFound: "글을 찾을 수 없어요",
  /** 목록 머리 판 */
  heroLabel: "인디 쇼케이스",
  heroTitle: "개발자가 직접 소개하는 게임",
  heroLead: "스토어에서 지나치기 쉬운 작은 게임을, 만든 사람이 직접 들고 왔어요. 만들고 있는 게임도 먼저 만나 보세요.",
  heroPoints: ["올리면 바로 공개돼요", "소개는 무료예요", "스토어에 있는 게임이면 가격 비교 화면에도 붙어요"],
  featuredLabel: "새로 올라왔어요",
  ctaTileTitle: "내 게임도 소개해 보세요",
  ctaTileBody: "만들고 있는 게임도 괜찮아요. 대표 이미지 한 장이면 목록에 올라가요.",
  /** 상세의 관련 소식(기획서 S-19) — 그 게임을 올린 개발자의 라운지 글(services/indie/lounge 머리 주석) */
  relatedTitle: "관련 소식",
  relatedLead: "개발자가 라운지에 올린 개발일지와 질문이에요.",
  relatedEmpty: "아직 개발자가 올린 소식이 없어요",
  relatedEmptyOwner: "개발일지로 만드는 과정을 나눠 보세요.",
  relatedWrite: "개발일지 쓰기",
  /** 상세 오른쪽 카드 */
  infoTitle: "게임 정보",
  stage: "개발 단계",
  posted: "등록일",
} as const;

/** 쓰기, 고치기 폼과 검증 */
export const INDIE_FORM_MESSAGES = {
  /**
   * 폼 묶음 셋(components/indie/form-step). 2026-12-03 사용자 점검("문구 별로, 쓸데없는 문구 지워"): 묶음마다 붙던 설명 줄을 걷고,
   * 예시는 칸 안 자리글로 옮겼다. 남긴 설명은 "비워 둬도 되는가" 처럼 적는 사람이 실제로 망설이는 것 하나뿐이다
   */
  stepBasic: "기본 정보",
  stepIntro: "게임 소개",
  stepLinks: "링크",
  requiredMark: "필수",
  newTitle: "내 게임 등록",
  newLead: "내가 만든 게임을 직접 올려 보세요.",
  approvalNotice: "등록한 게임은 운영진의 승인 후 최종 등록돼요. 승인 전에는 승인 대기로 표시되고, 승인되면 인디 게임 목록에 정식으로 올라가요.",
  mineAside: "내가 올린 게임",
  mineAsideEmpty: "올린 게임이 없어요",
  mineAsideEmptyLead: "등록하면 이곳에서 내가 올린 게임을 볼 수 있어요.",
  mineAsideFlow: "등록 요청, 운영진 승인, 최종 등록 순서로 진행돼요. 올린 게임은 언제든 삭제할 수 있어요.",
  editTitle: "소개 글 수정하기",
  mineTitle: "내가 쓴 소개 글",
  // 등록현황(게임 신청 목록)의 빈 판이다 — "쓴 글" 이면 게시판 화면처럼 읽혔다(2026-10-30 390폭 점검)
  mineEmpty: "아직 등록한 게임이 없어요",
  titleLabel: "게임 이름",
  taglineLabel: "한 줄 소개",
  taglinePlaceholder: "예: 손전등 하나로 밤을 버티는 공포 탈출",
  developerLabel: "개발사 또는 팀",
  stageLabel: "개발 단계",
  platformsLabel: "플랫폼",
  platformsPlaceholder: "플랫폼 선택",
  genresPlaceholder: "장르 선택",
  releaseNoteLabel: "출시 예정",
  priceLabel: "가격",
  priceHint: "선택",
  /** 가격 칩의 "고르지 않음" — 적지 않으면 상세에 가격 줄이 서지 않는다 */
  priceNone: "적지 않음",
  /** 금액 칸 — 유료 계열을 골랐을 때만 선다. 선택 칸이라 비우면 카드와 상세에 "유료" 로만 보인다 */
  priceAmountLabel: "금액(원)",
  priceAmountPlaceholder: "예: 12,000",
  priceAmountHint: "정가를 적어 주세요. 비우면 유료로만 표시돼요.",
  priceAmountTooBig: (max: number) => `금액은 ${max.toLocaleString("ko-KR")}원까지 적을 수 있어요.`,
  releaseNotePlaceholder: "예: 2027년 상반기",
  bodyLabel: "소개",
  bodyPlaceholder: "어떤 게임인지, 무엇이 재미있는지, 지금 어디까지 만들었는지 적어 주세요.",
  youtubeLabel: "영상(유튜브)",
  genresLabel: "장르",
  genresHint: "여러 개 가능",
  storeLinkLabel: (platform: string) => `${platform} 스토어`,
  linkKindLabel: (n: number) => `링크 ${n} 종류`,
  linkUrlLabel: (n: number) => `링크 ${n} 주소`,
  linkAdd: "링크 추가",
  linkRoom: (used: number, max: number) => `${used}/${max}`,
  gameLabel: "우리 카탈로그에 이미 있는 게임인가요?",
  // 2026-12-03 사용자 "뭔 말임": "이으면 붙어요" 대신 무엇이 보이는지, 언제 보이는지만 짧게
  gameHint: "고르면 그 게임 페이지에도 이 소개가 보여요. 운영진 확인 뒤에 보여요.",
  gameSearchLabel: "게임 이름으로 찾기",
  gameSearch: "찾기",
  gameNone: "찾는 게임이 없어요",
  gamePicked: "이은 게임",
  gameClear: "잇지 않기",
  gamePending: "관리자 확인을 기다리고 있어요",
  gameVerified: "확인됨",
  submitNew: "게임 등록",
  /** 2026-12-03 사용자 "고친 내용 저장, 문구 변경좀" — 단추는 짧은 동사 하나로 */
  submitEdit: "저장하기",
  saving: "저장하는 중",
  created: "등록을 신청했어요. 운영진이 확인하고 승인해요.",
  /** 새 글 폼에서 고른 그림을 저장 뒤 이어서 올리는 동안 */
  imagesSending: (done: number, total: number) => `이미지 올리는 중 ${done}/${total}`,
  saved: "저장했어요.",
  delete: "글 지우기",
  deleteConfirm: "지우면 되돌릴 수 없어요. 올린 이미지와 찜, 댓글도 함께 지워져요.",
  deleteTitle: (title: string) => `${title}을(를) 삭제할까요?`,
  deleteYes: "지우기",
  deleteNo: "그만두기",
  /** 등록 화면 "내가 올린 게임" 줄의 짧은 단추(목업 indreg 의 .rm) */
  deleteShort: "삭제",
  /** 고치기 화면 맨 아래 지우기 줄 — 저장과 떨어진 자리에서 무엇이 사라지는지 먼저 말한다 */
  /** 되돌릴 수 없는 일을 알리는 경고라 "-습니다"체로 단단히 말한다(2026-12-04 사용자) */
  deleteLead: "지운 소개 글은 되돌릴 수 없습니다.",
  deleted: "게임을 삭제했어요.",
  imagesTitle: "이미지",
  imagesLead: "첫 이미지가 대표 이미지예요.",
  imageAdd: "이미지 올리기",
  /** 새 글 폼의 고르기 칸 — 저장할 때 같이 올라간다 */
  imagePick: "이미지 고르기",
  imageDrop: "여기에 끌어다 놓거나 눌러서 골라 주세요",
  /** 형식을 적지 않는다 — 브라우저가 열 수 있는 이미지는 무엇이든 올리기 전에 webp, jpeg 로 굽는다(lib/shops/photo-resize) */
  imageDropHint: "가로 16:9 이미지가 잘 맞아요.",
  imageMore: "이미지 더하기",
  /** 이 브라우저가 열지 못한 파일(예: 크롬의 HEIC). 올릴 때 실패하기 전에 고른 자리에서 알린다 */
  imageBroken: "열 수 없는 이미지예요",
  imageCount: (n: number, max: number) => `${n}/${max}장`,
  imageLoading: "이미지를 불러오는 중",
  imageSendingOne: "올리는 중",
  imageUploading: (done: number, total: number) => `올리는 중 ${done}/${total}`,
  imageRemove: "이미지 지우기",
  imageMakeCover: "대표로",
  imageCover: "대표",
  /** 크게 보기(ui/image-viewer) */
  imageView: (n: number) => `이미지 ${n} 크게 보기`,
  imageViewer: { close: "닫기", prev: "이전 이미지", next: "다음 이미지", counter: (n: number, total: number) => `${n} / ${total}` },
  imageFull: (max: number) => `이미지는 ${max}장까지 올릴 수 있어요.`,
  imageUnreadable: "이미지를 읽지 못했어요. 다른 파일로 해 주세요.",
  imageFailed: "이미지를 올리지 못했어요. 잠시 뒤 다시 해 주세요.",
  /** 고치기 화면 머리의 링크. view 는 게시판 화면도 쓰는 문구라 따로 둔다 */
  viewPublic: "공개 페이지 보기",
  view: "공개 화면 보기",
  // 검증
  titleRequired: "게임 이름을 적어 주세요.",
  titleTooLong: (max: number) => `게임 이름은 ${max}자까지 적을 수 있어요.`,
  taglineRequired: "한 줄 소개를 적어 주세요.",
  taglineTooLong: (max: number) => `한 줄 소개는 ${max}자까지 적을 수 있어요.`,
  developerRequired: "개발자 또는 팀 이름을 적어 주세요.",
  developerTooLong: (max: number) => `이름은 ${max}자까지 적을 수 있어요.`,
  bodyTooShort: (min: number) => `소개를 ${min}자 이상 적어 주세요.`,
  bodyTooLong: (max: number) => `소개는 ${max}자까지 적을 수 있어요.`,
  releaseNoteTooLong: (max: number) => `출시 시기는 ${max}자까지 적을 수 있어요.`,
  platformsRequired: "플랫폼을 하나 이상 골라 주세요.",
  genresRequired: "장르를 하나 이상 골라 주세요.",
  youtubeInvalid: "유튜브 영상 주소를 확인해 주세요.",
  linkInvalid: "링크는 https 로 시작하는 주소만 받아요.",
  tooManyLinks: (max: number) => `링크는 ${max}개까지 적을 수 있어요.`,
  tooManyPosts: (max: number) => `소개 글은 한 사람이 ${max}개까지 올릴 수 있어요. 안 쓰는 글을 지우고 다시 해 주세요.`,
  rateLimited: "오늘은 글을 더 올릴 수 없어요. 내일 다시 해 주세요.",
  forbidden: "이 글을 수정할 권한이 없어요.",
  badRequest: "요청을 처리하지 못했어요. 다시 해 주세요.",
} as const;

/** 신고 */
export const INDIE_REPORT_MESSAGES = {
  open: "신고",
  title: "이 글 신고하기",
  lead: "신고가 여러 번 쌓이면 관리자가 보기 전에 먼저 내려가요.",
  reasons: ["다른 사람의 게임이에요", "광고나 도배예요", "불쾌하거나 위험한 내용이에요", "게임과 상관없는 글이에요"],
  reasonLabel: "신고 사유",
  submit: "신고하기",
  done: "신고했어요. 확인해 볼게요.",
  already: "이미 신고한 글이에요.",
  own: "내 글은 신고할 수 없어요.",
  signIn: "로그인하고 신고할 수 있어요.",
  failed: "신고를 보내지 못했어요. 다시 해 주세요.",
  autoHidden: "신고가 쌓여 자동으로 숨겼어요.",
} as const;

/** 관리자 화면(/admin/indie) */
export const INDIE_ADMIN_MESSAGES = {
  title: "인디 홍보 글",
  lead: "등록 신청, 신고가 들어온 글, 게임 연결 확인을 기다리는 글이에요. 승인해야 공개 화면에 서고, 숨기면 모두 빠져요.",
  tabReview: "승인 대기",
  tabReported: "신고",
  tabLinks: "게임 연결",
  tabHidden: "숨김",
  tabAll: "전체",
  empty: "처리할 글이 없어요",
  reports: (n: number) => `신고 ${n}건`,
  hide: "숨김",
  restore: "숨김해제",
  verifyLink: "연결 확인",
  rejectLink: "연결 해제",
  hideReason: "숨기는 사유",
  hideReasonPlaceholder: "작성자에게 보여요",
  author: "작성자",
  linkedGame: "연결 게임",
  done: "처리했어요.",
  approve: "승인",
  reject: "반려",
  rejectReason: "반려 사유",
  rejectReasonPlaceholder: "반려 사유는 신청자에게 보여요",
  search: "조회조건",
  searchKind: "구분",
  searchText: "제목/개발사",
  listLabel: "인디 글 목록",
  detailTitle: "인디글 상세",
  colReview: "승인상태",
  colTitle: "제목",
  colDeveloper: "개발사",
  colReports: "신고",
  colGame: "게임 연결",
  colCreated: "등록일",
  sectionPost: "글 정보",
  sectionState: "처리 상태",
  sectionReports: "신고 내용",
  fieldStatus: "공개",
  statusOpen: "공개 중",
  statusHidden: "숨김",
  linkVerified: "확인됨",
  linkPending: "미확인",
  linkNone: "없음",
  openPost: "게시글 보기",
} as const;

/** 등록 승인 상태(기획서 v2.0 4.4: 승인 대기 주황, 등록 완료 라임, 화면에서는 브랜드색). 반려는 빨강 */
export const INDIE_REVIEW_LABEL = { pending: "승인 대기", approved: "등록 완료", rejected: "반려" } as const;
// 승인 대기는 색 없는 먹색(2026-12-03 사용자 "승인대기, 반려 색이 똑같네, 승인대기는 검은색으로"). 주황과 빨강이 나란히 서면 같은 색으로 읽혔다.
// 기다리는 중은 사람이 할 일이 없는 상태라 색을 쓰지 않고, 멈춰야 하는 반려만 빨강을 남긴다
export const INDIE_REVIEW_TONE = { pending: "neutral", approved: "acc", rejected: "danger" } as const;
export const INDIE_REVIEW_MESSAGES = {
  /** 등록 완료 줄의 성적 딱지(2026-10-28) */
  fameRank: (rank: number) => `명예의 전당 ${rank}위`,
  /** 성적 줄의 순위 앞 이름표(2026-11-20) — 숫자는 indie/rank-mark 가 굵게 따로 세운다 */
  fameLabel: "명예의 전당",
  views: "조회",
  likes: "찜",
  pendingNotice: "운영진이 확인하고 있어요. 승인되면 인디 게임 목록과 명예의 전당에 올라가요.",
  /** 줄바꿈을 품는다 — 그리는 쪽은 whitespace-pre-line 이다(2026-12-04 사용자 문구) */
  rejectedNotice: "등록이 반려되었습니다.\n사유를 확인하고 수정해서 다시 신청해 주세요.",
  reason: "반려 사유",
  resubmit: "다시 신청하기",
  /** 반려 사유를 바닥 시트로 여는 단추(components/indie/rejection-sheet) */
  viewReason: "사유 보기",
  reasonMissing: "운영진이 사유를 남기지 않았어요. 문의해 주시면 알려 드릴게요.",
  /**
   * 사유 시트 아래 팁(2026-10-28 사용자 "사유 보기 팝업에 팁도 같이"). 등록 폼이 받는 칸과 공개 문턱(services/indie/read 의 isPublic:
   * 승인, 공개, 대표 이미지)에서 나온 것만 적는다 — 운영진이 실제로 보는 것과 다른 요령을 적으면 고쳐도 또 반려된다
   */
  tipsTitle: "다시 신청하기 전에 확인해 보세요",
  tips: [
    { head: "대표 이미지", body: "게임 화면이 보이는 가로 이미지를 올려요. 로고만 있거나 글자뿐인 이미지는 목록에서 무슨 게임인지 알기 어려워요." },
    { head: "한 줄 소개", body: "장르와 하는 일을 한 문장으로 적어요. 예: \"동료를 모아 던전을 내려가는 턴제 로그라이크\"" },
    { head: "플레이 링크", body: "스토어, itch.io, 체험판처럼 실제로 받아 보거나 해 볼 수 있는 주소를 넣어요." },
    { head: "내가 만든 게임", body: "다른 게임의 이름, 이미지, 영상을 쓰지 않아요. 함께 만든 팀이면 소개에 팀 이름을 적어요." },
  ],
  title: "등록현황",
  // 휴대폰에서 "내 게임 등록" 단추 옆에 줄을 바꿔 서므로 짧게 줄였다(2026-11-20 사용자 "글자가 잘리는데"). 뜻은 같다
  lead: "신청한 게임의 승인 상태를 확인해요. 승인이 끝나야 인디 게임 목록에 올라가요.",
  total: "전체 신청",
  appliedAt: "신청일",
  applied: "신청",
  pendingShort: "운영진이 확인하고 있어요",
  emptyLead: "내 게임 등록으로 첫 게임을 올려 보세요.",
  /** 줄마다 세우는 진행 단계 셋(components/indie/review-steps) */
  stepApplied: "등록 신청",
  stepReview: "운영진 확인",
  stepDone: "등록 완료",
  stepRejected: "반려",
  stepsLabel: "등록 진행 단계",
  stepLiveSr: "(진행 중)",
  stepDoneSr: "(끝남)",
  noTagline: "한 줄 소개가 아직 없어요",
  viewGame: "게임 보기",
  edit: "수정하기",
} as const;

/**
 * 참여 권유 판(components/ui/invite-panel) 문구 — 게임이 아직 적은 화면 아래에 선다(2026-11-16 사용자 "비어 보이지 않게, 회원 유도").
 * 화면마다 그 자리에서 할 수 있는 다음 행동 하나를 권한다. 가입 단추는 늘 같은 말이다
 */
export const INVITE_MESSAGES = {
  join: "무료로 가입하기",
  fame: { title: "다음 달 명예의 전당 주인공이 되어 보세요", body: "게임을 등록하면 찜, 조회, 댓글이 쌓일 때마다 순위가 올라가요. 순위는 매달 새로 시작해요.", action: "내 게임 등록하기" },
  // 슈퍼루키 본문은 "한 달 동안 받은 반응으로 겨룬다" 를 뺐다 — 바로 위 각주, 화면 설명과 같은 말이었다(2026-11-20 점검).
  // 같은 날 사용자 "문구도 변경" — 설명하는 말("갓 나온 게임은 30일 동안 서요")을 권유하는 말로 바꾸고 30일은 본문으로 내린다
  indie: { title: "만든 게임을 소개해 보세요", body: "운영진 확인을 거쳐 이 목록과 명예의 전당에 올라가요. 등록은 무료예요.", action: "내 게임 등록하기" },
  playtests: { title: "출시 전에 플레이어 의견을 받아 보세요", body: "등록한 게임으로 테스트를 열면 신청한 회원에게 바로 연락할 수 있어요. 테스터로 참여하려면 가입만 하면 돼요.", action: "테스트 열기" },
} as const;
