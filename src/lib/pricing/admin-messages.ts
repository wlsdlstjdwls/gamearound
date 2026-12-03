// 관리자 "상품등록"(/admin/pricing), "프로모션등록"(/admin/discounts) 화면 문구(2026-10-28, 2026-10-29 화면을 둘로 나눔).
import type { CatalogProduct } from "@/lib/pricing/settings";

export const PRICING_ADMIN_MESSAGES = {
  lead: "개발자에게 파는 광고 상품과 멤버십, 요금 카드 문구를 정해요. 저장하면 요금 화면과 다음 주문부터 바로 바뀌어요.",
  discountsLead: "기간을 정해 값을 깎아 줘요. 저장하면 요금 화면과 다음 주문부터 바로 걸려요.",
  preview: "요금 화면 열기",
  /** 요금 화면은 새 탭으로 연다(2026-10-29 사용자) — 고치던 폼을 떠나지 않고 실제 화면과 견준다 */
  newWindow: "(새 창에서 열림)",
  previewTitle: "미리 보기",
  previewTier: "보고 있는 카드",
  save: "저장",
  saveShortcut: "저장 (Ctrl+S)",
  /** 판매 상품 표에서 저장 전 바뀐 줄의 꼬리표(백오피스의 변경 행 표시) */
  changed: "변경",
  saving: "저장 중",
  saved: "저장했어요",
  failed: "저장하지 못했어요. 입력값을 확인해 주세요",
  invalid: "필수값이 비었거나 범위를 벗어난 항목이 있어요",
  /** 저장 검사에 걸렸을 때 머리, 상태줄 한 줄. 첫 칸의 까닭을 같이 말한다 — "틀린 칸이 있어요" 만으로는 어디를 볼지 몰랐다 */
  invalidAt: (n: number, first: string) => (n > 1 ? `오류 항목 ${n}건 | ${first}` : `오류 항목 | ${first}`),
  /** 칸별 검사 문구(lib/pricing/admin-validation). 범위로 안 읽히는 규칙만 여기 둔다 — 범위는 lib/admin/validation 이 스키마 한계값으로 만든다 */
  errEndBeforeStart: "종료일이 시작일보다 앞이에요",
  errPriceNotBelow: "할인가가 정가보다 낮아야 해요",
  errTargetGone: "대상 상품이 없어요",
  errDuplicateName: "같은 이름의 상품이 있어요",
  errBundleParts: "노출 영역별 구성 상품을 하나씩 선택해 주세요",
  /** 묶음 상세의 구성 상품 칸 */
  fieldParts: "구성 상품",
  partSlot: { indie_top: "인디 목록 고정 상품", promo_pin: "홍보 게시판 고정 상품" },
  partNone: "선택",
  partOption: (name: string, days: number, price: string) => `${name} | ${days}일 | ${price}`,
  reset: "되돌리기",
  /** 툴바 조회로 서버 값을 다시 읽었을 때 상태줄 */
  reloaded: "저장된 값을 다시 불러왔어요",
  dirty: "저장하지 않은 변경사항이 있어요",
  rowLeaveTitle: "저장하지 않은 변경사항이 있어요",
  rowLeaveConfirm: "선택한 행에 저장하지 않은 변경사항이 있어요. 저장하고 이동할까요?",
  rowLeaveSave: "저장",
  rowLeaveDiscard: "저장 안 함",
  leaveConfirm: "저장하지 않은 변경사항이 있어요. 저장하지 않고 이동할까요?",
  leave: "저장 안 하고 이동",

  // ---- 상품등록 화면 구성(2026-10-29 밤, 백오피스 상품등록 꼴: 조회조건, 왼쪽 목록, 오른쪽 상세 탭) ----
  searchLabel: "조회조건",
  searchKind: "구분",
  searchSale: "판매여부",
  searchName: "상품명",
  searchAll: "전체",
  rowKindLabels: { indie: "인디 고정", pin: "홍보 고정", both: "묶음", membership: "멤버십" },
  saleLabels: { on: "판매", off: "중지" },
  listLabel: "상품 목록",
  listEmpty: "조건에 맞는 상품이 없어요",
  listFooter: (n: number, off: number) => `${n}건 | 판매중지 ${off}건은 흐리게`,
  tabBasic: "기초정보",
  tabPrice: "가격정보",
  tabCopy: "카드문구",
  sectionProduct: "상품 정보",
  sectionPromos: "적용 프로모션",
  fieldCode: "상품코드/명",
  fieldName: "상품명",
  fieldDays: "기간",
  fieldSale: "판매여부",
  fieldKind: "구분",
  fieldCycle: "결제주기",
  fieldCredits: "월 제공 이용권",
  fieldPrice: "판매가",
  fieldBundleList: "단품 합계",
  fieldRate: "할인율",
  kindSingle: "단품(노출 영역 1)",
  kindBundle: "묶음(노출 영역 2)",
  saleOn: "판매 중",
  saleOff: "판매 중지",
  promosNone: "적용 중인 프로모션이 없어요",
  pickHint: "왼쪽 목록에서 상품을 선택해 주세요",
  pricesTitle: "판매 상품",
  pricesLead: "광고 상품을 더하고 지울 수 있어요. 새 상품은 판매가 꺼진 채로 생겨요. 판매를 끄면 요금 화면에서 빠지고 새 주문을 받지 않아요.",
  addProduct: "상품 추가",
  newProductName: "새 광고 상품",
  newRow: "새 상품",
  removeProduct: (name: string) => `${name} 삭제`,
  removedNote: (n: number) => `삭제한 상품 ${n}개는 저장하면 사라져요(걸린 프로모션도 같이)`,
  productsEmpty: "광고 상품이 없어요. 상품 추가를 눌러 만들어요",
  productsFull: (n: number) => `상품은 ${n}개까지 만들 수 있어요`,
  /** 프로모션 대상이 지운 상품일 때 */
  goneProduct: "지운 상품",
  colSlots: "노출 영역",
  daysUnit: "일",
  /** 자리 고르기. 자리 둘이면 묶음이라 인디 게임과 홍보 글을 같이 고른다 */
  slotChoices: { indie: "인디 목록 고정", pin: "홍보 게시판 고정", both: "둘 다(묶음)" },
  /** 판매 상품 표의 머리 칸(2026-10-29 사용자 "공백이 많고 컴팩트하지 않다" — 묶음 판 둘을 표 한 장으로) */
  colProduct: "상품",
  colCycle: "기간",
  colPrice: "판매가",
  colCredits: "월 제공 이용권",
  cycleMonthly: "매달",
  creditsUnit: "장",
  onSale: "판매",
  /** 값 칸 안 오른쪽 끝 단위. 줄마다 "값(원)" 이름표를 세우던 자리를 대신한다(2026-10-28) */
  won: "원",

  copyTitle: "요금 카드 문구",
  copyLead: "카드를 골라 문구를 수정해요. 값이 바뀌는 자리는 칸 끝 \"변수 삽입\" 을 누르거나 칸에서 { 를 쳐서 넣어요.",
  /** 칸마다 붙는 자리표시 넣기 단추(pricing-form/token-menu). 칸에서 { 를 쳐도 같은 목록이 뜬다 */
  tokenButton: "변수 삽입",
  tokenButtonLabel: "자동 치환 변수 삽입",
  copyTabs: "수정할 카드",
  groupHead: "카드 헤더",
  groupPrice: "가격 영역",
  groupBenefits: "혜택 영역",
  groupAction: "구매 버튼 영역",
  /**
   * 칸 이름은 커머스 백오피스 용어로 부른다(2026-10-30 사용자 "용어 전문적으로"). 10-29 의 "이름 위 작은 글" 꼴 풀어쓰기는
   * 위치를 말로 설명하느라 길고 어설펐다 — 이제 칸에 포커스를 두면 미리 보기가 자리를 가리키므로(screen/preview-spot) 이름은 용어로 충분하다
   */
  fields: {
    name: "상품 표시명",
    eyebrow: "상단 보조문구",
    summary: "요약문구",
    tag: "강조 배지",
    now: "즉시혜택 문구",
    base: "혜택 머리말",
    lines: "혜택 항목",
    hint: "업셀 안내문구",
    cta: "구매 버튼명",
    benefits: "멤버십 혜택",
  },
  /** 색 고르기(pricing-form/color-picker, lib/pricing/copy-tones). 화면엔 색 동그라미만 서고 이름은 낭독기와 팝업 제목이 읽는다 */
  colorOf: (field: string) => `${field} 색상`,
  colorTrigger: (label: string, name: string) => `${label}: ${name}, 바꾸기`,
  colorCustom: "직접 선택",
  colorEyedropper: "스포이트",
  promoTone: "고객노출명 배지 색상",
  toneLabels: { acc: "파랑", plum: "보라", plumSolid: "진한 보라", hot: "빨강 채움", danger: "빨강", neutral: "회색", mut: "회색" },


  // ---- 프로모션등록 화면 구성(2026-10-29 밤, 백오피스 일반프로모션 꼴) ----
  promoSearchUse: "사용여부",
  promoSearchPhase: "진행상태",
  promoSearchTarget: "적용 상품",
  promoSearchName: "프로모션명",
  useLabels: { on: "사용", off: "미사용" },
  promoListLabel: "프로모션 목록",
  promoListEmpty: "조건에 맞는 프로모션이 없어요",
  promoPickHint: "왼쪽 목록에서 프로모션을 선택해 주세요",
  promoTabBasic: "기본정보",
  promoTabBenefit: "혜택",
  promoTabTarget: "적용대상",
  promoSectionBasic: "프로모션 정보",
  promoSectionPeriod: "기간",
  promoSectionBenefit: "할인 정보",
  promoSectionTarget: "적용 상품",
  promoFieldCode: "프로모션코드/명",
  promoFieldName: "고객노출명",
  promoFieldUse: "사용여부",
  promoFieldPhase: "진행상태",
  promoFieldRegular: "정가",
  promoFieldPrice: "할인가",
  promosTitle: "프로모션",
  promosLead: "같은 상품에 여럿이 걸리면 가장 최근에 등록한 하나만 써요(겹쳐 깎지 않아요). 기간을 비우면 끝없이 이어져요.",
  promosEmpty: "프로모션이 없어요",
  /** 프로모션 표 머리와 고치는 판(2026-10-29, 목록 표 + 고른 줄 상세) */
  colPromo: "프로모션",
  colDeal: "할인가",
  colPeriod: "기간",
  editTitle: "선택한 프로모션",
  editHint: "목록에서 행을 선택해 주세요",
  addPromo: "프로모션 추가",
  removePromo: "삭제",
  deleteNewConfirm: (name: string) => `저장하지 않은 새 줄 "${name}" 을 지울까요?`,
  promoActive: "켜기",
  promoLabel: "고객노출명",
  promoTarget: "적용 상품",
  promoKind: "할인 방식",
  promoValue: "할인값",
  promoAudience: "적용 대상자",
  promoStarts: "시작일",
  promoEnds: "종료일",
  kindLabels: { percent: "비율", price: "금액" },
  /**
   * 적용 대상자는 "누구에게" 다(promotion.audience) — 처음 결제하는 회원만인가, 모든 회원인가. 어느 결제에 거는지가 아니다:
   * 멤버십 할인은 둘 다 첫 달 결제에만 걸리고 갱신은 정가다(services/membership/charge, quote 의 first).
   * 10-30 용어 정리 때 "모두" 를 "전체 결제" 로 바꿨더니 매달 할인처럼 읽혔다(사용자 "전체 결제로 바꿔도 다음 달부터 정가"). 사람을 가리키는 말로 둔다
   */
  audienceLabels: { first: "첫 결제 회원", returning: "재가입 회원", all: "전체 회원" },
  /** 적용 개월(멤버십). 0 은 매달 계속. 고르기 칸에 서는 순서가 이 값들의 순서다 */
  promoMonths: "적용 개월",
  monthsChoices: [1, 2, 3, 6, 12, 0] as const,
  monthsLabel: (n: number) => (n === 0 ? "매달 계속" : n === 1 ? "첫 달만" : `${n}개월`),
  /** 중지 범위(멤버십). 이미 이 프로모션으로 가입한 회원을 어떻게 할지 */
  promoStopScope: "중지 범위",
  /** 중단 사유와 중지 범위를 한 줄에 세울 때의 이름표(멤버십 대상) */
  promoStopReasonScope: "중단 사유/범위",
  stopScopeLabels: { new: "신규 가입만 중지", all: "기존 회원도 중지" },
  /** 시작한 프로모션은 조건 칸이 잠긴다(lib/pricing/promo-terms). 상세 제목 옆 딱지와 저장 거절 문구 */
  promoLockedTag: "진행 중 | 중지만 가능",
  errPromoLocked: "시작한 프로모션은 조건을 바꾸거나 지울 수 없어요. 진행상태만 바꿀 수 있어요",
  newPromoLabel: "첫 결제 할인",
  statusLabels: { live: "진행 중", stopped: "중단" },
  stopReasonLabels: { manual: "운영 중단", price_change: "가격변동 중단", before: "시작 전", after: "기간 종료" },
  promoFieldStopReason: "중단 사유",
  /** 줄 머리 한 문장. 칸 여덟을 읽지 않아도 무엇이 누구에게 얼마나 걸리는지 보이게 */
  promoSummary: (target: string, audience: string, deal: string, period: string) => `${target}, ${audience}, ${deal}, ${period}`,
  dealPercent: (n: number) => `${n}% 할인`,
  dealPrice: (won: string) => won,
  periodAlways: "기간 제한 없음",
  periodRange: (from: string, to: string) => `${from} ~ ${to}`,
  periodOpen: "제한 없음",
} as const;

/** 자리 고르기 칸의 값. 자리 목록(slots)을 셋 중 하나로 접는다 */
export const SLOT_CHOICES = ["indie", "pin", "both"] as const;
export type SlotChoice = (typeof SLOT_CHOICES)[number];

export function slotChoiceOf(slots: CatalogProduct["slots"]): SlotChoice {
  return slots.length > 1 ? "both" : slots[0] === "indie_top" ? "indie" : "pin";
}

/** 요금 카드 셋. 싼 것부터(components/payments/plan-cards) */
export const TIER_LABELS = { single: "단품 광고", bundle: "묶음 광고", membership: "메이커 멤버십" } as const;
