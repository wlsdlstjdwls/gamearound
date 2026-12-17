"use client";
// 가격 알림 팝업(price-alert-button)의 받는 방법 밑 한 줄 — 이 기기가 푸시를 받을 수 있는가(2026-12-17 시안 3번).
// 전에는 푸시를 안 켠 기기에서도 "푸시 알림" 으로 아무 말 없이 저장돼, 값이 내려가도 알림이 안 오는 줄 몰랐다.
// 같은 안내가 /alerts 에는 있었지만, 상세에서 알림을 거는 사람은 그 화면을 거치지 않는다.
//
// 판(색 면)이 아니라 글자 색 한 줄이다(색 띠 금지, 전역 지시). 저장은 막지 않는다 — 다른 기기에서 받을 수도 있다.
// 확인 중(checking)과 이미 켜진 기기는 아무것도 그리지 않는다. 확인이 끝나기 전에 문구를 세웠다 지우면 깜빡인다.
// 켜기는 설정 화면과 같은 훅(push/use-push-subscription)을 쓴다 — 권한, 구독 순서를 두 벌로 두지 않는다.
import { useState } from "react";
import { usePushSubscription } from "@/components/push/use-push-subscription";
import { PRICE_ALERT_MESSAGES } from "@/lib/alerts/messages";
import { cn } from "@/lib/cn";

const M = PRICE_ALERT_MESSAGES.push;

const TEXT_BUTTON = "font-semibold text-acc underline underline-offset-[3px] hover:text-acc-hover disabled:opacity-60";

export function AlertPushLine({ onUseEmail }: { onUseEmail: () => void }) {
  const { status, busy, error, iosHint, subscribe } = usePushSubscription();
  // 이 팝업에서 켰을 때만 "받아요" 를 말한다. 원래 켜져 있던 기기는 말할 것이 없다
  const [turnedOn, setTurnedOn] = useState(false);

  if (status === "checking") return null;
  // 누른 순간 "받아요" 로 먼저 바꾼다(AGENTS §6). 권한 창, 구독 저장이 몇 초 걸린다 — 거절하거나 실패하면 busy 가 풀리며 꺼짐 줄로 돌아온다
  const optimisticOn = busy && turnedOn;
  if (status === "subscribed" || optimisticOn) return turnedOn ? <p className="text-[12.5px] leading-[1.6] text-ok">{M.on}</p> : null;

  const tone = "text-[12.5px] leading-[1.6] text-warn";
  if (status === "denied") return <p className={tone}>{M.denied}</p>;
  if (status === "unsupported") {
    return (
      <p className={tone}>
        {iosHint ? M.ios : M.unsupported}{" "}
        <button type="button" onClick={onUseEmail} className={TEXT_BUTTON}>
          {M.useEmail}
        </button>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <p className={tone} aria-busy={busy || undefined}>
        {M.off}{" "}
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setTurnedOn(true);
            await subscribe();
          }}
          className={cn(TEXT_BUTTON, "relative after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']")}
        >
          {M.turnOn}
        </button>
      </p>
      {error && <p className="text-[12.5px] text-danger" role="alert">{error}</p>}
    </div>
  );
}
