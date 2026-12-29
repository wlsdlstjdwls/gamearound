"use client";
// 게임 카드에 올렸을 때 뜨는 말풍선(2026-12-29 사용자 "게임카드에 마우스호버시 툴팁 기능도 넣자", 시안 2번: 제목, 기기, 출시일).
//
// 담는 것은 카드에 안 보이는 것뿐이다 — 잘릴 수 있는 전체 제목, 11-16 에 카드에서 걷은 기기 표기, 출시일.
// 값, 할인은 넣지 않는다(시안 3번을 고르지 않았다. 판매 사이트가 아니라 가격을 앞세우지 않는다).
// 카드(game-card)는 서버 컴포넌트라 올림 상태를 못 갖는다 — 이 파일이 카드 바깥 상자만 클라이언트로 맡는다.
// 줄(rows)은 서버가 만들어 넘긴다: 기기 묶기, 날짜 표기 도우미를 클라이언트 묶음에 싣지 않으려고.
import { useTooltip } from "@/components/ui/tooltip";

/** 말풍선의 줄 하나: [이름, 값] */
export type GameCardTipRow = readonly [string, string];

export function GameCardTip({ title, rows, className, children }: { title: string; rows: readonly GameCardTipRow[]; className?: string; children: React.ReactNode }) {
  const content = (
    <span className="flex flex-col gap-0.5 text-left">
      <b className="text-[13px] font-bold leading-[1.45]">{title}</b>
      <span className="grid grid-cols-[auto_1fr] gap-x-2.5">
        {rows.map(([name, value]) => (
          <span key={name} className="contents">
            <span className="opacity-65">{name}</span>
            <span>{value}</span>
          </span>
        ))}
      </span>
    </span>
  );
  // 줄이 없으면 꺼 둔다 — 그때는 제목의 잘림 말풍선이 혼자 일한다(game-card).
  // 터치는 길게 눌러야 뜬다("press") — 한 번 누름은 상세로 가는 뜻이다. 초점은 안의 제목 링크가 받을 때 띄운다(focusWithin)
  const { triggerProps, tooltip } = useTooltip<HTMLDivElement>(title, rows.length > 0, "press", content, true);
  return (
    <>
      <div {...triggerProps} className={className}>
        {children}
      </div>
      {tooltip}
    </>
  );
}
