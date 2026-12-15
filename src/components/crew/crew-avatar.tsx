// 프로필 원: 사진, 캐릭터, 이름 첫 글자 중 하나(기획서 7.3, 7.4). 머리띠 메뉴, 내 활동, 라운지 작성자가 같이 쓴다.
// 캐릭터는 작은 원에서 얼굴이 보이게 종족마다 정한 범위(crop)만 그리고, 뒤에 고향 하늘을 깐다.
// 등급은 원 둘레 고리(레어 은빛, 에픽 진주빛이 천천히 돈다), 시크릿 색은 오른쪽 아래 무지개 별(2026-12-14 fitin 작은 원 표시).
// 고리는 바깥 칸의 바탕이고 그림은 안쪽 원이라, 넘겨받은 크기(className)를 바꾸지 않는다.
import { CrewSprite } from "@/components/crew/crew-sprite";
import { sceneStyle } from "@/components/crew/crew-scene";
import type { AvatarDto } from "@/lib/crew/avatar";
import { crewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

const RING = { 0: undefined, 1: "crew-ring crew-ring-rare", 2: "crew-ring crew-ring-epic" } as const;

export function CrewAvatar({ avatar, name, className }: { avatar: AvatarDto; name: string; className?: string }) {
  const base = cn("relative flex flex-none items-center justify-center overflow-hidden rounded-full bg-surface-3 font-bold text-ink-2", className);
  if (avatar?.kind === "photo") {
    return (
      <span className={base}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatar.url} alt="" className="size-full object-cover" />
      </span>
    );
  }
  if (avatar?.kind === "crew") {
    const card = crewCard(avatar.code);
    return (
      <span className={cn("relative flex flex-none rounded-full", RING[avatar.grade], className)}>
        <span className="crew-scene relative flex size-full items-center justify-center overflow-hidden rounded-full" style={sceneStyle(card)}>
          <CrewSprite card={card} crop shiny={avatar.shiny} className="relative size-full" />
        </span>
        {avatar.shiny && <span aria-hidden className="crew-shiny-dot" />}
      </span>
    );
  }
  return <span className={base}>{(name.trim() || "?").slice(0, 1).toUpperCase()}</span>;
}
