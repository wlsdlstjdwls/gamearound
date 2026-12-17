"use client";
// 가격 알림 버튼 + 설정 팝업(기획서 v2.0 M-02, 6.3). 상세 화면(S-05)에서 연다.
//   - 알림 받을 플랫폼을 고른다(여러 개, 칸마다 지금 가격). 하나도 안 고르면 저장이 꺼진다.
//   - 받는 방법은 웹 알림과 이메일 중 하나.
//   - 저장하면 토스트, 가격 알림 목록(/alerts)에 반영된다. 비로그인이면 로그인 팝업 뒤 이 팝업이 이어서 열린다.
//   - 머리에 게임명과 "어떤 때 알려 주나" 한 줄, 바닥에 취소와 (걸린 알림이 있으면) 알림 삭제(목업 alm).
//     출시 예정 게임의 "출시 알림 받기" 로 열면(kind="release") 제목과 안내가 출시 쪽 말로 바뀌고 가격 칸을 숨긴다 —
//     아직 팔지 않는 값을 적으면 "지금 그 값에 판다" 로 읽힌다.
// 목표가, 할인율 같은 세밀한 조건은 알림 화면의 폼이 맡는다 — 팝업은 "내려가면 알려 줘" 한 가지다.
//
// stateful(상세 히어로만): 걸린 알림을 마운트 뒤 물어 단추 색으로 말한다(2026-10-30 사용자 "가격 알림도 색 구분").
// 안 걸림은 채운 파랑(이 화면에서 가장 먼저 누를 곳, 같은 날 사용자 "눈에 안 띈다" — 옅은 파랑은 회색 찜 단추 옆에서 묻혔다),
// 받는 중은 옅은 파랑에 채운 종(이미 켜 둔 것이라 덜 외친다), 멈춤은 회색 테두리. 옆 찜 단추는 테두리형이라 나란히 서도 갈린다. 머리띠, 플랫폼 줄의 같은 단추는 묻지 않는다(한 화면에 같은 질문이 여러 번 나간다).
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useLoginGate, useResume } from "@/components/auth/login-gate";
import { useSession } from "@/components/auth/session-provider";
import { Button, buttonClass, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertPushLine } from "@/components/alerts/push-line";
import { usePlatformPick } from "@/components/game-detail/platform-pick";
import { BellIcon } from "@/components/ui/icons";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { deleteAlertAction, getGameAlertAction, saveGameAlertAction } from "@/app/(user)/alerts/actions";
import { PRICE_ALERT_MESSAGES as M } from "@/lib/alerts/messages";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/currency";
import { PLATFORM_LABEL } from "@/lib/format";
import { brandKeyOf, familyOf, PC_PICK_KEY } from "@/lib/platform";
import { ROUTES } from "@/lib/routes";
import type { Currency, Platform } from "@/server/db/schema";

export type AlertPlatformOption = { platform: Platform; currentPrice: number | null; currency: Currency };
type Channel = "web" | "email";
type AlertState = "none" | "on" | "paused";

/** stateful 단추의 상태별 모양. cn 은 겹친 유틸을 걸러 주지 않아 클래스를 덧대지 않고 변형째 고른다 */
const STATE_VARIANT: Record<AlertState, ButtonVariant> = { none: "accent", on: "tint", paused: "secondary" };
/** 팝업이 무슨 알림을 거는가. 저장 규칙은 같고 말만 다르다 */
export type AlertKind = keyof typeof M.title;

/**
 * label, variant, size 는 같은 팝업을 다른 자리에서 열 때 쓴다(2026-10-26 상세 개편) — 할인 예측의 "알림 설정하기",
 * 출시 예정 카드의 "출시 알림 받기" 가 모두 이 팝업(M-02)이다. 팝업을 따로 만들면 저장 규칙이 둘로 갈린다.
 */
