"use client";
// 도감 화면(기획서 7.1). 위: 모은 수, 별, 열 수 있는 팩. 단추: 팩 열기, 모두 열기, 고르는 팩. 아래: 도감 칸.
// 상태는 서버가 준 첫 값에서 시작해 액션 결과로 바로 갈아 끼운다 — 새로고침 없이 칸이 채워지고 숫자가 바뀐다.
// 누른 순간 화면이 먼저 바뀐다(규약 6장): 팩 열기는 뒷면 덱이, 프로필 정하기는 표시가 먼저 서고 실패하면 되돌린다.
import { useState, useTransition } from "react";
import { openPacksAction, pickPackAction, setCrewProfileAction, upgradeRareAction } from "@/app/(user)/me/dex/actions";
import { useSession } from "@/components/auth/session-provider";
import { CrewCard } from "@/components/crew/crew-card";
import { DexBoard } from "@/components/crew/dex-board";
import { PackReveal } from "@/components/crew/pack-reveal";
import { PickPanel } from "@/components/crew/pick-sheet";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { CREW_TOTAL, type CrewCard as Card, type CrewCode } from "@/lib/crew/catalog";
import { CREW_OPEN_MAX, CREW_PICK_COST, CREW_UPGRADE_COST } from "@/lib/crew/constants";
import { CREW_MESSAGES as M, fill } from "@/lib/crew/messages";
import type { DexDto, OpenedCardDto } from "@/server/services/crew/dto";

type Owned = Map<string, { rare: boolean }>;

function merge(owned: Owned, cards: readonly OpenedCardDto[]): Owned {
  const next = new Map(owned);
  for (const c of cards) next.set(c.code, { rare: Boolean(next.get(c.code)?.rare) || c.rare });
  return next;
}

/** 기한 날짜. 올해가 아니면 연도를 붙인다 — 첫 방문 팩은 1년 뒤라 "12월 11일까지" 만 적으면 오늘로 읽힌다 */
function dayLabel(iso: string, today: string): string {
  const md = fill(M.dayLabel, { 월: Number(iso.slice(5, 7)), 일: Number(iso.slice(8, 10)) });
  return iso.slice(0, 4) === today.slice(0, 4) ? md : fill(M.yearLabel, { 연: iso.slice(0, 4), 날짜: md });
}

