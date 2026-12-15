// 도감(기획서 docs/기획_캐릭터카드_뽑기_도감_2026-12-11.md 7.1, 화면 이름 "도감" 2026-12-11 사용자 결정).
// 로그인 필수 영역((user) 레이아웃이 세션을 확인한다). 처음 열면 첫 카드와 첫 방문 팩을 여기서 받는다(services/crew 의 ensureCrew).
// 칸 192개와 거르기는 클라이언트가 그린다 — 서버는 가진 카드, 별, 팩 수만 준다(목록과 그림은 앱 코드에 있다).
import type { Metadata } from "next";
import { DexScreen } from "@/components/crew/dex-screen";
import { Page, PageHead, PageLead } from "@/components/ui/page";
import { CREW_WELCOME_PACKS } from "@/lib/crew/constants";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { readDex } from "@/server/services/crew";

export const metadata: Metadata = { title: M.title, robots: { index: false } };

export default async function DexPage() {
  const user = await requireUserOrRedirect();
  const dex = await readDex(user.id, { unlimited: user.role === "admin" });
  return (
    <Page gap={18}>
      <PageHead title={M.title}>
        <PageLead>{dex.justJoined ? fill(M.welcome, { 개수: CREW_WELCOME_PACKS }) : M.lead}</PageLead>
      </PageHead>
      <DexScreen initial={dex} />
    </Page>
  );
}