export function PriceAlertButton({
  gameId,
  gameSlug,
  options,
  className,
  label = M.cta,
  variant = "accent",
  size = "lg",
  slot,
  kind = "price",
  gameTitle,
  stateful = false,
}: {
  gameId: string;
  gameSlug: string;
  /** 팝업 머리에 적을 게임명. 안 주면 안내 한 줄만 선다 */
  gameTitle?: string;
  kind?: AlertKind;
  options: AlertPlatformOption[];
  className?: string;
  label?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** 한 화면에 이 버튼이 여럿일 때 로그인 뒤 "누른 그 버튼" 의 팝업만 이어 열리게 가르는 꼬리표 */
  slot?: string;
  /** 걸린 알림을 물어 단추 색, 이름으로 말한다(위 머리 주석). 한 화면에 하나만 켠다 */
  stateful?: boolean;
}) {
  const { user } = useSession();
  const gate = useLoginGate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Platform[]>([]);
  const [channel, setChannel] = useState<Channel>("web");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  /** 이 게임에 이미 걸린 알림 행. 비어 있으면 "알림 삭제" 를 세우지 않는다 */
  const [existingIds, setExistingIds] = useState<string[]>([]);
  const [, startRemove] = useTransition();
  const [state, setState] = useState<AlertState>("none");
  const action = slot ? `alert:${gameId}:${slot}` : `alert:${gameId}`;
  const all = options.map((o) => o.platform);
  /** 팝업을 연 뒤 사람이 칸을 건드렸는가 — 그 뒤에 도착한 기존 알림 값이 고른 것을 덮지 않게 한다 */
  const touched = useRef(false);

  useEffect(() => {
    if (!stateful || !user) return;
    let alive = true;
    getGameAlertAction(gameId, options.map((o) => o.platform)).then((cur) => {
      if (alive) setState(cur ? (cur.active ? "on" : "paused") : "none");
    });
    return () => {
      alive = false;
    };
    // options 는 렌더마다 새 배열이라 기준에서 뺀다 — 게임이 바뀔 때만 다시 묻는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateful, user, gameId]);

  // 새 알림이면 상세의 "플랫폼별 가격 비교" 에서 지금 고른 카드의 플랫폼만 고른 채로 연다(2026-12-17 사용자).
  // 보던 플랫폼이 곧 알림 받고 싶은 플랫폼이다. 전부 고른 채로 열면 저장만 눌러도 안 고른 플랫폼까지 걸려서(목업 M-02) 하나만 고른다.
  // 고른 카드가 없거나(전체) 상세 밖이면 비운 채로 연다. 이미 걸린 알림이 있으면 그 값으로 채운다
  const viewing = usePlatformPick()?.brand ?? null;
  const openPopup = async () => {
    touched.current = false;
    setError(null);
    setPicked(viewing === null ? [] : options.filter((o) => brandKeyOf(o.platform) === viewing || (viewing === PC_PICK_KEY && familyOf(o.platform) === "pc")).map((o) => o.platform));
    setChannel("web");
    setExistingIds([]);
    setOpen(true);
    const current = await getGameAlertAction(gameId, all);
    setExistingIds(current?.ids ?? []);
    setState(current ? (current.active ? "on" : "paused") : "none");
    if (current && !touched.current) {
      setPicked(current.platforms);
      setChannel(current.channel);
    }
  };
  useResume(action, () => void openPopup());

  const toggle = (p: Platform) => {
    touched.current = true;
    setPicked((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  };
  const save = () =>
    startSave(async () => {
      const r = await saveGameAlertAction({ gameId, platforms: picked, channel });
      if (!r?.ok) return setError(r && !r.ok ? r.error : M.failed);
      setOpen(false);
      setState("on");
      toast(M.saved[kind]);
    });
  // 누른 순간 닫고 토스트부터 띄운다(AGENTS §6). 지우기는 행마다 기존 액션을 부른다 — 하나라도 실패하면
  // 팝업을 다시 열어 서버에 남은 그대로를 보여 주고 실패 문구를 단다(일부만 지워졌어도 남은 것이 칸에 선다)
  const remove = () => {
    const ids = existingIds;
    if (ids.length === 0) return;
    setOpen(false);
    setState("none");
    toast(M.removed);
    startRemove(async () => {
      const results = await Promise.all(ids.map((id) => deleteAlertAction(id)));
      if (results.every((r) => r?.ok)) return;
      await openPopup();
      setError(M.removeFailed);
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => gate(action, () => void openPopup())}
        data-alert={stateful ? state : undefined}
        className={buttonClass({ variant: stateful ? STATE_VARIANT[state] : variant, size, className: cn(stateful && "transition-colors duration-base", className) })}
      >
        {stateful && state !== "none" ? (
          <>
            <BellIcon size={17} className={cn("shrink-0", state === "on" && "fill-current")} />
            {M.state[state]}
          </>
        ) : (
          label
        )}
      </button>
      <Sheet open={open} onOpenChange={setOpen} title={M.title[kind]}>
        <div className="flex flex-col gap-5 sm:w-[400px]">
          <p className="text-[13.5px] leading-[1.6] text-mut">
            {gameTitle && <b className="font-bold text-ink">{gameTitle} | </b>}
            {M.lead[kind]}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-semibold text-ink">{M.platformsLegend}</legend>
            {options.map((o) => (
              <Checkbox
                key={o.platform}
                checked={picked.includes(o.platform)}
                onChange={() => toggle(o.platform)}
                center
                // 고른 칸은 검정 테두리와 검정 체크로 가른다(2026-12-17 시안 "알림 1"). 옅은 파랑 면은 고른 티가 안 났고,
                // 파랑은 저장 단추 하나에만 남긴다("파란색 남발")
                className={cn(
                  "min-h-12 rounded-[4px] bg-surface px-3.5 transition-shadow [&>span:last-child]:flex [&>span:last-child]:flex-1 [&>span:last-child]:items-center",
                  picked.includes(o.platform) ? "shadow-[inset_0_0_0_1.5px_var(--ink)]" : "shadow-[inset_0_0_0_1px_var(--line)]",
                )}
              >
                <span className={cn("flex-1 text-[14px] text-ink", picked.includes(o.platform) ? "font-bold" : "font-medium")}>{PLATFORM_LABEL[o.platform] ?? o.platform}</span>
                {kind === "price" && (
                  <span className={cn("text-[13px] tabular-nums", o.currentPrice === null ? "text-dim" : "font-semibold text-ink")}>
                    {o.currentPrice === null ? M.noPrice : formatPrice(o.currentPrice, o.currency)}
                  </span>
                )}
              </Checkbox>
            ))}
          </fieldset>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-semibold text-ink">{M.channelLegend}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["web", "email"] as const).map((c) => (
                <label key={c} className={cn("flex min-h-[var(--touch-target)] cursor-pointer items-center justify-center rounded-[4px] text-[14px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2", channel === c ? "bg-ink font-bold text-on-ink" : "bg-surface-2 font-medium text-ink-2")}>
                  <input type="radio" name="alert-channel" value={c} checked={channel === c} onChange={() => {
                      touched.current = true;
                      setChannel(c);
                    }} className="sr-only" />
                  {M.channel[c]}
                </label>
              ))}
            </div>
            {/* 안내 자리는 늘 두 줄 높이를 잡아 둔다 — 받는 방법을 바꿀 때마다 안내가 생겼다 사라져 팝업 높이가 흔들렸다(2026-12-17 사용자) */}
            <div className="flex min-h-10 flex-col justify-center">
              {channel === "email" && <p className="text-[12.5px] leading-[1.6] text-mut">{M.emailNote}</p>}
              {/* 푸시로 받을 때만 이 기기가 받을 수 있는지 말한다(시안 3번). 팝업이 열린 동안만 서서 기기 상태를 묻는다 */}
              {open && channel === "web" && (
                <AlertPushLine
                  onUseEmail={() => {
                    touched.current = true;
                    setChannel("email");
                  }}
                />
              )}
            </div>
          </fieldset>
          {error && <p className="text-[13px] text-danger" role="alert">{error}</p>}
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              {existingIds.length > 0 && (
                <Button size="lg" variant="danger" className="flex-1" onClick={remove}>
                  {M.remove}
                </Button>
              )}
              <Button size="lg" variant="secondary" className="flex-1" onClick={() => setOpen(false)}>
                {M.cancel}
              </Button>
              <Button size="lg" className="flex-1" disabled={picked.length === 0} loading={saving} onClick={save}>
                {M.save}
              </Button>
            </div>
            <Link href={`${ROUTES.alerts}?game=${encodeURIComponent(gameSlug)}`} className="py-2 text-center text-[13px] text-mut underline underline-offset-4 hover:text-ink">
              {M.advanced}
            </Link>
          </div>
        </div>
      </Sheet>
    </>
  );
}
