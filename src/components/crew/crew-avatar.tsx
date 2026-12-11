// 프로필 원: 사진, 캐릭터, 이름 첫 글자 중 하나(기획서 7.3, 7.4). 머리띠 메뉴, 내 활동, 라운지 작성자가 같이 쓴다.
// 캐릭터는 작은 원에서 얼굴이 보이게 종족마다 정한 범위(crop)만 그리고, 뒤에 고향 하늘을 깐다.
import { CrewSprite } from "@/components/crew/crew-sprite";
import { sceneStyle } from "@/components/crew/crew-scene";
import type { AvatarDto } from "@/lib/crew/avatar";
import { crewCard } from "@/lib/crew/catalog";
import { cn } from "@/lib/cn";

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
      <span className={cn(base, "crew-scene")} style={sceneStyle(card)}>
        <CrewSprite card={card} crop className="relative size-full" />
      </span>
    );
  }
  return <span className={base}>{(name.trim() || "?").slice(0, 1).toUpperCase()}</span>;
}
