"use client";
// 아직 열지 않은 길의 단추 — 누르면 "준비 중" 판을 띄운다(2026-11-30 사용자 "멤버십 보기 버튼은 눌렀을 때 준비중이라는 팝업").
// 브라우저 대화창(alert)이 아니라 사이트 공용 판이다(사용자 "브라우저 대화창 금지").
// 2026-12-03 사용자 "이 알럿창도 모션그래픽이랑 해서 이쁘게": 확인 대화창(askConfirm) 대신 물결과 톱니가 도는 준비 중 판(ui/coming-soon)을 연다.
//   판 머리는 누른 단추 이름 그대로다 — 누른 자리와 뜬 판이 같은 말이어야 어디서 왔는지 안다(coming-soon 의 title 규칙).
import { useState } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { ComingSoon } from "@/components/ui/coming-soon";

export function ComingSoonButton({ label, lead, body, variant = "secondary", size = "sm", className }: { label: string; lead: string; body: string; variant?: ButtonVariant; size?: ButtonSize; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <ComingSoon title={label} lead={lead} body={body} open={open} onOpenChange={setOpen} />
    </>
  );
}
