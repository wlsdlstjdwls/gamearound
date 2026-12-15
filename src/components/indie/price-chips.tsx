// 가격 방식 고르기 칩(lib/indie/constants 의 INDIE_PRICE_MODELS, 2026-12-15 사용자 "무료인지 체험판인지 등 입력 받으면 안되나, 선택사항으로").
// 모양은 개발 단계 칩(./stage-chips)과 같은 하나만 고르는 칩 줄이다. 맨 앞 "적지 않음" 이 빈 값이라 고르지 않고 넘어갈 수 있다.
import { ChoiceChips } from "@/components/indie/choice-chips";
import { INDIE_PRICE_MODELS, type IndiePriceModel } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M, INDIE_PRICE_LABEL } from "@/lib/indie/messages";

const OPTIONS: readonly { value: IndiePriceModel | ""; label: string }[] = [
  { value: "", label: M.priceNone },
  ...INDIE_PRICE_MODELS.map((m) => ({ value: m, label: INDIE_PRICE_LABEL[m] })),
];

export function PriceChips({ value, onChange }: { value: IndiePriceModel | ""; onChange: (v: IndiePriceModel | "") => void }) {
  return <ChoiceChips name="priceModel" value={value} options={OPTIONS} onChange={onChange} label={M.priceLabel} />;
}
