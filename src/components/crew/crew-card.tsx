// 큰 카드(기획서 7.1 크게 보기, 팩 열기 결과). 카드 틀은 fitin 카드(번호, 등급 꼬리표, 그림, 이름)에
// 카드게임의 일반 문법(체력, 기술, 특성, 능력치, 설명 글, 희귀도, 세트 번호)을 얹은 우리 틀이다.
// 특정 카드게임 고유의 틀(테두리 색 체계, 약점과 저항 줄)은 따르지 않는다(세계관 문서 카드 틀 규칙).
import { crewPixelFont } from "@/components/crew/pixel-font";
import { CrewBackdrop, CrewIcon, CrewSprite } from "@/components/crew/crew-sprite";
import { SPARK_STAGGER_S, SPARKS, sceneStyle } from "@/components/crew/crew-scene";
import { CREW_TOTAL, crewFlavor, padNo, type CrewCard as Card } from "@/lib/crew/catalog";
import { gradeName, type CrewGrade } from "@/lib/crew/grades";
import { CREW_MESSAGES as M } from "@/lib/crew/messages";
import { WORLD } from "@/lib/crew/world";
import { cn } from "@/lib/cn";

export function CrewSparks() {
  return SPARKS.map(([x, y], i) => (
    <i key={i} aria-hidden className="crew-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * SPARK_STAGGER_S}s` }} />
  ));
}

/** 등급 틀: 레어 은빛 홀로, 에픽 진주빛(2026-12-14 fitin 등급 모습). 일반은 틀 없음 */
export const gradeClass = (g: CrewGrade) => (g === 2 ? "crew-epic" : g === 1 ? "crew-rare" : undefined);

/** 이름표 꼬리: 등급(일반은 비움), 시크릿 색 */
export const cardLabel = (name: string, grade: CrewGrade, shiny: boolean) =>
  [name, grade > 0 ? gradeName(grade) : null, shiny ? M.shinyName : null].filter(Boolean).join(", ");

/** 시크릿 색 표시: 무지개 별(fitin 의 ✦). 글자로 읽히지 않게 숨기고, 이름표가 대신 말한다 */
export function ShinyMark({ className }: { className?: string }) {
  return <span aria-hidden className={cn("crew-shiny-mark", className)}>✦</span>;
}

export function CrewCard({ card, grade, shiny = false, className }: { card: Card; grade: CrewGrade; shiny?: boolean; className?: string }) {
  const wr = WORLD.races[card.race], wc = WORLD.classes[card.cls], fam = WORLD.families[card.family];
  return (
    <article aria-label={`${cardLabel(card.name, grade, shiny)} 카드`} className={cn("crew-card crew-notch text-left", crewPixelFont.variable, gradeClass(grade), className)}>
      <header className="flex items-baseline justify-between gap-2 px-1 pt-0.5">
        <h3 className="text-base font-extrabold tracking-tight">{card.name}</h3>
        <span className="crew-mono whitespace-nowrap text-[17px] font-extrabold">
          <small className="crew-dim mr-0.5 text-[10px]">체력</small> {card.hp}
        </span>
      </header>
      <div className="crew-mut flex items-center gap-1.5 px-1 pb-2 pt-1 text-[11px]">
        <CrewIcon name={fam.icon} />
        <span>{card.raceName}</span>
        <span className="crew-dim">{fam.guild}</span>
        {grade > 0 && <b className={cn("crew-tag ml-auto px-1.5 text-[10px]", grade === 2 && "crew-tag-epic")}>{gradeName(grade)}</b>}
      </div>
      <div className="crew-scene crew-card-art crew-notch" style={sceneStyle(card)}>
        <CrewBackdrop card={card} />
        {grade > 0 && <CrewSparks />}
        <CrewSprite card={card} shiny={shiny} />
      </div>
      {/* 구분 글자(|) 없이 간격으로 나눈다(2026-12-15 사용자 지시) */}
      <p className="crew-mono crew-dim flex gap-2.5 overflow-hidden whitespace-nowrap px-1 py-1.5 text-[10px]">
        <span>
          {shiny && <ShinyMark className="mr-1" />}No.{padNo(card.no)}
        </span>
        <span>키 {wr.height}</span>
        <span className="truncate">좋아하는 장르 {wc.genre}</span>
      </p>
      <div className="crew-paper crew-notch flex flex-col gap-1.5 px-2.5 py-2">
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
        <p className="crew-paper-flavor pt-1.5 text-[11px] leading-normal">{crewFlavor(card)}</p>
      </div>
      <footer className="crew-dim flex justify-between gap-1.5 whitespace-nowrap px-1 pt-1.5 text-[10px]">
        <span>{gradeName(grade)}</span>
        <span>{WORLD.set}</span>
        <span>{padNo(card.no)}/{CREW_TOTAL}</span>
      </footer>
    </article>
  );
}

/** 픽셀 손전등(24 × 24). 카드 뒷면과 팩 겉면(stage/pack-art)이 같이 쓴다. 그림 전용 색이다 */
export function CrewTorch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("crew-px", className)}>
      <rect x="8" y="8" width="8" height="3" fill="#a9b4c2" />
      <rect x="9" y="11" width="6" height="2" fill="#a9b4c2" />
      <rect x="10" y="13" width="4" height="10" fill="#b9c3cf" />
      <rect x="10" y="15" width="4" height="1" fill="#9b6a43" />
      <rect x="9" y="9" width="6" height="1" fill="#fff6c8" />
      {[[11, 3], [12, 3], [11, 4], [12, 4], [6, 5], [7, 6], [17, 5], [16, 6]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#f2c14e" />
      ))}
    </svg>
  );
}

/** 카드 뒷면: 픽셀 손전등. 팩을 열기 전, 뒤집기 전에 보인다 */
export function CrewBack({ className }: { className?: string }) {
  return (
    <div className={cn("crew-back crew-notch", crewPixelFont.variable, className)}>
      <div className="text-center">
        <CrewTorch className="mx-auto w-24" />
        <p className="mt-3 font-extrabold tracking-[0.12em]">손전등 도감</p>
        <small className="crew-dim">{WORLD.name}</small>
      </div>
    </div>
  );
}
