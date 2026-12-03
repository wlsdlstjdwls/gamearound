// 내 게임 등록 폼의 칩 한 줄 — 이름표는 왼쪽, 칩은 오른쪽(넓은 화면). 좁은 화면은 이름표가 위에 선다.
// 2026-12-03(사용자 "컴팩트하지 못하네"): 플랫폼, 장르, 개발 단계가 이름표 줄, 칩 줄, 도움말 줄로 세 줄씩 먹었다.
// 칩은 짧아서 이름표를 옆에 세우면 한 줄로 끝난다. 이름표 폭은 TextField labelSide 와 같은 --field-label-w 를 쓴다.
// fieldset/legend 대신 role="group" 을 쓰는 이유: legend 는 격자 칸이 되지 못해(브라우저가 테두리 위에 따로 그린다) 옆 배치가 깨진다.
// 서버, 클라이언트 양쪽에서 부르므로 "use client" 를 붙이지 않는다.
import { useId } from "react";
import { RequiredMark } from "@/components/ui/required-mark";
import { FIELD_LABEL_CLASS } from "@/components/ui/field-classes";
import { cn } from "@/lib/cn";

export function FormChipRow({ label, required, note, children }: { label: string; required?: string; note?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="grid gap-1.5 sm:grid-cols-[var(--field-label-w,112px)_minmax(0,1fr)] sm:items-start sm:gap-3">
      <span id={id} className={cn(FIELD_LABEL_CLASS, "sm:pt-1.5")}>
        {label}
        {required && <RequiredMark>{required}</RequiredMark>}
        {note && <span className="block text-[11.5px] font-normal text-dim">{note}</span>}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
