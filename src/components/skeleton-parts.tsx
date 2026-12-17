// 실물의 글자 줄, 칩, 셀렉트 칸과 같은 상자를 세우는 뼈대 조각 — 화면별 loading.tsx 와 다시 조회 중 자리가 같이 쓴다.
//
// 왜 픽셀 높이를 적지 않고 실물 클래스를 빌리나(2026-12-17 실측): 이 서비스의 rem 은 화면 폭에 따라 커진다(390 에서 h-9 = 36px,
// 1280 에서 40px). 뼈대에 h-[36px] 처럼 잰 값을 적으면 한 폭에서만 맞고 다른 폭에서 줄마다 몇 픽셀씩 밀려, 본문이 오는 순간 화면이 출렁였다.
// 글자 줄은 실물과 같은 글자 크기에 보이지 않는 글자 하나를 세워 줄 상자를 브라우저가 재게 하고, 칩은 실물 칩 클래스(chipClass)를 그대로 쓴다.
// 상태가 없어 서버 컴포넌트에서도 쓴다. components/ui/skeleton 은 여럿이 같이 쓰는 낱개라 손대지 않고 여기에 둔다.
import { Bone } from "@/components/ui/skeleton";
import { chipClass, type ChipSize } from "@/components/ui/chip";
import { cn } from "@/lib/cn";

/** 줄 상자를 세우는 보이지 않는 글자(줄바꿈 없는 빈칸). 폭은 0 으로 접어 막대 자리를 밀지 않는다 */
const LINE_STRUT = " ";

/**
 * 글자 한 줄 자리. text 는 실물 글자 클래스(크기, 줄 간격), bone 은 그 안 글자 몸통 막대의 높이와 폭이다.
 * 줄 상자는 실물과 같은 글자로 브라우저가 재니 폭마다 따로 맞출 일이 없다
 */
export function TextBone({ text, bone, className }: { text: string; bone: string; className?: string }) {
  return (
    <span aria-hidden className={cn("flex min-w-0 items-center", text, className)}>
      <span className="w-0 overflow-hidden">{LINE_STRUT}</span>
      <Bone className={cn("max-w-full", bone)} />
    </span>
  );
}

/**
 * 칩 하나 자리 — 실물 칩 클래스(chipClass)를 그대로 써서 높이, 모서리, 테두리가 같다. 반짝이는 면(.skeleton)이 칩 바탕을 덮는다.
 * 폭(w)은 실물 낱말 길이를 재서 준다
 */
export function ChipBone({
  w,
  size,
  outline = false,
  square = false,
  className,
}: {
  w: string;
  size?: ChipSize;
  outline?: boolean;
  square?: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn(chipClass({ size, outline, square }), "skeleton pointer-events-none shrink-0", w, className)}>
      {LINE_STRUT}
    </span>
  );
}

/**
 * 화면 제목 글자(ui/page 의 PageHead, page 크기: 24px, 넓은 화면 28px, 줄 간격 1.15). ui/skeleton 의 PageHeadSkeleton 은
 * 2026-10-27 전 제목 크기(26/32px)의 높이라 실물보다 4px 남짓 크다 — 제목 줄을 실물 글자로 세울 때 이 값을 쓴다
 */
export const PAGE_TITLE_TEXT = "text-[24px] font-extrabold leading-[1.15] sm:text-[28px]";

/** 화면 제목 한 줄과 옆 회색 건수(PageHead 의 note, 13.5px). 실물처럼 글자 기준선으로 나란히 선다 */
export function PageTitleBone({ width, note }: { width: string; note?: string }) {
  return (
    <div aria-hidden className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <TextBone text={PAGE_TITLE_TEXT} bone={cn("h-5 sm:h-6", width)} />
      {note && <TextBone text="text-[13.5px]" bone={cn("h-3", note)} />}
    </div>
  );
}

/**
 * 면 없는 칩(고르지 않은 맨 글자 칩, chipClass 기본) 자리 — 실물 칩 상자 그대로에 글자 몸통 막대만 둔다.
 * 칩마다 회색 알약을 채우면 실물(글자만 선 칩 수십 개)보다 훨씬 무거운 면이 깔렸다
 */
export function ChipTextBone({ w, size }: { w: string; size?: ChipSize }) {
  return (
    <span aria-hidden className={cn(chipClass({ size }), "pointer-events-none shrink-0")}>
      <span className="w-0 overflow-hidden">{LINE_STRUT}</span>
      <Bone className={cn("h-3", w)} />
    </span>
  );
}
