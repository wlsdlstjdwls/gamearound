"use client";
// 등록 2단계 "내 게임 확인"(목업 04 의 3번, 4번 판).
//   혹시 이 게임이세요?: 손전등이 수집한 게임 후보 한 장(불러오기가 찾아 준 것, 또는 제목으로 찾은 것) + "내 게임으로 인증하기".
//     후보가 틀렸으면 "다른 게임 찾기" 로 직접 고른다. 이 단추는 테두리 있는 보조 단추다(2026-12-03 사용자 "잘 구분이 안 됨", 전에는 글자뿐인 ghost)(기존 게임 연결 칸, indie/game-link-picker 의 검색 액션).
//   내 게임이 맞는지 확인해요: 스토어 개발자 이메일로 인증(숫자 코드), 인증 코드 한 줄 추가(소개글에 넣고 확인).
//     둘 다 스토어 주소와 연결한 게임이 있어야 연다. 확인되면 증표를 흐름에 넘기고, 등록할 때 연결이 "확인됨" 으로 저장된다.
import { useState, useTransition } from "react";
import { ownerCodeAction, searchIndieGamesAction, sendOwnerMailAction, verifyOwnerCodeAction, verifyOwnerMailAction } from "@/app/(user)/indie/actions";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { EmptyNote } from "@/components/empty-state";
import { REGISTER_BUTTON_CLASS } from "@/components/indie/register/constants";
import { Button } from "@/components/ui/button";
import { FadeImage } from "@/components/ui/fade-image";
import { FormMessage } from "@/components/ui/form-message";
import { SearchIcon, CheckIcon, StoreIcon, InfoIcon } from "@/components/ui/icons";
import { TextField } from "@/components/ui/text-field";
import { cn } from "@/lib/cn";
import { STORE_IMPORT_MESSAGES as M } from "@/lib/indie/store-import-messages";
import type { CatalogCandidate } from "@/server/services/indie";

type Note = { tone: "error" | "success" | "info"; text: string } | null;

function CandidateCard({ c, claimed, onClaim }: { c: CatalogCandidate; claimed: boolean; onClaim: () => void }) {
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] bg-surface-2/70 p-3 sm:flex-row sm:items-center">
      <span className="relative block aspect-[460/215] w-full shrink-0 overflow-hidden rounded-[var(--radius-cover)] bg-surface-3 sm:w-[132px]">
        {c.coverUrl && <FadeImage src={c.coverUrl} alt="" fill sizes="132px" className="object-cover" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-bold text-ink">{c.title}</span>
        <span className="truncate text-[12.5px] text-dim">{`${c.publisher ?? M.noInfo} | ${M.noPlatform}`}</span>
      </span>
      {claimed ? (
        <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-ink">
          <CheckIcon size={15} aria-hidden />
          {M.matchClaimed}
        </span>
      ) : (
        <Button className={REGISTER_BUTTON_CLASS} variant="secondary" size="sm" onClick={onClaim}>
          {M.matchClaim}
        </Button>
      )}
    </div>
  );
}

