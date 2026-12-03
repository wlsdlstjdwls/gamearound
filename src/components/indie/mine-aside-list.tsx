// 내 게임 등록(S-23) 오른쪽 "내가 올린 게임" 줄들 — 줄마다 이름, 플랫폼과 장르 알약, 신청일, 상태 알약.
//
// 삭제 단추는 두지 않는다(2026-12-03 사용자 "여기서 삭제버튼은 미노출"). 등록 화면 옆 목록은 "내가 뭘 올렸나" 를 보는 자리라
// 지우기가 손 닿는 곳에 있으면 실수가 난다. 지우기는 고치기 화면과 내 게임 관리에 있다(DeleteIndiePost).
// 줄마다 대표 그림을 앞에 세운다(2026-10-28 사용자: "내가 올린 게임을 좀 더 강조"). 글자만 있던 줄은 폼 옆에서 묻혔다.
import Link from "next/link";
import { IndieTagPills } from "@/components/indie/indie-card";
import { Tag } from "@/components/ui/tag";
import { FadeImage } from "@/components/ui/fade-image";
import { GamepadIcon } from "@/components/ui/icons";
import { stagger } from "@/lib/motion";
import { formatDate } from "@/lib/format";
import type { IndieMineRowDto } from "@/lib/indie/dto";
import { INDIE_FORM_MESSAGES as M, INDIE_REVIEW_LABEL, INDIE_REVIEW_MESSAGES as RV, INDIE_REVIEW_TONE } from "@/lib/indie/messages";
import { indieEditPath, indiePath } from "@/lib/routes";
import { EmptyNote } from "@/components/empty-state";

type Row = Pick<IndieMineRowDto, "id" | "slug" | "title" | "platforms" | "genres" | "review" | "createdAt" | "coverUrl">;

export function IndieMineAsideList({ rows }: { rows: readonly Row[] }) {
  return (
    <>
      {rows.length === 0 ? (
        <EmptyNote icon={<GamepadIcon size={17} />} title={M.mineAsideEmpty}>{M.mineAsideEmptyLead}</EmptyNote>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((p, i) => {
            const to = p.review === "approved" ? indiePath(p.slug) : indieEditPath(p.id);
            return (
              <li key={p.id} className="enter-item flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-surface p-2.5 shadow-hair" style={stagger(i)}>
                <div className="flex items-start gap-3">
                  <Link href={to} tabIndex={-1} aria-hidden className="relative block aspect-[16/9] w-[92px] shrink-0 overflow-hidden rounded-[var(--radius-inset)] bg-surface-3">
                    {p.coverUrl ? <FadeImage src={p.coverUrl} alt="" fill sizes="92px" className="object-cover" /> : <span className="grid size-full place-items-center text-dim"><GamepadIcon size={18} /></span>}
                  </Link>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex items-start justify-between gap-2">
                      <Link href={to} className="min-w-0 truncate text-[14.5px] font-bold text-ink hover:text-acc">
                        {p.title}
                      </Link>
                      <Tag tone={INDIE_REVIEW_TONE[p.review]}>{INDIE_REVIEW_LABEL[p.review]}</Tag>
                    </span>
                    <span className="text-[12px] text-dim">
                      {formatDate(p.createdAt)} {RV.applied}
                    </span>
                  </span>
                </div>
                <IndieTagPills platforms={p.platforms} genres={p.genres} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
