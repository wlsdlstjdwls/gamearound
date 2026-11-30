"use client";
// 인디 홍보 글 쓰기, 고치기 폼 — Server Action 은 app/(user)/indie/actions.ts.
//
// 새 글은 그림을 이 폼에서 고른다(기획서 v2.0 S-23 "대표 이미지", 목업 indreg). 다만 그림은 Blob 경로에 글 id 를 박아야
// 올릴 수 있어서(lib/indie/schemas 주석) 글부터 저장하고, 받은 id 로 고른 그림을 이어 올린 뒤 등록현황(S-22)으로 간다.
// 올리다 실패하면 고치기 화면으로 보내 그 그림 칸에서 다시 올리게 한다. 고치기는 그림 칸(image-manager)이 따로 선다.
//
// 2026-11-30 라운지 고도화 기획안 v0.3 화면 4: 새 글은 등록 흐름(indie/register-flow)이 이 폼을 "3. 소개 보완하고 제출" 로 품는다.
//   흐름이 넘기는 outer 값 — 스토어에서 불러온 값(seed, 바뀔 때마다 칸을 다시 채운다), 개발 단계, 연결한 카탈로그 게임, 소유 확인 증표,
//   불러온 대표 그림 — 을 숨은 칸과 기본값으로 싣는다. 입력이 바뀌면 미리보기 값을 흐름에 알린다(onPreview).
//   고치기 화면은 outer 없이 쓴다 — 개발 단계 칩과 게임 연결 칸이 폼 안에 선다.
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { createIndiePostAction, updateIndiePostAction, type IndieFormState } from "@/app/(user)/indie/actions";
import { ActionForm, useActionFormPending } from "@/components/ui/action-form";
import { Button } from "@/components/ui/button";
import { chipClass } from "@/components/ui/chip";
import { FormMessage } from "@/components/ui/form-message";
import { FormSelect } from "@/components/ui/select";
import { TEXTAREA_CLASS, TextField } from "@/components/ui/text-field";
import { FIELD_HINT_CLASS, FIELD_LABEL_CLASS } from "@/components/ui/field-classes";
import { GameLinkPicker } from "@/components/indie/game-link-picker";
import { IndieImagePicker } from "@/components/indie/image-picker";
import { uploadIndieImages } from "@/components/indie/upload-images";
import {
  INDIE_BODY_MAX,
  INDIE_DEVELOPER_MAX,
  INDIE_GENRES,
  INDIE_LINK_KINDS,
  INDIE_LINK_MAX,
  INDIE_PLATFORMS,
  INDIE_RELEASE_NOTE_MAX,
  INDIE_TAGLINE_MAX,
  INDIE_TITLE_MAX,
  INDIE_URL_MAX,
  storeLinkPlatform,
  type IndiePlatform,
} from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M, INDIE_GENRE_LABEL, INDIE_LINK_LABEL, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";
import { INDIE_STAGES } from "@/lib/indie/constants";
import type { IndieDetailDto } from "@/lib/indie/dto";
import { FormStep } from "@/components/indie/form-step";
import { StageChips } from "@/components/indie/stage-chips";
import type { IndieStage } from "@/server/db/schema";

/** 스토어에서 불러온 값(services/indie/store-import 의 StoreImportDto 에서 폼이 쓰는 것만) */
export type IndieFormSeed = { title: string | null; tagline: string | null; body: string | null; developer: string | null; platform: IndiePlatform; storeUrl: string };
export type IndieFormPreview = { title: string; developer: string; genres: string[]; platforms: string[] };
export type IndieFormOuter = {
  seed: IndieFormSeed | null;
  /** 불러올 때마다 올린다 — 칸을 이 값으로 다시 세운다 */
  seedKey: number;
  stage: IndieStage;
  gameId: string | null;
  ownerProof: string | null;
  seedImage: File | null;
  onPreview: (v: IndieFormPreview) => void;
};

const LINK_OPTIONS = INDIE_LINK_KINDS.map((k) => ({ value: k, label: INDIE_LINK_LABEL[k] }));
const LABEL = FIELD_LABEL_CLASS;
const HINT = FIELD_HINT_CLASS;

