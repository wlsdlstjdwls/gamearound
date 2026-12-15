// 팩 겉면(224 × 330). 찢기 연출이 같은 그림을 세 번(몸통, 남은 윗단, 찢기는 윗단) 겹쳐 잘라 쓴다.
// 위아래 톱니 모서리는 과자 봉지 모양이다. 가로로 꽉 찬 띠는 넣지 않는다(전역 지시: 색 띠 금지) — fitin 팩의 흰 줄 둘은 뺐다.
// 색은 crew.css 의 카드 틀 색을 클래스로 입힌다(SVG 속성에는 var() 를 못 쓴다).
import { useId, type RefObject } from "react";
import { CrewTorch } from "@/components/crew/crew-card";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";

/** 톱니 모서리 봉지 윤곽(fitin 팩과 같은 꼴) */
const OUTLINE =
  "M8 0 L216 0 L224 8 L216 16 L224 24 L216 32 L224 40 L224 290 L216 298 L224 306 L216 314 L224 322 L216 330 L8 330 L0 322 L8 314 L0 306 L8 298 L0 290 L0 40 L8 32 L0 24 L8 16 L0 8 Z";

export function PackArt({ title, name, sub }: { title: string; name: string; sub: string }) {
  const id = useId();
  return (
    <svg className="cs-pack-art" viewBox="0 0 224 330" aria-hidden>
      <defs>
        <pattern id={`${id}p`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="7" height="16" className="cs-pack-stripe" />
        </pattern>
        <clipPath id={`${id}c`}>
          <path d={OUTLINE} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="224" height="330" className="cs-pack-fill" />
        <rect width="224" height="330" fill={`url(#${id}p)`} />
      </g>
      <text x="112" y="88" textAnchor="middle" className="cs-pack-title">
        {title}
      </text>
      <circle cx="112" cy="168" r="58" className="cs-pack-disc" />
      <circle cx="112" cy="168" r="63" fill="none" strokeWidth="1.5" strokeDasharray="2 5" className="cs-pack-dash" />
      <foreignObject x="72" y="128" width="80" height="80">
        <CrewTorch className="h-full w-full" />
      </foreignObject>
      <text x="112" y="252" textAnchor="middle" className="cs-pack-name">
        {name}
      </text>
      <text x="112" y="272" textAnchor="middle" className="cs-pack-sub">
        {sub}
      </text>
    </svg>
  );
}

/** 봉지가 찢기는 톱니 자국(흰 종이 단면) */
export const RIP_PATH = `M0 0 ${Array.from({ length: 38 }, (_, i) => `L${i * 6 + 3} ${i % 2 ? 7 : 3} L${i * 6 + 6} ${i % 2 ? 2 : 6}`).join(" ")} L224 0 Z`;

type Div = RefObject<HTMLDivElement | null>;

/**
 * 찢을 수 있는 팩: 몸통, 봉지 입, 톱니 자국, 윗단 두 장(남는 쪽, 찢겨 나가는 쪽), 점선. 움직임은 stage/tear 가 ref 로 맡는다.
 * className 은 고정이다 — 찢기가 붙이고 떼는 클래스(cs-pack--idle 등)를 React 가 덮어쓰지 않게
 */
export function StagePack({ pending, packRef, tornRef, restRef, ripRef, lineRef }: { pending: number; packRef: Div; tornRef: Div; restRef: Div; ripRef: Div; lineRef: Div }) {
  const art = <PackArt title={M.stage.packTitle} name={M.stage.packName} sub={fill(M.stage.packSub, { 개수: pending })} />;
  return (
    <div ref={packRef} className="cs-pack cs-pack--idle" role="img" aria-label={M.stage.hintTear}>
      <div className="cs-pack-body">
        {art}
        <div className="cs-sheen" />
      </div>
      <div className="cs-mouth" />
      <div ref={ripRef} className="cs-rip">
        <svg viewBox="0 0 224 8" preserveAspectRatio="none" aria-hidden>
          <path d={RIP_PATH} />
        </svg>
      </div>
      <div className="cs-pack-top">
        <div ref={restRef} className="cs-tp">
          {art}
        </div>
        <div ref={tornRef} className="cs-tp cs-torn">
          {art}
        </div>
      </div>
      <div ref={lineRef} className="cs-tearline">
        <span aria-hidden className="cs-scissor">
          ✂
        </span>
      </div>
    </div>
  );
}
