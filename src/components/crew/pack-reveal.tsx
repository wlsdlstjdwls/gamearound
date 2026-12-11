"use client";
// 팩 열기 연출(기획서 5.1 연출). 누른 순간 뒷면 덱이 먼저 서고(규약 6장 "누른 순간 화면이 먼저 바뀐다"),
// 서버 결과가 오면 앞에서부터 한 장씩 뒤집는다. 누르면 다음 장, "건너뛰기" 는 남은 장을 한꺼번에 모아 보여 준다.
// 뒤집기는 transform 만 움직이고 맨 앞 카드에만 효과를 건다(fitin 성능 교훈). 움직임 줄이기 설정이면 바로 결과다(crew.css).
import { useState } from "react";
import { CrewBack, CrewCard } from "@/components/crew/crew-card";
import { CrewTileFace } from "@/components/crew/crew-tile";
import { Button } from "@/components/ui/button";
import { crewCard } from "@/lib/crew/catalog";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { cn } from "@/lib/cn";
import type { OpenedCardDto } from "@/server/services/crew/dto";

function outcomeText(c: OpenedCardDto): string {
  return fill(M.outcome[c.outcome], { 별: c.stars });
}

/** pending: 결과를 기다리는 장 수. results 가 오면 그 수로 바뀐다 */
export function PackReveal({ pending, results, onDone }: { pending: number; results: OpenedCardDto[] | null; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [summary, setSummary] = useState(false);
  const total = results?.length ?? pending;
  const current = results?.[index] ?? null;
  const last = index >= total - 1;

  const advance = () => {
    if (!results) return;
    if (!flipped) return setFlipped(true);
    if (last) return total > 1 ? setSummary(true) : onDone();
    setIndex((i) => i + 1);
    setFlipped(false);
  };

  if (summary && results) {
    return (
      <div className="flex flex-col gap-4">
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2.5">
          {results.map((c, i) => (
            <li key={`${c.code}-${i}`} className="flex flex-col gap-1 text-center">
              <CrewTileFace card={crewCard(c.code)} rare={c.rare} />
              <span className={cn("text-[12px] font-semibold", c.outcome === "new" || c.outcome === "newRare" ? "text-acc" : "text-dim")}>{outcomeText(c)}</span>
            </li>
          ))}
        </ul>
        <Button variant="primary" size="md" onClick={onDone} className="self-end">
          {M.done}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-[13px] text-dim" aria-live="polite">
        {results ? `${index + 1} / ${total}` : M.openingLabel}
      </p>
      <button
        type="button"
        onClick={advance}
        disabled={!results}
        aria-label={flipped && current ? `${crewCard(current.code).name}, ${outcomeText(current)}. ${last ? M.done : M.next}` : M.flipLabel}
        className="crew-flip press w-[min(300px,80vw)] rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        data-open={flipped && Boolean(current)}
      >
        <span className="crew-flip-inner block">
          {current ? (
            <span className="crew-flip-face crew-flip-front block">
              <CrewCard card={crewCard(current.code)} rare={current.rare} />
            </span>
          ) : (
            <span className="block aspect-[5/8]" />
          )}
          <CrewBack className={cn("crew-flip-face crew-flip-back", !results && "animate-pulse")} />
        </span>
      </button>
      <p className={cn("min-h-6 text-[15px] font-bold", current && (current.outcome === "new" || current.outcome === "newRare") ? "text-acc" : "text-ink")}>
        {flipped && current ? outcomeText(current) : ""}
      </p>
      <div className="flex gap-2">
        {results && total > 1 && !last && (
          <Button variant="secondary" size="md" onClick={() => setSummary(true)}>
            {M.skip}
          </Button>
        )}
        <Button variant="primary" size="md" onClick={advance} disabled={!results}>
          {!flipped ? M.flip : last ? M.done : M.next}
        </Button>
      </div>
    </div>
  );
}
