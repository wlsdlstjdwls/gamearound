"use client";
// 인디 홍보 글 쓰기, 고치기 폼 — Server Action 은 app/(user)/indie/actions.ts.
//
// 새 글은 그림을 이 폼에서 고른다(기획서 v2.0 S-23 "대표 이미지", 목업 indreg). 다만 그림은 Blob 경로에 글 id 를 박아야
// 올릴 수 있어서(lib/indie/schemas 주석) 글부터 저장하고, 받은 id 로 고른 그림을 이어 올린 뒤 등록현황(S-22)으로 간다.
// 올리다 실패하면 고치기 화면으로 보내 그 그림 칸에서 다시 올리게 한다. 고치기는 그림 칸(image-manager)이 따로 선다.
//
// 2026-12-03 사용자 점검("서비스 기획 관점으로, 쓸데없는 문구 지우고 컴팩트하게"): 넷이던 묶음을 셋으로, 칩은 이름표 옆 한 줄로, 예시는 자리글로.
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
import { TEXTAREA_CLASS, TextField } from "@/components/ui/text-field";
import { FIELD_LABEL_CLASS } from "@/components/ui/field-classes";
import { GameLinkPicker } from "@/components/indie/game-link-picker";
import { IndieImagePicker } from "@/components/indie/image-picker";
import { uploadIndieImages } from "@/components/indie/upload-images";
import {
  INDIE_BODY_MAX,
  INDIE_DEVELOPER_MAX,
  INDIE_GENRES,
  INDIE_PLATFORMS,
  INDIE_RELEASE_NOTE_MAX,
  INDIE_TAGLINE_MAX,
  INDIE_TITLE_MAX,
  type IndiePlatform,
} from "@/lib/indie/constants";
import { INDIE_FORM_MESSAGES as M, INDIE_GENRE_LABEL, INDIE_PLATFORM_LABEL } from "@/lib/indie/messages";
import { INDIE_STAGES } from "@/lib/indie/constants";
import type { IndieDetailDto } from "@/lib/indie/dto";
import { FormChipRow } from "@/components/indie/form-chip-row";
import { IndieLinkFields } from "@/components/indie/link-fields";
import { FormStep } from "@/components/indie/form-step";
import { RequiredMark } from "@/components/ui/required-mark";
import { StageChips } from "@/components/indie/stage-chips";
import type { IndieStage } from "@/server/db/schema";

/** 스토어에서 불러온 값(services/indie/store-import 의 StoreImportDto 에서 폼이 쓰는 것만) */
export type IndieFormSeed = { title: string | null; tagline: string | null; body: string | null; developer: string | null; platform: IndiePlatform; storeUrl: string; genres: readonly string[] };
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
  /** 고른 이미지가 바뀌면 첫 장(대표)을 알린다 — 미리보기 카드의 이미지 자리 */
  onCover: (f: File | null) => void;
};

