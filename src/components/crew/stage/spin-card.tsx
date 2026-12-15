// 무대 위 3D 카드 한 장: 두께(옆면 몇 겹), 뒷면(손전등), 앞면(큰 카드 틀). 돌리기는 stage/spin 이 transform 으로 맡는다.
// 앞면이 흐름 안에 서서 카드 높이를 정하고 뒷면, 옆면은 그 위에 겹친다 — 카드마다 글 길이가 달라 높이를 고정하지 않는다.
// transform 은 JS 가 직접 쓰므로 여기서는 style 을 넘기지 않는다(React 가 다시 그릴 때 덮어쓰지 않게).
import type { Ref } from "react";
import { CrewBack, CrewCard } from "@/components/crew/crew-card";
import type { CrewCard as Card } from "@/lib/crew/catalog";
import type { CrewGrade } from "@/lib/crew/grades";
import { cn } from "@/lib/cn";

/** 옆면 겹(px, 카드 가운데 기준). 다섯 겹이면 돌릴 때 두께가 보이고 더 늘려도 차이가 없었다(fitin) */
const SLICE_Z = [-1.6, -0.8, 0, 0.8, 1.6] as const;

export type CardStamp = { text: string; owned: boolean } | null;

export function SpinCard({
  card, grade, shiny, stamp, cardRef, className,
}: { card: Card; grade: CrewGrade; shiny: boolean; stamp?: CardStamp; cardRef?: Ref<HTMLDivElement>; className?: string }) {
  return (
    <div ref={cardRef} className={cn("cs-card", className)}>
      {/* 안쪽 판: 두구두구, 툭 커짐 같은 크기 연출은 여기에 건다. 바깥(cs-card)의 transform 은 돌리기가 프레임마다 쓴다 */}
      <div className="cs-card-in">
      {SLICE_Z.map((z) => (
        <i key={z} aria-hidden className="cs-slice crew-notch" style={{ translate: `0 0 ${z}px` }} />
      ))}
      <div aria-hidden className="cs-face cs-back crew-notch">
        <CrewBack className="h-full" />
        <i className="cs-gloss" />
      </div>
      <div className="cs-face cs-front crew-notch">
        <CrewCard card={card} grade={grade} shiny={shiny} />
        <i aria-hidden className="cs-sweep" />
        <i aria-hidden className="cs-gloss" />
        <i aria-hidden className="cs-trace" />
        {stamp && <span className={cn("cs-stamp", stamp.owned && "cs-stamp--owned")}>{stamp.text}</span>}
      </div>
      </div>
    </div>
  );
}
