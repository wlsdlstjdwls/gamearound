// /indie/new — 내 게임 등록. 2026-11-30 라운지 고도화 기획안 v0.3 화면 4(목업 04_게임등록) 그대로 다시 세웠다(사용자 "기획서 보고 만들어").
//   머리: 이름표 "내 게임 등록", "출시 전 게임도, 출시한 게임도 올려요", 설명
//   단계 알약 셋과 왼쪽 마디(게임 찾기, 내 게임 확인, 소개 보완하고 제출)는 components/indie/register/register-flow 가 그린다
//   오른쪽: 승인 후 이렇게 보여요(흐름 안), 등록하면 바로 받는 것, 내가 올린 게임(서버가 그려 흐름에 넘긴다)
// 줄과 삭제는 클라이언트 부품(components/indie/mine-aside-list)이 그린다 — 누른 즉시 줄을 빼야 해서다.
// 글 수 상한에 닿은 사람에게는 폼 대신 내 글 목록을 보여 준다 — 다 적고 나서 "더 못 올려요" 를 듣게 하지 않는다.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { IndieMineAsideList } from "@/components/indie/mine-aside-list";
import { RegisterFlow } from "@/components/indie/register/register-flow";
import { CheckIcon } from "@/components/ui/icons";
import { Page, PageHead } from "@/components/ui/page";
import { ScreenIntro } from "@/components/ui/screen-intro";
import { INDIE_POSTS_PER_USER_MAX } from "@/lib/indie/constants";
import { LADDER_MESSAGES as LM } from "@/lib/indie/ladder-messages";
import { INDIE_FORM_MESSAGES as M } from "@/lib/indie/messages";
import { STORE_IMPORT_MESSAGES as SI } from "@/lib/indie/store-import-messages";
import { ROUTES } from "@/lib/routes";
import { requireUserOrRedirect } from "@/server/auth/guards";
import { listMyIndiePosts } from "@/server/services/indie";

export const metadata: Metadata = { title: M.newTitle, robots: { index: false } };

export default async function IndieNewPage() {
  const user = await requireUserOrRedirect();
  const mine = await listMyIndiePosts(user.id);
  if (mine.length >= INDIE_POSTS_PER_USER_MAX) redirect(`${ROUTES.indieMine}?full=1`);

  return (
    <Page gap={20}>
      <PageHead hideTitle title={M.newTitle} />
      <ScreenIntro eyebrow={SI.eyebrow} headline={SI.headline} lead={SI.lead} />
      <RegisterFlow
        aside={
          <>
            {/* 등록하면 바로 받는 것(목업 04 오른쪽 아래) */}
            <section aria-labelledby="reg-benefits" className="flex flex-col gap-2.5 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair">
              <h2 id="reg-benefits" className="text-[15px] font-extrabold text-ink">
                {LM.regTitle}
              </h2>
              <ul className="flex flex-col gap-1.5 text-[13.5px] text-ink-2">
                {LM.regItems.map((t) => (
                  <li key={t} className="flex gap-2">
                    <CheckIcon size={14} className="mt-[3px] shrink-0 text-acc" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </section>
            {/* 내가 올린 게임(2026-10-28 사용자: "좀 더 강조"). 머리에 개수를 단다 */}
            <aside aria-labelledby="mine-aside" className="flex flex-col gap-3 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair">
              <h2 id="mine-aside" className="flex items-center gap-2 text-[15px] font-extrabold text-ink">
                {M.mineAside}
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[12.5px] font-bold tabular-nums text-ink-2">{mine.length}</span>
              </h2>
              <IndieMineAsideList rows={mine} />
            </aside>
          </>
        }
      />
    </Page>
  );
}
