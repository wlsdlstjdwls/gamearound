"use client";
// 아직 열지 않은 길의 단추 — 누르면 "준비 중" 팝업을 띄운다(2026-11-30 사용자 "멤버십 보기 버튼은 눌렀을 때 준비중이라는 팝업").
// 브라우저 대화창(alert)이 아니라 사이트 공용 팝업(ui/confirm-dialog 의 askConfirm)이다(사용자 "브라우저 대화창 금지").
import { askConfirm } from "@/components/ui/confirm-dialog";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";

export function ComingSoonButton({ label, title, body, ok, variant = "secondary", size = "sm", className }: { label: string; title: string; body: string; ok: string; variant?: ButtonVariant; size?: ButtonSize; className?: string }) {
  return (
    <Button variant={variant} size={size} className={className} onClick={() => void askConfirm(body, { title, confirmLabel: ok, tone: "primary" })}>
      {label}
    </Button>
  );
}
