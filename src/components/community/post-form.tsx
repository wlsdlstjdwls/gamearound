"use client";
// 글쓰기(기획서 v2.0 S-14, 6.4). 전체 페이지 방식이고, 카테고리를 바꾸면 위 칸만 바뀌고 제목, 본문은 그대로 남는다.
//   리뷰: 관련 게임, 스포 여부 필수 | 공략: 관련 게임 필수 | 홍보: 홍보 유형 필수, 관련 게임, 링크 선택
//   개발일지, 질문: 내 인디 게임이 있으면 "어느 게임의 글인가요" 선택(2026-10-29). 없으면 추가 칸 없음.
// 검증은 서버와 같은 zod 스키마(lib/community/schemas)로 먼저 보고, 오류는 칸 아래 빨간 글로 붙인다(aria-describedby).
//
// 모양(10-28 검수 "글 작성 폼이 넘 구리다"): 판 둘(성격, 내용)로 갈랐다가 2026-12-03 판 하나로 합쳤다(아래 JSX 주석). 고르는 칸은 칩 줄이 아니라 한 덩어리 세그먼트다 — 칩이 흩어져 서면
// "여럿 고르기" 로 읽힌다. 등록, 취소는 화면 아래에 붙는 띠에 둔다 — 긴 글을 쓰다 맨 아래까지 내려가지 않게.
// 본문은 HTML 에디터(rich-editor)다. 첨부파일은 본문 끝에 묶음으로 붙여 보낸다(components/community/post-media).
//
// 2026-12-03(사용자 "내 게임 관리 다음에 할 일 폼들도 내 게임 등록 화면처럼, 이벤트들도"): 등록 폼과 손놀림을 맞췄다.
//   한 번 보낸 뒤로는 고쳐 치는 동안 같은 스키마로 바로 다시 본다 — 고쳤는데 빨간 글이 남으면
//   아직 틀린 줄 안다. 서버가 돌려준 칸 오류는 다음 보내기 전까지 둔다. 첨부 칸은 끌어다 놓기를 받는다(post-attachments).
//   판마다 등장 순번(enter-item)을 주지 않는다 — 판마다 쌓임 맥락이 생겨 위 판의 펼침(관련 게임 찾기, 게임 고르기)이 아래 판 밑에 깔린다(globals.css 의 more-toggle 주석).
//
// 고치기(2026-10-30): edit 를 주면 같은 폼이 저장된 값을 채워 열고 updatePostAction 으로 저장한다. 카테고리는 같은 갈래 안에서만 바뀐다(서비스가 막는다).
//
// 고른 카테고리를 주소(?category=)에도 싣는다 — 하위 메뉴 띠와 경로 줄이 주소로 소속을 읽어서(lib/nav 의 aliasQueries),
// 칩만 바꾸고 주소를 두면 "공략" 을 쓰는데 띠는 "리뷰" 를 켠다. 화면을 다시 받지 않게 history.replaceState 로 바꾼다.
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPostAction, updatePostAction } from "@/app/(public)/board/actions";
import { GamePicker, type PickedGame } from "@/components/community/game-picker";
import { PostAttachments } from "@/components/community/post-attachments";
import { attachmentsHtml, type UploadedFile } from "@/components/community/post-media";
import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/ui/page";
import { RequiredMark } from "@/components/ui/required-mark";
import { FormSelect } from "@/components/ui/select";
import { Spinner } from "@/components/ui/loader";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { CATEGORY_LABEL, CATEGORY_LIST_PATH, isLoungeCategory, POST_BODY_MAX, POST_TITLE_MAX, PROMO_TYPES, PROMO_TYPE_LABEL, requiresGame, takesGame, writePath } from "@/lib/community/constants";
import { COMMUNITY_MESSAGES as M, POST_EDIT_MESSAGES as EM } from "@/lib/community/messages";
import { postInputSchema } from "@/lib/community/schemas";
import { canGoBack } from "@/lib/nav-history";
import type { PostCategory } from "@/server/db/schema";

