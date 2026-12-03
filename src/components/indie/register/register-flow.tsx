"use client";
// 내 게임 등록 흐름(2026-11-30 라운지 고도화 기획안 v0.3 화면 4, 목업 04_게임등록) — 화면 하나에 세 단계를 차례로 세운다.
//   단계 알약: 1. 게임 찾기 | 2. 내 게임 확인 | 3. 소개 보완하고 제출 — 누르면 그 마디로 내려간다. 지금 보이는 마디의 알약이 켜진다.
//   1. 게임 찾기(find-panel): 스토어 주소 불러오기, 개발 단계, 스토어에 아직 없다면
//   2. 내 게임 확인(confirm-panel): 혹시 이 게임이세요?, 내 게임이 맞는지 확인해요
//   3. 소개 보완하고 제출: 기존 등록 폼(indie/post-form)에 위 값들을 흘린다(outer)
//   오른쪽: 승인 후 이렇게 보여요(입력하는 대로 바뀌는 미리보기), 등록하면 바로 받는 것, 내가 올린 게임(서버가 그려 aside 로 넘긴다)
// 불러온 그림은 data: 주소로 와서 File 로 바꿔 폼의 그림 칸 맨 앞에 넣는다 — 저장 뒤 다른 그림과 같은 길로 올라간다.
import { useEffect, useMemo, useRef, useState } from "react";
import { isPlainClick } from "@/components/ui/chip-nav";
import { ImageFallback } from "@/components/ui/image-fallback";
import { ConfirmPanel } from "@/components/indie/register/confirm-panel";
import { FindPanel } from "@/components/indie/register/find-panel";
import { REGISTER_PANEL_CLASS } from "@/components/indie/register/constants";
import { IndiePostForm, type IndieFormPreview, type IndieFormSeed } from "@/components/indie/post-form";
import { cn } from "@/lib/cn";
import { genreLabels, INDIE_PLATFORM_LABEL, INDIE_STAGE_LABEL } from "@/lib/indie/messages";
import { STORE_IMPORT_MESSAGES as M } from "@/lib/indie/store-import-messages";
import { INDIE_STAGES, type IndiePlatform } from "@/lib/indie/constants";
import type { CatalogCandidate, StoreImportDto } from "@/server/services/indie";
import type { IndieStage } from "@/server/db/schema";

const SECTION_IDS = ["reg-step-find", "reg-step-confirm", "reg-step-detail"] as const;

async function fileFromDataUrl(dataUrl: string, type: string, name: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], name, { type });
}

function Preview({ v, stage, coverUrl }: { v: IndieFormPreview; stage: IndieStage; coverUrl: string | null }) {
  const meta = [v.developer || null, genreLabels(v.genres).join(", ") || null, v.platforms.map((p) => INDIE_PLATFORM_LABEL[p as IndiePlatform]).join(", ") || null].filter(Boolean).join(" | ");
  return (
    <section aria-labelledby="reg-preview" className="flex flex-col gap-2.5 rounded-[var(--radius-panel)] bg-surface p-4 shadow-hair">
      <h2 id="reg-preview" className="text-[15px] font-extrabold text-ink">
        {M.previewTitle}
      </h2>
      <div className="overflow-hidden rounded-[var(--radius-md)] bg-surface-2/70">
        <span className="relative block aspect-[460/215] w-full bg-surface-3">
          {/* 이미지가 아직 없으면 실제 목록의 빈 이미지 자리와 같은 면(ImageFallback)을 세운다(2026-12-03 사용자 "빈 데이터 보여주도록") */}
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- 브라우저 안 미리보기(blob:, data:)라 next/image 최적화가 닿지 않는다
            <img src={coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <ImageFallback label="" />
          )}
        </span>
        <div className="flex flex-col gap-1 p-3">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[15px] font-bold text-ink">{v.title || M.previewName}</span>
            <span className="shrink-0 rounded-md bg-acc-soft px-1.5 py-0.5 text-[11px] font-bold text-acc">{M.previewIndie}</span>
            <span className="shrink-0 rounded-md bg-surface-3 px-1.5 py-0.5 text-[11px] font-bold text-ink-2">{INDIE_STAGE_LABEL[stage]}</span>
          </span>
          <span className="truncate text-[12px] text-dim">{meta || M.previewMeta}</span>
          <span className="text-[12px] font-semibold text-ink-2">{M.previewRookie}</span>
        </div>
      </div>
    </section>
  );
}

