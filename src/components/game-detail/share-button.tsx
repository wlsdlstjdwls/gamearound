"use client";
// 게임 상세 머리의 공유 단추(2026-12-17 시안 4번). 게임마다 링크 미리보기 그림(opengraph-image)까지 있는데 공유 수단이 없어
// 주소창에서 직접 복사해야 했다.
//
// 휴대폰(손가락이 주 입력)은 기기 공유 창(navigator.share)을 연다 — 메신저로 바로 보내는 길이 거기 있다.
// PC 는 공유 창이 있어도(윈도 크롬) 링크 복사로 간다 — PC 의 공유 창은 낯설고, 붙여 넣는 쪽이 흔하다.
// 공유 창을 사람이 닫으면(AbortError) 아무 말도 하지 않는다. 그 밖의 실패는 복사로 넘어간다.
//
// 주소는 지금 주소가 아니라 상세의 정식 주소다 — ?platform= 같은 화면 상태가 받는 사람에게 넘어가지 않게.
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { ShareIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { DETAIL_MESSAGES as D } from "@/lib/games/detail-messages";
import { cn } from "@/lib/cn";

/** 손가락이 주 입력인 기기 — 여기서만 기기 공유 창을 연다 */
const TOUCH_QUERY = "(pointer: coarse)";

export function ShareButton({ path, title, size = "pair", variant = "secondary", className }: { path: string; title: string; size?: ButtonSize; variant?: ButtonVariant; className?: string }) {
  const toast = useToast();

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast(D.shareCopied);
    } catch {
      toast(D.shareCopyFailed);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}${path}`;
    if (typeof navigator.share === "function" && window.matchMedia(TOUCH_QUERY).matches) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    await copy(url);
  };

  return (
    <Button size={size} variant={variant} className={cn("lg:px-3", className)} onClick={() => void share()}>
      <ShareIcon size={17} className="shrink-0" />
      {/* 넓은 화면(lg)의 오른쪽 기둥은 약 317px 라 세 단추가 글자째 서면 기둥 밖으로 넘쳤다(2026-12-17 실측).
          거기서만 글자를 낭독기용으로 숨겨 그림 단추가 된다. 좁은 화면, 두 기둥 화면은 글자까지 보인다 */}
      <span className="lg:sr-only">{D.share}</span>
    </Button>
  );
}
