// 하나만 고르는 칩 줄 — 개발 단계(./stage-chips)와 플레이테스트 모집 기간(./playtest-manage)이 같이 쓴다(AGENTS 3장).
// 내 게임 등록의 칩 모양 그대로다: 안 고른 칩도 테두리(outline), 고른 칩은 먹색으로 채운다(2026-12-03 사용자 "개발단계 버튼들이 구분이 안됨").
// 라디오를 sr-only 로 품어 화살표 키 이동, 낭독기 "몇 개 중 몇째" 를 브라우저가 그대로 준다. name 을 주면 폼 값으로 함께 실린다.
// 여러 개 고르는 칩(ToggleChip, 플랫폼과 장르)도 여기 둔다 — 고른 칩이 먹색인 모양이 두 줄에서 같아야 해서다
// (2026-12-03 사용자 "플랫폼, 장르도 선택하면 검은색으로". 전에는 고른 칩이 브랜드 옅은 면이라 개발 단계 칩과 달랐다).
// 상태가 없어 "use client" 를 붙이지 않는다 — 부르는 쪽이 클라이언트 컴포넌트다.
import { chipClass } from "@/components/ui/chip";

/** 키보드 초점 고리 — 칩 안 입력은 sr-only 라 감싼 이름표에 고리를 단다 */
const CHIP_FOCUS = "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink";

function pickClass(on: boolean): string {
  return chipClass({ active: on, ink: on, outline: true, className: CHIP_FOCUS });
}

/** 켜고 끄는 칩 하나(체크 칸을 품는다). name 으로 폼 값에 여러 개가 함께 실린다 */
export function ToggleChip({ name, value, on, onToggle, children }: { name: string; value: string; on: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <label className={pickClass(on)}>
      <input type="checkbox" name={name} value={value} checked={on} onChange={onToggle} className="sr-only" />
      {children}
    </label>
  );
}

export function ChoiceChips<T extends string>({ value, options, onChange, name, label }: { value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void; name: string; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <label key={o.value} className={pickClass(value === o.value)}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}