export function RegisterFlow({ aside }: { aside: React.ReactNode }) {
  const [stage, setStage] = useState<IndieStage>(INDIE_STAGES[INDIE_STAGES.length - 1]);
  const [imported, setImported] = useState<StoreImportDto | null>(null);
  const [seedKey, setSeedKey] = useState(0);
  const [seedImage, setSeedImage] = useState<File | null>(null);
  const [claimed, setClaimed] = useState<CatalogCandidate | null>(null);
  const [proof, setProof] = useState<string | null>(null);
  const [preview, setPreview] = useState<IndieFormPreview>({ title: "", developer: "", genres: [], platforms: [] });
  const [active, setActive] = useState(0);
  // 알약을 눌러 미끄러지는 동안은 지나가는 마디가 알약을 바꾸지 않는다 — 1 에서 3 으로 갈 때 2 가 깜빡 켜지지 않게
  // 알약을 누른 마디. 그 마디가 띠에 들어오면(또는 이미 들어 있으면) 풀린다 — scrollend 만 기다리면 움직일 일이 없을 때
  // (이미 그 자리) scrollend 가 오지 않아 알약이 영영 멈췄다
  const jumping = useRef<string | null>(null);
  const inBand = useRef(new Set<string>());

  // 지금 화면에 들어온 마디의 알약을 켠다
  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => e !== null);
    // 띠 안에 걸친 마디를 모아 두고 그중 맨 위 마디를 켠다. 바뀐 마디(entries)만 보면 키 큰 마디(3. 소개)가 띠를 덮은 채로는
    // 다시 알려 오지 않아, 새로고침 뒤 스크롤 복원처럼 띠가 그 안에서 시작하면 알약이 1 에 머물렀다(2026-12-03 실측)
    const band = inBand.current;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) band.add(e.target.id);
          else band.delete(e.target.id);
        }
        if (jumping.current) {
          // 누른 마디가 띠에 닿으면 그 마디로 맞추고 푼다(그 순간 앞 마디가 띠에 덜 빠졌어도 되돌아가지 않게)
          if (band.has(jumping.current)) {
            setActive(SECTION_IDS.indexOf(jumping.current as (typeof SECTION_IDS)[number]));
            jumping.current = null;
          }
          return;
        }
        const top = SECTION_IDS.findIndex((id) => band.has(id));
        if (top >= 0) setActive(top);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  const seed: IndieFormSeed | null = useMemo(
    () => (imported ? { title: imported.title, tagline: imported.tagline, body: imported.body, developer: imported.developer, platform: imported.platform, storeUrl: imported.storeUrl, genres: imported.genres } : null),
    [imported],
  );
  // 미리보기 이미지는 폼에서 고른 첫 장(대표). 아직 손대지 않았으면(undefined) 스토어에서 불러온 이미지
  const [pickedCover, setPickedCover] = useState<File | null | undefined>(undefined);
  const cover = pickedCover === undefined ? seedImage : pickedCover;
  const coverUrl = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  useEffect(() => () => void (coverUrl && URL.revokeObjectURL(coverUrl)), [coverUrl]);

  // 알약을 누르면 그 마디로 부드럽게 내려간다(2026-12-03 사용자 "부드럽게 스크롤 이동"). 알약은 누른 순간 켠다.
  // 움직임 줄이기 설정이면 바로 옮긴다. 멈출 자리는 마디의 scroll-margin-top(머리 + 알약 줄 높이)이 정한다
  function jump(e: React.MouseEvent<HTMLAnchorElement>, i: number) {
    if (!isPlainClick(e)) return;
    const target = document.getElementById(SECTION_IDS[i]);
    if (!target) return;
    e.preventDefault();
    setActive(i);
    jumping.current = inBand.current.has(SECTION_IDS[i]) ? null : SECTION_IDS[i];
    const release = () => {
      jumping.current = null;
    };
    window.addEventListener("scrollend", release, { once: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${SECTION_IDS[i]}`);
  }

  async function onImported(d: StoreImportDto) {
    const img = d.image ? await fileFromDataUrl(d.image.dataUrl, d.image.type, `store-cover.${d.image.type.split("/")[1] ?? "jpg"}`).catch(() => null) : null;
    setImported(d);
    setSeedImage(img);
    // 불러온 이미지가 폼의 맨 앞(대표)에 들어간다 — 미리보기도 그 이미지로 돌아간다
    if (img) setPickedCover(undefined);
    setSeedKey((k) => k + 1);
    setPreview((p) => ({ ...p, title: d.title ?? p.title, developer: d.developer ?? p.developer, platforms: Array.from(new Set([...p.platforms, d.platform])), genres: Array.from(new Set([...p.genres, ...d.genres])) }));
    // 연결한 게임이 바뀌면 이전 확인은 무효다
    if (d.candidate && d.candidate.id !== claimed?.id) setProof(null);
  }

  return (
    // --reg-tabs-h: 붙어 있는 알약 줄의 높이(실측 58px: 알약 + 위아래 여백 + 선). 마디의 멈출 자리와 옆 미리보기의 붙는 자리가 이 값을 뺀다
    <div className="flex flex-col gap-5 [--reg-tabs-h:58px]">
      {/* 알약 줄은 머리 아래에 붙는다(2026-12-03 사용자 "상단 탭은 고정되어야 의미가 있는거 아니냐"). 좁은 화면에서도 한 줄을 지키려고 접지 않고 옆으로 민다 */}
      <nav
        aria-label={M.stepsLabel}
        className="sticky top-[var(--header-h)] z-20 -mx-4 flex gap-1.5 overflow-x-auto border-b border-line-soft bg-bg/95 px-4 py-2 backdrop-blur [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {M.steps.map((label, i) => (
          <a
            key={label}
            href={`#${SECTION_IDS[i]}`}
            onClick={(e) => jump(e, i)}
            aria-current={active === i ? "step" : undefined}
            className={cn("press shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition-colors", active === i ? "bg-ink text-on-ink" : "bg-surface text-mut shadow-hair hover:text-ink")}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <div id={SECTION_IDS[0]} className="scroll-mt-[calc(var(--header-h)+var(--reg-tabs-h)+16px)]">
            <FindPanel stage={stage} onStage={setStage} onImported={onImported} detailId={SECTION_IDS[2]} />
          </div>
          <div id={SECTION_IDS[1]} className="scroll-mt-[calc(var(--header-h)+var(--reg-tabs-h)+16px)]">
            <ConfirmPanel
              candidate={imported?.candidate ?? null}
              claimed={claimed}
              onClaim={(c) => {
                if (c.id !== claimed?.id) setProof(null);
                setClaimed(c);
              }}
              onUnclaim={() => {
                setClaimed(null);
                setProof(null);
              }}
              storeUrl={imported?.storeUrl ?? null}
              maskedEmail={imported?.maskedEmail ?? null}
              proof={proof}
              onProof={setProof}
            />
          </div>
          <div id={SECTION_IDS[2]} className={cn("min-w-0 scroll-mt-[calc(var(--header-h)+var(--reg-tabs-h)+16px)]", REGISTER_PANEL_CLASS)}>
            <IndiePostForm outer={{ seed, seedKey, stage, gameId: claimed?.id ?? null, ownerProof: proof, seedImage, onPreview: setPreview, onCover: setPickedCover }} />
          </div>
        </div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-[calc(var(--header-h)+var(--reg-tabs-h)+16px)]">
          <Preview v={preview} stage={stage} coverUrl={coverUrl} />
          {aside}
        </div>
      </div>
    </div>
  );
}