export function ConfirmPanel({
  candidate,
  claimed,
  onClaim,
  onUnclaim,
  storeUrl,
  maskedEmail,
  proof,
  onProof,
}: {
  candidate: CatalogCandidate | null;
  claimed: CatalogCandidate | null;
  onClaim: (c: CatalogCandidate) => void;
  onUnclaim: () => void;
  storeUrl: string | null;
  maskedEmail: string | null;
  proof: string | null;
  onProof: (proof: string) => void;
}) {
  const [searching, setSearching] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<CatalogCandidate[] | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [mailSent, setMailSent] = useState<string | null>(null);
  const [mailCode, setMailCode] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [pending, start] = useTransition();
  const shown = claimed ?? candidate;
  const canVerify = Boolean(claimed && storeUrl);

  function search() {
    if (!term.trim()) return;
    start(async () => {
      const rows = await searchIndieGamesAction(term);
      setResults(rows.map((g) => ({ id: g.id, title: g.titleKo ?? g.titleEn, coverUrl: null, publisher: g.publisher, exact: false })));
    });
  }

  function act(fn: () => Promise<{ ok: true; data: string } | { ok: false; error: string }>, onOk: (v: string) => void) {
    start(async () => {
      const r = await fn();
      if (!r.ok) setNote({ tone: "error", text: r.error });
      else onOk(r.data);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <section aria-labelledby="reg-match" className={cn(NEWS_BOX, "flex flex-col gap-3 p-4 sm:p-5")}>
        <div className="flex flex-col gap-1">
          <h2 id="reg-match" className="text-[15px] font-extrabold text-ink">
            {M.matchTitle}
          </h2>
          <p className="text-[12.5px] leading-[1.6] text-mut">{M.matchLead}</p>
        </div>
        {shown ? (
          <CandidateCard c={shown} claimed={claimed?.id === shown.id} onClaim={() => onClaim(shown)} />
        ) : (
          <EmptyNote icon={<SearchIcon size={17} />}>{M.matchEmpty}</EmptyNote>
        )}
        <div className="flex flex-wrap gap-2">
          <Button className={REGISTER_BUTTON_CLASS} variant="secondary" size="sm" onClick={() => setSearching((v) => !v)}>
            <SearchIcon size={14} aria-hidden />
            {M.matchSearch}
          </Button>
          {claimed && (
            <Button className={REGISTER_BUTTON_CLASS} variant="ghost" size="sm" onClick={onUnclaim}>
              {M.matchUnclaim}
            </Button>
          )}
        </div>
        {searching && (
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <TextField
                name="match-term"
                label={M.matchSearch}
                hideLabel
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    search();
                  }
                }}
                wrapperClassName="flex-1"
              />
              <Button className={REGISTER_BUTTON_CLASS} variant="secondary" onClick={search} loading={pending}>
                {M.matchSearch}
              </Button>
            </div>
            {results && results.length === 0 && <EmptyNote icon={<SearchIcon size={17} />}>{M.matchNone}</EmptyNote>}
            {results && results.length > 0 && (
              <ul className="flex max-h-[240px] flex-col gap-1 overflow-y-auto">
                {results.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onClaim(g);
                        setResults(null);
                        setSearching(false);
                      }}
                      className="press flex min-h-11 w-full flex-col items-start justify-center rounded-lg px-3 py-1.5 text-left transition-colors hover:bg-surface-2"
                    >
                      <span className="text-[14px] text-ink">{g.title}</span>
                      {g.publisher && <span className="text-[12px] text-dim">{g.publisher}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="reg-own" className={cn(NEWS_BOX, "flex flex-col gap-3 p-4 sm:p-5")}>
        <h2 id="reg-own" className="text-[15px] font-extrabold text-ink">
          {M.ownTitle}
        </h2>
        {proof ? (
          <FormMessage tone="success">{M.ownDone}</FormMessage>
        ) : !claimed ? (
          <EmptyNote icon={<InfoIcon size={17} />}>{M.ownNeedLink}</EmptyNote>
        ) : !storeUrl ? (
          <EmptyNote icon={<StoreIcon size={17} />}>{M.ownNeedStore}</EmptyNote>
        ) : null}
        <div className="grid gap-2 sm:grid-cols-2">
          <div className={cn("flex flex-col gap-2 rounded-[var(--radius-md)] bg-surface-2/70 p-3.5", !canVerify && "opacity-60")}>
            <span className="text-[14px] font-bold text-ink">{M.ownMailTitle}</span>
            <span className="text-[12.5px] leading-snug text-mut">{M.ownMailBody}</span>
            {mailSent ? (
              <>
                <span className="text-[12.5px] text-ink-2">{M.ownMailSent(mailSent)}</span>
                <div className="flex gap-2">
                  <TextField
                    name="owner-mail-code"
                    label={M.ownMailCodeLabel}
                    hideLabel
                    value={mailCode}
                    onChange={(e) => setMailCode(e.target.value)}
                    inputMode="numeric"
                    placeholder={M.ownMailCodePlaceholder}
                    wrapperClassName="flex-1"
                  />
                  <Button className={REGISTER_BUTTON_CLASS} size="sm" disabled={!canVerify || pending} onClick={() => claimed && storeUrl && act(() => verifyOwnerMailAction(claimed.id, storeUrl, mailCode), onProof)}>
                    {M.ownMailVerify}
                  </Button>
                </div>
              </>
            ) : (
              <Button className={REGISTER_BUTTON_CLASS}
                variant="secondary"
                size="sm"
                disabled={!canVerify || !maskedEmail || pending}
                onClick={() => claimed && storeUrl && act(() => sendOwnerMailAction(claimed.id, storeUrl), setMailSent)}
              >
                {M.ownMailSend}
              </Button>
            )}
            {canVerify && !maskedEmail && <span className="text-[12px] text-dim">{M.noStoreEmail}</span>}
          </div>
          <div className={cn("flex flex-col gap-2 rounded-[var(--radius-md)] bg-surface-2/70 p-3.5", !canVerify && "opacity-60")}>
            <span className="text-[14px] font-bold text-ink">{M.ownCodeTitle}</span>
            <span className="text-[12.5px] leading-snug text-mut">{M.ownCodeBody}</span>
            {code ? (
              <>
                <span className="flex items-center gap-2">
                  <code className="rounded-md bg-surface px-2.5 py-1.5 text-[14px] font-bold tracking-[0.06em] text-ink shadow-hair">{code}</code>
                  <Button className={REGISTER_BUTTON_CLASS} variant="ghost" size="sm" onClick={() => void navigator.clipboard.writeText(code).then(() => setNote({ tone: "info", text: M.ownCodeCopied }))}>
                    {M.ownCodeCopy}
                  </Button>
                </span>
                <span className="text-[12px] leading-snug text-dim">{M.ownCodeGuide}</span>
                <Button className={REGISTER_BUTTON_CLASS} size="sm" disabled={!canVerify || pending} onClick={() => claimed && storeUrl && act(() => verifyOwnerCodeAction(claimed.id, storeUrl), onProof)}>
                  {M.ownCodeVerify}
                </Button>
              </>
            ) : (
              <Button className={REGISTER_BUTTON_CLASS} variant="secondary" size="sm" disabled={!canVerify || pending} onClick={() => claimed && storeUrl && act(() => ownerCodeAction(claimed.id, storeUrl), setCode)}>
                {M.ownCodeShow}
              </Button>
            )}
          </div>
        </div>
        {note && (
          <FormMessage tone={note.tone} replayKey={note.text}>
            {note.text}
          </FormMessage>
        )}
      </section>
    </div>
  );
}
