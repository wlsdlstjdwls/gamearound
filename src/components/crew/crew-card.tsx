// 큰 카드(기획서 7.1 크게 보기, 팩 열기 결과). 카드 틀은 fitin 카드(번호, 등급 꼬리표, 그림, 이름)에
// 카드게임의 일반 문법(체력, 기술, 특성, 능력치, 설명 글, 희귀도, 세트 번호)을 얹은 우리 틀이다.
// 특정 카드게임 고유의 틀(테두리 색 체계, 약점과 저항 줄)은 따르지 않는다(세계관 문서 카드 틀 규칙).
import { CrewIcon, CrewSprite } from "@/components/crew/crew-sprite";
import { SPARK_STAGGER_S, SPARKS, sceneStyle } from "@/components/crew/crew-scene";
import { CREW_TOTAL, crewFlavor, padNo, type CrewCard as Card } from "@/lib/crew/catalog";
import { WORLD } from "@/lib/crew/world";
import { cn } from "@/lib/cn";

export function CrewSparks() {
  return SPARKS.map(([x, y], i) => (
    <i key={i} aria-hidden className="crew-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * SPARK_STAGGER_S}s` }} />
  ));
}

export function CrewCard({ card, rare, className }: { card: Card; rare: boolean; className?: string }) {
  const wr = WORLD.races[card.race], wc = WORLD.classes[card.cls], fam = WORLD.families[card.family];
  return (
    <article aria-label={`${card.name} 카드${rare ? ", 레어" : ""}`} className={cn("crew-card text-left", rare && "crew-rare", className)}>
      <header className="flex items-baseline justify-between gap-2 px-1 pt-0.5">
        <h3 className="text-base font-extrabold tracking-tight">{card.name}</h3>
        <span className="crew-mono whitespace-nowrap text-[17px] font-extrabold">
          <small className="crew-dim mr-0.5 text-[10px]">체력</small> {card.hp}
        </span>
      </header>
      <div className="crew-mut flex items-center gap-1.5 px-1 pb-2 pt-1 text-[11px]">
        <CrewIcon name={fam.icon} />
        <span>{card.raceName} | {fam.guild}</span>
        {rare && <b className="crew-tag ml-auto px-1.5 text-[10px]">레어</b>}
      </div>
      <div className="crew-scene crew-card-art" style={sceneStyle(card)}>
        {rare && <CrewSparks />}
        <CrewSprite card={card} />
      </div>
      <p className="crew-mono crew-dim truncate px-1 py-1.5 text-[10px]">
        No.{padNo(card.no)} | 키 {wr.height} | 좋아하는 장르 {wc.genre}
      </p>
      <div className="crew-paper flex flex-col gap-1.5 px-2.5 py-2">
        {([["기술", wc.skill], ["특성", wr.trait]] as const).map(([label, [name, text]]) => (
          <div key={label} className="grid grid-cols-[auto_1fr] items-baseline gap-x-2">
            <b className="crew-paper-label text-[10px]">{label}</b>
            <strong className="text-[13px]">{name}</strong>
            <p className="crew-paper-text col-start-2 mt-px text-[11px] leading-snug">{text}</p>
          </div>
        ))}
        <dl className="crew-paper-rule flex gap-1 pt-1.5">
          {WORLD.stats.map((s, i) => (
            <div key={s} className="flex-1 text-center">
              <dt className="crew-paper-label text-[10px] font-semibold">{s}</dt>
              <dd className="crew-mono text-[13px] font-extrabold">{card.stats[i]}</dd>
            </div>
          ))}
        </dl>
        <p className="crew-paper-flavor pt-1.5 text-[11px] italic leading-normal">{crewFlavor(card)}</p>
      </div>
      <footer className="crew-dim flex justify-between gap-1.5 whitespace-nowrap px-1 pt-1.5 text-[10px]">
        <span>{rare ? "레어" : "일반"}</span>
        <span>{WORLD.set}</span>
        <span>{padNo(card.no)}/{CREW_TOTAL}</span>
      </footer>
    </article>
  );
}

/** 카드 뒷면: 픽셀 손전등. 팩을 열기 전, 뒤집기 전에 보인다 */
export function CrewBack({ className }: { className?: string }) {
  return (
    <div className={cn("crew-back", className)}>
      <div className="text-center">
        <svg viewBox="0 0 24 24" aria-hidden className="crew-px mx-auto w-24">
          <rect x="8" y="8" width="8" height="3" fill="#a9b4c2" />
          <rect x="9" y="11" width="6" height="2" fill="#a9b4c2" />
          <rect x="10" y="13" width="4" height="10" fill="#b9c3cf" />
          <rect x="10" y="15" width="4" height="1" fill="#9b6a43" />
          <rect x="9" y="9" width="6" height="1" fill="#fff6c8" />
          {[[11, 3], [12, 3], [11, 4], [12, 4], [6, 5], [7, 6], [17, 5], [16, 6]].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#f2c14e" />
          ))}
        </svg>
        <p className="mt-3 font-extrabold tracking-[0.12em]">손전등 도감</p>
        <small className="crew-dim">{WORLD.name}</small>
      </div>
    </div>
  );
}
