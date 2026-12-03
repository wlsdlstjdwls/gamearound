"use client";
// 등록 1단계 "게임 찾기"(목업 04 의 1번, 2번 판) — 스토어 주소 불러오기, 개발 단계, "스토어에 아직 없다면".
// 불러오기는 서버 액션(importStoreAction)이 스토어를 읽어 폼에 넣을 값과 카탈로그 후보를 돌려준다. 값은 흐름(register-flow)이 폼에 흘린다.
import { useState, useTransition } from "react";
import { importStoreAction } from "@/app/(user)/indie/actions";
import { NEWS_BOX } from "@/components/community/news-blocks";
import { REGISTER_BUTTON_CLASS } from "@/components/indie/register/constants";
import { StageChips } from "@/components/indie/stage-chips";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { TextField } from "@/components/ui/text-field";
import { cn } from "@/lib/cn";
import { STORE_IMPORT_MESSAGES as M } from "@/lib/indie/store-import-messages";
import type { StoreImportDto } from "@/server/services/indie";
import type { IndieStage } from "@/server/db/schema";

export function FindPanel({ stage, onStage, onImported, detailId }: { stage: IndieStage; onStage: (s: IndieStage) => void; onImported: (d: StoreImportDto) => void; detailId: string }) {
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, start] = useTransition();

  function load() {
    if (!url.trim()) return;
    start(async () => {
      const r = await importStoreAction(url);
      if (!r.ok) {
        setMsg({ tone: "error", text: r.error });
        return;
      }
      onImported(r.data);
      setMsg({ tone: "success", text: M.storeLoaded });
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <section aria-labelledby="reg-store" className={cn(NEWS_BOX, "flex flex-col gap-3 p-4 sm:p-5")}>
        <h2 id="reg-store" className="text-[15px] font-extrabold text-ink">
          {M.storeTitle} <span className="text-[13px] font-medium text-dim">{M.storeTitleNote}</span>
        </h2>
        <p className="text-[12.5px] leading-[1.6] text-mut">{M.storeHint}</p>
        <div className="flex gap-2">
          <TextField
            name="store-url"
            label={M.storeTitle}
            hideLabel
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                load();
              }
            }}
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={M.storePlaceholder}
            wrapperClassName="flex-1"
          />
          <Button className={REGISTER_BUTTON_CLASS} onClick={load} loading={pending} loadingLabel={M.storeLoading}>
            {M.storeLoad}
          </Button>
        </div>
        {msg && (
          <FormMessage tone={msg.tone} replayKey={msg.text}>
            {msg.text}
          </FormMessage>
        )}
        <div className="flex flex-col gap-2 border-t border-line-soft pt-3">
          <span className="text-[13px] font-bold text-ink">{M.stageTitle}</span>
          <StageChips value={stage} onChange={onStage} label={M.stageTitle} />
        </div>
        <p className="text-[12.5px] text-mut">
          <b className="font-bold text-ink-2">{M.noStoreTitle}</b> {M.noStoreBody}{" "}
          <a href={`#${detailId}`} className="font-semibold text-acc underline-offset-[3px] hover:underline">
            {M.noStoreAction}
          </a>
        </p>
      </section>
    </div>
  );
}
