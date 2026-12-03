"use client";
// 내 게임 등록, 고치기 폼(indie/post-form)의 "해 볼 수 있는 곳" 칸들 — 고른 플랫폼마다 스토어 주소, 그 밖의 링크.
// 폼 파일이 300줄을 넘어 갈랐다(AGENTS 4장). 값은 제어하지 않는 칸이라 폼이 이름(storeLink-<플랫폼>, linkKind-<n>, linkUrl-<n>)으로 읽는다.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormSelect } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { INDIE_LINK_KINDS, INDIE_LINK_MAX, INDIE_PLATFORMS, INDIE_URL_MAX, storeLinkPlatform, type IndiePlatform } from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M, INDIE_LINK_LABEL, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";

const LINK_OPTIONS = INDIE_LINK_KINDS.map((k) => ({ value: k, label: INDIE_LINK_LABEL[k] }));
const URL_INPUT = { inputMode: "url", autoCapitalize: "none", spellCheck: false, placeholder: "https://", maxLength: INDIE_URL_MAX } as const;

export function IndieLinkFields({
  platforms,
  links,
  seed,
  seedKey,
}: {
  platforms: ReadonlySet<string>;
  links: ReadonlyArray<{ kind: string; url: string }>;
  seed: { platform: IndiePlatform; storeUrl: string } | null;
  seedKey: number;
}) {
  // 저장된 링크를 둘로 가른다 — "store:<플랫폼>" 은 플랫폼별 칸으로, 나머지는 그 밖의 링크 칸으로(lib/indie/constants)
  const storeLinks = new Map<IndiePlatform, string>();
  const otherLinks = links.filter((l) => {
    const p = storeLinkPlatform(l.kind);
    if (p) storeLinks.set(p, l.url);
    return !p;
  });
  // 링크 칸은 적은 만큼 + 빈칸 하나. 다섯 칸을 늘 세우면 빈칸이 폼 길이를 두 배로 만든다
  const [rows, setRows] = useState(Math.min(Math.max(otherLinks.length, 1), INDIE_LINK_MAX));

  return (
    <>
      {/* 고른 플랫폼마다 스토어 주소 칸(기획서 S-23). 고른 순서가 아니라 플랫폼 순서로 세운다 — 누를 때마다 자리를 바꾸면 적던 칸을 놓친다.
          끈 플랫폼의 칸은 사라지고 액션도 그 값을 안 읽는다 */}
      {INDIE_PLATFORMS.filter((p) => platforms.has(p)).map((p) => (
        <TextField
          key={`store-${p}-${seedKey}`}
          name={`storeLink-${p}`}
          label={M.storeLinkLabel(INDIE_PLATFORM_LABEL[p])}
          labelSide
          defaultValue={storeLinks.get(p) ?? (seed?.platform === p ? seed.storeUrl : "")}
          {...URL_INPUT}
        />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
          <FormSelect
            name={`linkKind-${i}`}
            label={M.linkKindLabel(i + 1)}
            hideLabel
            options={LINK_OPTIONS}
            defaultValue={otherLinks[i]?.kind ?? INDIE_LINK_KINDS[0]}
            size="lg"
            className="sm:w-[var(--field-label-w,112px)]"
          />
          <TextField name={`linkUrl-${i}`} label={M.linkUrlLabel(i + 1)} hideLabel defaultValue={otherLinks[i]?.url ?? ""} wrapperClassName="flex-1" {...URL_INPUT} />
        </div>
      ))}
      {rows < INDIE_LINK_MAX && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setRows((n) => n + 1)}>
            {M.linkAdd}
          </Button>
        </div>
      )}
    </>
  );
}