export function DexScreen({ initial }: { initial: DexDto }) {
  const toast = useToast();
  // 머리띠의 팩 배지와 프로필 원은 /api/auth/me 값이라, 여기서 바뀌면 다시 물어 맞춘다(기다리지 않는다)
  const { refresh: refreshHeader } = useSession();
  const [owned, setOwned] = useState<Owned>(() => new Map(initial.cards.map((c) => [c.code, { rare: c.rare }])));
  const [stars, setStars] = useState(initial.stars);
  const [packs, setPacks] = useState(initial.packs);
  const [daily, setDaily] = useState(initial.dailyLeft);
  const [profile, setProfile] = useState<{ code: CrewCode | null; preferCrew: boolean }>({ code: initial.profileCode, preferCrew: initial.preferCrew });
  const [reveal, setReveal] = useState<{ pending: number; results: OpenedCardDto[] | null } | null>(null);
  const [viewing, setViewing] = useState<Card | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, startBusy] = useTransition();

  const rareCount = [...owned.values()].filter((v) => v.rare).length;

  const open = (count: number) => {
    const n = Math.min(count, packs, CREW_OPEN_MAX);
    if (n < 1) return;
    setReveal({ pending: n, results: null });
    startBusy(async () => {
      const res = await openPacksAction(n);
      if (!res.ok || res.data.length === 0) {
        setReveal(null);
        toast(res.ok ? M.noPacks : res.error);
        return;
      }
      setReveal({ pending: n, results: res.data });
      setOwned((o) => merge(o, res.data));
      setStars((s) => s + res.data.reduce((a, c) => a + c.stars, 0));
      setPacks((p) => Math.max(0, p - res.data.length));
      void refreshHeader();
      setDaily((d) => Math.max(0, d - res.data.filter((c) => c.pack === "daily").length));
    });
  };

  const pick = (race: Card["race"], family: Card["family"]) =>
    startBusy(async () => {
      const res = await pickPackAction({ race, family });
      if (!res.ok) return toast(res.error);
      setPicking(false);
      setStars((s) => s - CREW_PICK_COST + res.data.stars);
      setOwned((o) => merge(o, [res.data]));
      setReveal({ pending: 1, results: [res.data] });
      void refreshHeader();
    });

  const upgrade = (code: CrewCode) =>
    startBusy(async () => {
      const res = await upgradeRareAction(code);
      if (!res.ok) return toast(res.error);
      setStars((s) => s - CREW_UPGRADE_COST);
      setOwned((o) => new Map(o).set(code, { rare: true }));
    });

  const makeProfile = (code: CrewCode) => {
    const before = profile;
    setProfile({ code, preferCrew: true });
    startBusy(async () => {
      const res = await setCrewProfileAction({ code, preferCrew: true });
      if (!res.ok) {
        setProfile(before);
        toast(res.error);
        return;
      }
      void refreshHeader();
    });
  };

  const viewingOwned = viewing ? owned.get(viewing.code) : undefined;

  return (
    <div className="flex flex-col gap-6">
      <section aria-label={M.summaryLabel} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair sm:p-5">
        <dl className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <div>
            <dt className="text-[12px] text-dim">{M.statNormal}</dt>
            <dd className="text-[18px] font-extrabold text-ink">{owned.size} / {CREW_TOTAL}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dim">{M.statRare}</dt>
            <dd className="text-[18px] font-extrabold text-ink">{rareCount} / {CREW_TOTAL}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dim">{M.statStars}</dt>
            <dd className="text-[18px] font-extrabold text-ink">{stars}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dim">{M.statPacks}</dt>
            <dd className="text-[18px] font-extrabold text-acc">{packs}</dd>
          </div>
        </dl>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button variant="primary" size="md" onClick={() => open(1)} disabled={packs < 1 || busy}>
            {M.open}
          </Button>
          {packs > 1 && (
            <Button variant="soft" size="md" onClick={() => open(packs)} disabled={busy}>
              {fill(M.openAll, { 개수: Math.min(packs, CREW_OPEN_MAX) })}
            </Button>
          )}
          <Button variant="secondary" size="md" onClick={() => setPicking(true)} disabled={stars < CREW_PICK_COST}>
            {M.pick}
          </Button>
        </div>
        <p className="w-full text-[13px] text-dim">
          {packs > 0
            ? [daily > 0 ? fill(M.dailyLeft, { 개수: daily }) : null, packs > daily && initial.soonest ? fill(M.packsSoon, { 날짜: dayLabel(initial.soonest.day, initial.today), 개수: initial.soonest.count }) : null]
                .filter(Boolean)
                .join(" | ")
            : M.noPacks}
        </p>
      </section>

      <DexBoard owned={owned} profileCode={profile.code} onOpen={setViewing} />

      <Sheet title={viewing?.name ?? M.title} open={viewing !== null} onOpenChange={(o) => !o && setViewing(null)}>
        {viewing && viewingOwned && (
          <div className="mx-auto flex w-[min(320px,100%)] flex-col gap-3">
            <CrewCard card={viewing} rare={viewingOwned.rare} />
            <div className="flex flex-wrap justify-end gap-2">
              {!viewingOwned.rare && (
                <Button variant="secondary" size="md" disabled={stars < CREW_UPGRADE_COST || busy} onClick={() => upgrade(viewing.code)}>
                  {fill(M.upgrade, { 비용: CREW_UPGRADE_COST })}
                </Button>
              )}
              <Button variant="primary" size="md" disabled={profile.code === viewing.code && profile.preferCrew} onClick={() => makeProfile(viewing.code)}>
                {profile.code === viewing.code && profile.preferCrew ? M.isProfile : M.setProfile}
              </Button>
            </div>
          </div>
        )}
      </Sheet>

      <Sheet title={M.pick} open={picking} onOpenChange={setPicking}>
        <PickPanel owned={owned} stars={stars} busy={busy} onPick={pick} />
      </Sheet>

      <Sheet title={M.open} size="wide" open={reveal !== null} onOpenChange={(o) => !o && reveal?.results && setReveal(null)}>
        {reveal && <PackReveal key={reveal.results ? "ready" : "wait"} pending={reveal.pending} results={reveal.results} onDone={() => setReveal(null)} />}
      </Sheet>
    </div>
  );
}