const LABEL = FIELD_LABEL_CLASS;
/** 칩 고르기의 키보드 초점 고리(플랫폼, 장르) */
const CHIP_FOCUS = "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink";
/** 저장 검사가 비우지 못하게 하는 칸의 표시(lib/indie/schemas 의 min(1), AGENTS 6장) */
const REQ = <RequiredMark>{M.requiredMark}</RequiredMark>;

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
  // 지금 고른 개발 단계 — 등록 화면은 1단계 판(outer), 고치기 화면은 이 폼의 칩
  const currentStage = outer?.stage ?? stage;
  const [genres, setGenres] = useState<Set<string>>(new Set(post?.genres ?? []));
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState<string | null>(null);

  // 불러온 값이 오면 그 플랫폼을 켜고 대표 그림을 맨 앞에 넣는다. 효과(useEffect)가 아니라 그리는 중에 한 번 맞춘다 —
  // 효과 안에서 상태를 바꾸면 한 번 더 그려진다(react-hooks 규칙). 같은 불러오기를 두 번 넣지 않게 본 번호를 쥔다
  const [seenSeed, setSeenSeed] = useState(0);
  if (outer && outer.seedKey !== seenSeed) {
    setSeenSeed(outer.seedKey);
    if (seed) setPlatforms((cur) => new Set(cur).add(seed.platform));
    // 스토어가 준 장르는 켜기만 한다 — 사람이 이미 고른 장르를 끄지 않는다(services/indie/store-import 의 장르 제안)
    if (seed && seed.genres.length > 0) setGenres((cur) => new Set([...cur, ...seed.genres]));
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

      {/* 셋으로 묶는다: 카드에 보일 정보, 상세에 보일 소개, 해 볼 수 있는 곳(indie/form-step 머리 주석).
          예시는 도움말 줄 대신 칸 안 자리글로 — 칸마다 한 줄씩 세로가 준다(2026-12-03 사용자 "컴팩트하지 못하네", "쓸데없는 문구 지워") */}
      <FormStep n={1} title={M.stepBasic}>
        {/* key 가 바뀌면(스토어 불러오기) 칸을 불러온 값으로 다시 세운다 — 제어하지 않는 칸의 기본값은 처음 한 번만 먹는다 */}
        <div key={`basic-${outer?.seedKey ?? 0}`} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="title" label={M.titleLabel} labelMark={REQ} defaultValue={seed?.title ?? post?.title} maxLength={INDIE_TITLE_MAX} required />
            <TextField name="developerName" label={M.developerLabel} labelMark={REQ} defaultValue={seed?.developer ?? post?.developerName} maxLength={INDIE_DEVELOPER_MAX} required autoComplete="organization" />
          </div>
          <TextField name="tagline" label={M.taglineLabel} labelMark={REQ} placeholder={M.taglinePlaceholder} defaultValue={seed?.tagline ?? post?.tagline} maxLength={INDIE_TAGLINE_MAX} required />
        </div>

        <FormChipRow label={M.platformsLabel} required={M.requiredMark}>
          {INDIE_PLATFORMS.map((p) => (
            <label key={p} className={chipClass({ active: platforms.has(p), outline: true, className: CHIP_FOCUS })}>
              <input type="checkbox" name="platforms" value={p} checked={platforms.has(p)} onChange={() => togglePlatform(p)} className="sr-only" />
              {INDIE_PLATFORM_LABEL[p]}
            </label>
          ))}
        </FormChipRow>
        <FormChipRow label={M.genresLabel} required={M.requiredMark} note={M.genresHint}>
          {INDIE_GENRES.map((g) => (
            <label key={g} className={chipClass({ active: genres.has(g), outline: true, className: CHIP_FOCUS })}>
              <input type="checkbox" name="genres" value={g} checked={genres.has(g)} onChange={() => toggleGenre(g)} className="sr-only" />
              {INDIE_GENRE_LABEL[g]}
            </label>
          ))}
        </FormChipRow>

        {/* 개발 단계: 등록 화면은 1단계 판에서 고르고(indie/register) 여기는 숨은 칸만 싣는다. 고치기 화면은 여기서 고른다 */}
        {outer ? (
          <input type="hidden" name="stage" value={outer.stage} />
        ) : (
          <FormChipRow label={M.stageLabel}>
            <StageChips name="stage" value={stage} onChange={setStage} label={M.stageLabel} />
          </FormChipRow>
        )}

        {/* 출시 예정은 아직 안 나온 게임에만 묻는다 — 출시한 게임에 "언제 나오나요" 는 군말이다. 숨길 때도 저장된 값은 실어 지우지 않는다 */}
        {currentStage === "released" ? (
          <input type="hidden" name="releaseNote" value={post?.releaseNote ?? ""} />
        ) : (
          <TextField name="releaseNote" label={M.releaseNoteLabel} placeholder={M.releaseNotePlaceholder} defaultValue={post?.releaseNote ?? ""} maxLength={INDIE_RELEASE_NOTE_MAX} wrapperClassName="sm:max-w-[50%]" />
        )}
      </FormStep>

      <FormStep n={2} title={M.stepIntro}>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="indie-body" className={LABEL}>
            {M.bodyLabel}
            <RequiredMark>{M.requiredMark}</RequiredMark>
          </label>
          <textarea
            id="indie-body"
            name="body"
            key={`body-${outer?.seedKey ?? 0}`}
            defaultValue={seed?.body ?? post?.body ?? ""}
            maxLength={INDIE_BODY_MAX}
            rows={5}
            required
            placeholder={M.bodyPlaceholder}
            className={TEXTAREA_CLASS}
          />
        </div>

        {!post && (
          <IndieImagePicker
            files={files}
            onChange={(next) => {
              setFiles(next);
              outer?.onCover(next[0] ?? null);
            }}
            disabled={sending !== null}
          />
        )}

        <TextField
          name="youtube"
          label={M.youtubeLabel}
          defaultValue={post?.youtubeId ? `https://youtu.be/${post.youtubeId}` : ""}
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="https://youtu.be/..."
        />
      </FormStep>

      <FormStep n={3} title={M.stepLinks}>
        <IndieLinkFields platforms={platforms} links={post?.links ?? []} seed={seed} seedKey={outer?.seedKey ?? 0} />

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