/** 폭을 꽉 채운다(목업 indreg 의 .pri2) — 긴 폼 끝에서 손가락이 어디를 눌러도 닿게 */
function SubmitButton({ label, sending }: { label: string; sending: string | null }) {
  const pending = useActionFormPending();
  return (
    <Button type="submit" size="lg" fullWidth loading={pending || sending !== null} loadingLabel={sending ?? M.saving}>
      {label}
    </Button>
  );
}

export function IndiePostForm({ post, outer }: { post?: IndieDetailDto; outer?: IndieFormOuter }) {
  const router = useRouter();
  const action = post ? updateIndiePostAction.bind(null, post.id) : createIndiePostAction;
  const [state, formAction, submitting] = useActionState<IndieFormState, FormData>(action, null);
  const [platforms, setPlatforms] = useState<Set<string>>(new Set(post?.platforms ?? []));
  // 고치기 화면의 개발 단계(등록 화면은 outer.stage). 저장된 값이 없으면 출시
  const [stage, setStage] = useState<IndieStage>(post?.stage ?? INDIE_STAGES[INDIE_STAGES.length - 1]);
  const seed = outer?.seed ?? null;
  const [genres, setGenres] = useState<Set<string>>(new Set(post?.genres ?? []));
  // 저장된 링크를 둘로 가른다 — "store:<플랫폼>" 은 플랫폼별 칸으로, 나머지는 그 밖의 링크 칸으로(lib/indie/constants)
  const storeLinks = new Map<IndiePlatform, string>();
  const otherLinks = (post?.links ?? []).filter((l) => {
    const p = storeLinkPlatform(l.kind);
    if (p) storeLinks.set(p, l.url);
    return !p;
  });
  // 링크 칸은 적은 만큼 + 빈칸 하나. 다섯 칸을 늘 세우면 빈칸이 폼 길이를 두 배로 만든다
  const [linkRows, setLinkRows] = useState(Math.min(Math.max(otherLinks.length, 1), INDIE_LINK_MAX));

  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState<string | null>(null);

  // 불러온 값이 오면 그 플랫폼을 켜고 대표 그림을 맨 앞에 넣는다. 효과(useEffect)가 아니라 그리는 중에 한 번 맞춘다 —
  // 효과 안에서 상태를 바꾸면 한 번 더 그려진다(react-hooks 규칙). 같은 불러오기를 두 번 넣지 않게 본 번호를 쥔다
  const [seenSeed, setSeenSeed] = useState(0);
  if (outer && outer.seedKey !== seenSeed) {
    setSeenSeed(outer.seedKey);
    if (seed) setPlatforms((cur) => new Set(cur).add(seed.platform));
    const img = outer.seedImage;
    if (img) setFiles((cur) => (cur.some((x) => x.name === img.name && x.size === img.size) ? cur : [img, ...cur]));
  }

  /** 미리보기 값 알리기 — 칸 이름으로 읽는다(제어하지 않는 칸이라 값은 폼이 든다) */
  function emitPreview(form: HTMLFormElement) {
    if (!outer) return;
    const fd = new FormData(form);
    outer.onPreview({
      title: String(fd.get("title") ?? ""),
      developer: String(fd.get("developerName") ?? ""),
      genres: fd.getAll("genres").map(String),
      platforms: fd.getAll("platforms").map(String),
    });
  }

  useEffect(() => {
    if (!state?.ok || !state.redirectTo) return;
    const { redirectTo, postId, editPath } = state;
    if (!postId || files.length === 0) {
      router.push(redirectTo);
      return;
    }
    let live = true;
    void uploadIndieImages(postId, files, (done, total) => live && setSending(M.imagesSending(done + 1, total))).then((failed) => {
      if (!live) return;
      router.push(failed && editPath ? editPath : redirectTo);
    });
    return () => {
      live = false;
    };
    // 저장 결과가 올 때 한 번만 돈다 — 고른 그림(files)이 바뀌었다고 다시 올리지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, router]);

  function toggleGenre(g: string) {
    setGenres((cur) => {
      const next = new Set(cur);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  }

  function togglePlatform(p: string) {
    setPlatforms((cur) => {
      const next = new Set(cur);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }

  return (
    // 고치기는 성공해도 값을 남긴다 — 저장한 값이 곧 화면에 있어야 할 값이다
    <ActionForm
      action={formAction}
      state={state}
      pending={submitting}
      resetOnSuccess={false}
      className="flex flex-col gap-5"
      onInput={(e) => emitPreview(e.currentTarget)}
      onChange={(e) => emitPreview(e.currentTarget)}
    >
      {outer && (
        <>
          <input type="hidden" name="gameId" value={outer.gameId ?? ""} />
          <input type="hidden" name="ownerProof" value={outer.ownerProof ?? ""} />
        </>
      )}
      {state && !state.ok && (
        <FormMessage tone="error" replayKey={state.error}>
          {state.error}
        </FormMessage>
      )}
      {state?.ok && !state.redirectTo && (
        <FormMessage tone="success" replayKey={state.message}>
          {state.message}
        </FormMessage>
      )}

      {/* 넷으로 묶는다(indie/form-step 머리 주석). 짧은 칸 둘은 넓은 화면에서 한 줄에 나란히 — 세로 길이가 반으로 준다 */}
      <FormStep n={1} title={M.stepBasic} hint={M.stepBasicHint}>
      {/* key 가 바뀌면(스토어 불러오기) 칸을 불러온 값으로 다시 세운다 — 제어하지 않는 칸의 기본값은 처음 한 번만 먹는다 */}
      <div key={`basic-${outer?.seedKey ?? 0}`} className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="title" label={M.titleLabel} defaultValue={seed?.title ?? post?.title} maxLength={INDIE_TITLE_MAX} required />
        <TextField name="developerName" label={M.developerLabel} defaultValue={seed?.developer ?? post?.developerName} maxLength={INDIE_DEVELOPER_MAX} required autoComplete="organization" />
      </div>
      <TextField name="tagline" label={M.taglineLabel} hint={M.taglineHint} defaultValue={seed?.tagline ?? post?.tagline} maxLength={INDIE_TAGLINE_MAX} required />
      </div>

      {/* 개발 단계(2026-11-30 되살림, indie/stage-chips). 등록 화면은 1단계 판에서 고르고 여기는 숨은 칸만 싣는다 */}
      {outer ? (
        <input type="hidden" name="stage" value={outer.stage} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <span className={LABEL}>{M.stageLabel}</span>
          <StageChips name="stage" value={stage} onChange={setStage} label={M.stageLabel} />
        </div>
      )}

      <TextField name="releaseNote" label={M.releaseNoteLabel} hint={M.releaseNoteHint} defaultValue={post?.releaseNote ?? ""} maxLength={INDIE_RELEASE_NOTE_MAX} wrapperClassName="sm:max-w-[50%]" />
      </FormStep>

      <FormStep n={2} title={M.stepKind} hint={M.stepKindHint}>
      <fieldset className="flex flex-col gap-1.5">
        <legend className={`mb-1.5 ${LABEL}`}>{M.platformsLabel}</legend>
        <div className="flex flex-wrap gap-1.5">
          {INDIE_PLATFORMS.map((p) => (
            <label key={p} className={chipClass({ active: platforms.has(p), outline: true, className: "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink" })}>
              <input type="checkbox" name="platforms" value={p} checked={platforms.has(p)} onChange={() => togglePlatform(p)} className="sr-only" />
              {INDIE_PLATFORM_LABEL[p]}
            </label>
          ))}
        </div>
      </fieldset>

      {/* 고른 플랫폼마다 스토어 링크 칸이 생긴다(기획서 S-23, 목업 indreg). 고른 순서가 아니라 플랫폼 순서로 세운다 —
          칸이 누를 때마다 자리를 바꾸면 적던 칸을 놓친다. 끈 플랫폼의 칸은 사라지고 액션도 그 값을 안 읽는다 */}
      {platforms.size > 0 && (
        <fieldset className="flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-surface-2 p-3.5">
          <legend className={`float-left mb-1 ${LABEL}`}>{M.storeLinksLabel}</legend>
          <p className={`clear-left ${HINT}`}>{M.storeLinksHint}</p>
          {INDIE_PLATFORMS.filter((p) => platforms.has(p)).map((p) => (
            <TextField
              name={`storeLink-${p}`}
              label={M.storeLinkLabel(INDIE_PLATFORM_LABEL[p])}
              defaultValue={storeLinks.get(p) ?? (seed?.platform === p ? seed.storeUrl : "")}
              key={`store-${p}-${outer?.seedKey ?? 0}`}
              maxLength={INDIE_URL_MAX}
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://"
            />
          ))}
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-1.5">
        <legend className={`mb-1.5 ${LABEL}`}>
          {M.genresLabel} <span className="text-dim">{M.genresHint}</span>
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {INDIE_GENRES.map((g) => {
            const on = genres.has(g);
            return (
              <label key={g} className={chipClass({ active: on, outline: true, className: "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink" })}>
                <input type="checkbox" name="genres" value={g} checked={on} onChange={() => toggleGenre(g)} className="sr-only" />
                {INDIE_GENRE_LABEL[g]}
              </label>
            );
          })}
        </div>
      </fieldset>

      </FormStep>

      <FormStep n={3} title={M.stepIntro} hint={M.stepIntroHint}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="indie-body" className={LABEL}>
          {M.bodyLabel}
        </label>
        <textarea
          id="indie-body"
          name="body"
          key={`body-${outer?.seedKey ?? 0}`}
          defaultValue={seed?.body ?? post?.body ?? ""}
          maxLength={INDIE_BODY_MAX}
          rows={6}
          required
          aria-describedby="indie-body-hint"
          className={TEXTAREA_CLASS}
        />
        <p id="indie-body-hint" className={HINT}>
          {M.bodyHint}
        </p>
      </div>

      {/* 목업 순서대로 소개 바로 아래 — 이름, 장르, 플랫폼, 소개, 대표 이미지 */}
      {!post && <IndieImagePicker files={files} onChange={setFiles} disabled={sending !== null} />}

      <TextField
        name="youtube"
        label={M.youtubeLabel}
        hint={M.youtubeHint}
        defaultValue={post?.youtubeId ? `https://youtu.be/${post.youtubeId}` : ""}
        inputMode="url"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="https://youtu.be/..."
      />

      </FormStep>

      <FormStep n={4} title={M.stepLinks} hint={M.stepLinksHint}>
      <fieldset className="flex flex-col gap-2">
        <legend className={`mb-1 ${LABEL}`}>{M.linksLabel}</legend>
        <p className={HINT}>{M.linksHint}</p>
        {Array.from({ length: linkRows }, (_, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <FormSelect
              name={`linkKind-${i}`}
              label={M.linkKindLabel(i + 1)}
              hideLabel
              options={LINK_OPTIONS}
              defaultValue={otherLinks[i]?.kind ?? INDIE_LINK_KINDS[0]}
              size="lg"
              className="sm:w-[150px]"
            />
            <TextField
              name={`linkUrl-${i}`}
              label={M.linkUrlLabel(i + 1)}
              hideLabel
              defaultValue={otherLinks[i]?.url ?? ""}
              maxLength={INDIE_URL_MAX}
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://"
              wrapperClassName="flex-1"
            />
          </div>
        ))}
        {linkRows < INDIE_LINK_MAX && (
          <div>
            <Button variant="ghost" size="sm" onClick={() => setLinkRows((n) => n + 1)}>
              {M.linkAdd}
            </Button>
          </div>
        )}
      </fieldset>

      {/* 등록 화면은 "혹시 이 게임이세요?" 판이 연결을 맡는다(위 숨은 칸 gameId) */}
      {!outer && <GameLinkPicker initial={post?.game ?? null} />}
      </FormStep>

      {/* 저장 단추는 판 바닥에 붙어 따라 내려온다 — 긴 폼 끝까지 내려가야 단추가 보이면 "어디서 끝나나" 를 찾아 헤맨다 */}
      <div className="sticky bottom-3 z-10 rounded-[var(--radius-md)] bg-[var(--header-glass)] p-2 shadow-2 backdrop-blur-[var(--header-blur)]">
        <SubmitButton label={post ? M.submitEdit : M.submitNew} sending={sending} />
      </div>
    </ActionForm>
  );
}
