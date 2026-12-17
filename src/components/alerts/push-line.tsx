"use client";
// 가격 알림 팝업(price-alert-button)의 받는 방법 밑 한 줄 — 이 기기가 푸시를 받을 수 있는가(2026-12-17 시안 3번).
// 전에는 푸시를 안 켠 기기에서도 "푸시 알림" 으로 아무 말 없이 저장돼, 값이 내려가도 알림이 안 오는 줄 몰랐다.
// 같은 안내가 /alerts 에는 있었지만, 상세에서 알림을 거는 사람은 그 화면을 거치지 않는다.
//
// 모양: 왼쪽에 상태 한 문장, 오른쪽에 할 일 단추 하나. 처음엔 주황 글자에 밑줄 단추를 문장 끝에 이어 붙였는데
// "글자 색이 구리다, 줄바꿈이 이상하다, 간단 명료하게"(2026-12-17 사용자) — 색은 걷어 회색 한 문장, 단추는 줄 끝에 따로 세운다.
// 저장은 막지 않는다 — 다른 기기에서 받을 수도 있다.
// 확인 중(checking)과 이미 켜진 기기는 아무것도 그리지 않는다. 확인이 끝나기 전에 문구를 세웠다 지우면 깜빡인다.
// 켜기는 설정 화면과 같은 훅(push/use-push-subscription)을 쓴다 — 권한, 구독 순서를 두 벌로 두지 않는다.
// 훅의 오류 문구(해요체, 기술 용어)는 그대로 띄우지 않고 이 자리의 문구로 바꾼다.
import { useState } from "react";
import { usePushSubscription } from "@/components/push/use-push-subscription";
import { buttonClass } from "@/components/ui/button";
import { PRICE_ALERT_MESSAGES } from "@/lib/alerts/messages";

const M = PRICE_ALERT_MESSAGES.push;

function Line({ text, action, onAction, busy = false }: { text: string; action?: string; onAction?: () => void; busy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3" aria-busy={busy || undefined}>
      <p className="text-[12.5px] leading-[1.5] text-mut">{text}</p>
      {action && onAction && (
        <button type="button" disabled={busy} onClick={onAction} className={buttonClass({ size: "sm", variant: "secondary", className: "shrink-0" })}>
          {action}
        </button>
      )}
    </div>
  );
}

export function AlertPushLine({ onUseEmail }: { onUseEmail: () => void }) {
  const { status, busy, error, iosHint, subscribe } = usePushSubscription();
  // 이 팝업에서 켰을 때만 "받습니다" 를 말한다. 원래 켜져 있던 기기는 말할 것이 없다
  const [turnedOn, setTurnedOn] = useState(false);

  if (status === "checking") return null;
  // 누른 순간 "받습니다" 로 먼저 바꾼다(AGENTS §6). 권한 창, 구독 저장이 몇 초 걸린다 — 거절하거나 실패하면 busy 가 풀리며 꺼짐 줄로 돌아온다
  if (status === "subscribed" || (busy && turnedOn)) return turnedOn ? <Line text={M.on} /> : null;
  if (status === "denied") return <Line text={M.denied} />;
  if (status === "unsupported") return <Line text={iosHint ? M.ios : M.unsupported} action={M.useEmail} onAction={onUseEmail} />;
  return (
    <div className="flex flex-col gap-1">
      <Line
        text={M.off}
        action={M.turnOn}
        busy={busy}
        onAction={async () => {
          setTurnedOn(true);
          await subscribe();
        }}
      />
      {error && <p className="text-[12.5px] text-danger" role="alert">{M.failed}</p>}
    </div>
  );
}
