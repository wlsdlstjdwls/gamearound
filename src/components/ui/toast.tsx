"use client";
// 토스트 — 하단 가운데 브랜드색 알약, 짧은 안내 한 줄(기획서 v2.0 4.3: 찜, 등록, 프로필 변경 등).
// 화면 어디서든 useToast()("찜 목록에 담았어요") 한 줄로 띄운다. 공급자는 루트 레이아웃에 한 번 선다.
//
// 한 번에 하나만 보인다 — 연달아 누르면 앞 문구를 갈아 끼운다. 쌓아 올리면 같은 말이 겹쳐 세 줄이 된다.
// 낭독기에는 role="status"(aria-live polite)가 같은 말을 한다.
// 되돌리기 같은 단추 하나를 붙일 수 있다(action, 2026-12-17 찜 빼기). 단추가 붙으면 누를 틈을 주려고 더 오래 떠 있고,
// 그 토스트만 포인터를 받는다 — 나머지 자리는 여전히 밑 화면의 클릭을 가로막지 않는다.
// 바닥 거리는 --toast-bottom 토큰이다 — 좁은 화면의 바닥 탭바가 서면 globals.css 가 그 위로 올린다(탭바가 토스트를 가리지 않게).
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** 떠 있는 시간. 한국어 한 줄(15자 안팎)을 두 번 읽을 수 있는 길이 — 더 길면 다음 동작을 가린다 */
const TOAST_VISIBLE_MS = 2400;
/** 단추가 붙은 토스트. 문구를 읽고 단추까지 손을 옮길 시간 — 흔한 "실행 취소" 토스트들이 4~6초를 둔다 */
const TOAST_ACTION_VISIBLE_MS = 5000;

export type ToastOptions = { action?: { label: string; onClick: () => void } };
type ShowToast = (text: string, options?: ToastOptions) => void;
type Toast = { id: number; text: string; action?: ToastOptions["action"] };
const ToastContext = createContext<ShowToast | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const seq = useRef(0);
  const show = useCallback<ShowToast>((text, options) => {
    seq.current += 1;
    setToast({ id: seq.current, text, action: options?.action });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), toast.action ? TOAST_ACTION_VISIBLE_MS : TOAST_VISIBLE_MS);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[var(--toast-bottom)] z-[60] flex justify-center px-4">
        {toast && (
          // key 로 문구마다 새로 세워 등장 애니메이션이 다시 돈다
          <p key={toast.id} className={cn("animate-rise rounded-full bg-acc px-5 py-2.5 text-[14px] font-semibold text-on-ink shadow-3", toast.action && "pointer-events-auto flex items-center gap-4")}>
            {toast.text}
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  setToast(null);
                }}
                // 글자형 단추는 평소에도 밑줄(전역 지시). 알약 높이가 낮아 손가락 닿는 범위는 덧면으로 넓힌다
                className="relative font-bold underline underline-offset-[3px] after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']"
              >
                {toast.action.label}
              </button>
            )}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/** 공급자 밖(관리자 셸 등)에서 불려도 깨지지 않는다 — 그때는 아무 일도 안 한다 */
export function useToast(): ShowToast {
  return useContext(ToastContext) ?? noop;
}

function noop() {}