// 에디터(tiptap)는 글쓰기에서만 쓰는 큰 덩어리라 따로 받는다. 서버 렌더는 하지 않는다(브라우저 선택 영역에 기대는 부품)
const RichEditor = dynamic(() => import("@/components/community/rich-editor").then((m) => m.RichEditor), {
  ssr: false,
  // 에디터 자리 높이를 지키며 동그라미만 둔다(components/ui/loader) — 칸 하나 크기라 문구는 없다
  loading: () => (
    <div aria-busy="true" className="flex h-[380px] w-full items-center justify-center rounded-xl bg-surface-2">
      <Spinner />
    </div>
  ),
});

type Errors = Partial<Record<"category" | "title" | "body" | "spoiler" | "promoType" | "link" | "gameSlug" | "indieSlug" | "form", string>>;

/** 라운지 글을 묶을 수 있는 내 인디 게임 하나 */
export type IndieChoice = { slug: string; title: string };

/** 고치기 화면이 채워 여는 값(app/(user)/board/mine/[id]/edit). 본문과 첨부는 splitPostBody 로 갈라 온다 */
export type PostEditValues = { id: string; title: string; html: string; files: UploadedFile[]; spoiler: "" | "yes" | "no"; promoType: string; link: string; game: PickedGame | null };

/** 하나만 고르는 칸 — 라디오를 세그먼트 한 덩어리로. 칸 이름과 오류를 fieldset 이 묶는다. hint 는 고르기 전에 읽을 안내 한 줄 */
function Segmented({ name, legend, value, options, onChange, error, hint, required = false }: { name: string; legend: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; error?: string; hint?: string; required?: boolean }) {
  const errId = `${name}-error`;
  const hintId = `${name}-hint`;
  const describedBy = [hint ? hintId : null, error ? errId : null].filter(Boolean).join(" ") || undefined;
  return (
    <fieldset aria-describedby={describedBy} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1.5 text-[12.5px] font-medium text-mut">
        {legend}
        {required && <RequiredMark>{M.requiredMark}</RequiredMark>}
      </legend>
      <div className={cn("flex w-full gap-1 rounded-xl bg-surface-2 p-1 sm:w-fit", error && "shadow-[0_0_0_1px_var(--danger)]")}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "press flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-[9px] px-4 text-[14px] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-acc sm:flex-none",
              value === o.value ? "bg-surface text-ink shadow-[var(--elev-1)]" : "text-mut hover:text-ink",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <span className="truncate">{o.label}</span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="text-[12.5px] text-dim">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="text-[12.5px] text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function PostForm({ categories, initial, indieChoices = [], initialIndie = "", edit }: { categories: readonly PostCategory[]; initial: PostCategory; indieChoices?: IndieChoice[]; initialIndie?: string; edit?: PostEditValues }) {
  const router = useRouter();
  const toast = useToast();
  const [category, setCategory] = useState<PostCategory>(initial);
  const [title, setTitle] = useState(edit?.title ?? "");
  const [html, setHtml] = useState(edit?.html ?? "");
  const [textLength, setTextLength] = useState(0);
  const [files, setFiles] = useState<UploadedFile[]>(edit?.files ?? []);
  const [busy, setBusy] = useState({ editor: false, files: false });
  const [spoiler, setSpoiler] = useState<string>(edit?.spoiler ?? "");
  const [promoType, setPromoType] = useState(edit?.promoType ?? "");
  const [link, setLink] = useState(edit?.link ?? "");
  const [game, setGame] = useState<PickedGame | null>(edit?.game ?? null);
  // 주소로 넘어온 slug 가 내 게임 목록에 없으면 비운다(남의 게임 상세에서 온 손질 주소)
  const [indie, setIndie] = useState(indieChoices.some((c) => c.slug === initialIndie) ? initialIndie : "");
  const takesIndie = isLoungeCategory(category) && indieChoices.length > 0;
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [pending, start] = useTransition();
  const uploading = busy.editor || busy.files;
  // 첨부 칸이 쥐여 주는 받기 함수 — 본문 에디터에 놓인 그림 아닌 파일을 첨부로 보낸다(post-attachments 머리 주석)
  const attachRef = useRef<((files: File[]) => void) | null>(null);

  useEffect(() => {
    // 고치기 화면은 제 주소(글 id)를 지킨다 — 글쓰기 주소로 바꾸면 새로고침이 새 글쓰기로 연다
    if (edit) return;
    const target = writePath(category);
    if (`${window.location.pathname}${window.location.search}` !== target) window.history.replaceState(null, "", target);
  }, [category, edit]);

  const cancel = () => {
    if (canGoBack()) router.back();
    else router.push(CATEGORY_LIST_PATH[category]);
  };

  // 관련 게임 칸이 없는 카테고리(라운지)로 바꿨으면 골라 둔 게임은 싣지 않는다 — 서버도 버리지만 검증 오류가 엉뚱한 칸에 서지 않게
  const buildInput = () => ({ category, title, body: html + attachmentsHtml(files), spoiler, promoType, link, gameSlug: takesGame(category) ? (game?.slug ?? "") : "", indieSlug: takesIndie ? indie : "" });
  const localErrors = (): Errors => {
    const r = postInputSchema.safeParse(buildInput());
    const next: Errors = {};
    if (!r.success) for (const i of r.error.issues) next[String(i.path[0]) as keyof Errors] ??= i.message;
    return next;
  };
  // 한 번 보낸 뒤로는 그릴 때마다 다시 본다(머리 주석). 서버 오류가 먼저, 고쳐 치는 칸의 지금 상태가 그 위를 덮는다
  const errors: Errors = tried ? { ...serverErrors, ...localErrors() } : serverErrors;

  const submit = () => {
    if (uploading) return toast(M.waitUpload);
    setTried(true);
    setServerErrors({});
    if (Object.keys(localErrors()).length > 0) return;
    const input = buildInput();
    start(async () => {
      const r = edit ? await updatePostAction(edit.id, input) : await createPostAction(input);
      if (r?.ok) {
        toast(edit ? EM.saved : M.posted);
        router.push(r.redirectTo);
        return;
      }
      setServerErrors(r && !r.ok ? { ...(r.fieldErrors ?? {}), form: r.error } : { form: M.failed });
    });
  };

  return (
    <>
      {/* 새 글은 고른 종류를 따라 바뀌는 제목을 폼이 직접 세운다(고치기 화면은 post-edit-page 가 "글 수정" 을 세운다).
          페이지가 서버에서 세우면 종류 칸을 바꿔도 제목이 그대로라 "개발일지 쓰기" 아래에서 질문을 쓰게 된다 */}
      {!edit && <PageHead title={M.writeHeading(CATEGORY_LABEL[category])} />}
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex flex-col gap-4"
    >
      {/* 판 하나에 중요한 차례대로 — 제목, 글 종류와 게임, 본문, 첨부(2026-12-03 사용자 "제목, 내용이 더 중요한데 너무 밑에 있다,
          게임 선택이 동떨어져 나온다"). 성격 판, 내용 판 둘로 가르던 때는 제목이 화면 중간에서야 섰고,
          게임 고르기는 위 판 맨 아래에 혼자 떠 있었다. 이제 종류와 게임은 제목 바로 아래 한 줄에 나란히 선다 */}
      <section className="flex flex-col gap-5 rounded-[var(--radius-panel)] bg-surface p-5 shadow-hair sm:p-7">
        <TextField
          label={M.titleLabel}
          labelMark={<RequiredMark>{M.requiredMark}</RequiredMark>}
          placeholder={M.titlePlaceholder}
          value={title}
          maxLength={POST_TITLE_MAX}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          aside={`${title.length}/${POST_TITLE_MAX}`}
        />
        <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:gap-x-6">
          <Segmented name="category" legend={M.category} value={category} options={categories.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))} onChange={(v) => setCategory(v as PostCategory)} error={errors.category} />
          {takesIndie && (
            <div className="flex min-w-0 flex-col gap-1.5">
              <FormSelect
                name="indieSlug"
                label={M.indieLabel}
                size="md"
                className="w-full"
                value={indie}
                onChange={setIndie}
                options={[{ value: "", label: M.indieNone }, ...indieChoices.map((c) => ({ value: c.slug, label: c.title }))]}
              />
              {errors.indieSlug && (
                <p role="alert" className="text-[12.5px] text-danger">
                  {errors.indieSlug}
                </p>
              )}
            </div>
          )}
          {takesGame(category) && <GamePicker required={requiresGame(category)} value={game} onChange={setGame} error={errors.gameSlug} />}
        </div>
        {category === "review" && (
          <Segmented
            name="spoiler"
            legend={M.spoilerLabel}
            value={spoiler}
            options={[
              { value: "no", label: M.spoilerOff },
              { value: "yes", label: M.spoilerOn },
            ]}
            onChange={setSpoiler}
            error={errors.spoiler}
            hint={M.spoilerHint}
            required
          />
        )}
        {category === "promo" && (
          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-x-6">
            <Segmented name="promoType" legend={M.promoTypeLabel} value={promoType} options={PROMO_TYPES.map((t) => ({ value: t, label: PROMO_TYPE_LABEL[t] }))} onChange={setPromoType} error={errors.promoType} required />
            <TextField label={M.linkLabel} type="url" inputMode="url" placeholder="https://" value={link} onChange={(e) => setLink(e.target.value)} error={errors.link} />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="post-body" className="text-[12.5px] font-medium text-mut">
              {M.bodyLabel}
              <RequiredMark>{M.requiredMark}</RequiredMark>
            </label>
            <span className={cn("text-[11.5px] tabular-nums", textLength > POST_BODY_MAX ? "text-danger" : "text-dim")}>{M.bodyCount(textLength, POST_BODY_MAX)}</span>
          </div>
          <RichEditor
            id="post-body"
            invalid={Boolean(errors.body)}
            describedBy={errors.body ? "post-body-error" : undefined}
            onChange={(h, n) => {
              setHtml(h);
              setTextLength(n);
            }}
            onBusyChange={(b) => setBusy((cur) => ({ ...cur, editor: b }))}
            onError={toast}
            initialHtml={edit?.html}
            onOtherFiles={(f) => attachRef.current?.(f)}
          />
          {errors.body && (
            <p id="post-body-error" role="alert" className="text-[12.5px] text-danger">
              {errors.body}
            </p>
          )}
        </div>
        <PostAttachments files={files} onChange={setFiles} onBusyChange={(b) => setBusy((cur) => ({ ...cur, files: b }))} onError={toast} pickRef={attachRef} />
      </section>

      {errors.form && (
        <p role="alert" className="text-[13px] text-danger">
          {errors.form}
        </p>
      )}
      {/* 아래 띠 — 긴 글을 쓰는 동안 늘 손 닿는 자리. 아래 탭바가 서는 폭(650 이하, globals.css)에서는 그 위에 선다 */}
      <div className="sticky bottom-3 z-[3] max-[650px]:bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+12px)] flex items-center justify-end gap-2 rounded-[var(--radius-panel)] bg-surface/90 p-3 shadow-[var(--elev-2)] backdrop-blur-[var(--header-blur)]">
        {uploading && <span className="mr-auto pl-2 text-[12.5px] text-mut">{M.uploading}</span>}
        <Button type="button" variant="secondary" size="lg" onClick={cancel} disabled={pending}>
          {M.cancel}
        </Button>
        <Button type="submit" size="lg" loading={pending} disabled={uploading} className="min-w-[140px]">
          {edit ? EM.save : M.submit}
        </Button>
      </div>
    </form>
    </>
  );
}
