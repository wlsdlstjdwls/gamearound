"use client";
// 플레이테스트 모집 열기 폼과 마감 단추(/indie/mine/[id]/playtest, 2026-10-27).
// 열리면 서버가 그린 화면으로 다시 그린다(router.refresh) — 열린 모집 판과 신청자 목록이 서버 몫이다.
// 고치기(2026-10-30): 같은 폼이 열린 모집 값을 채워 연다(PlaytestEdit). 마감일은 고치지 않는다(lib/indie/playtest 의 updatePlaytestSchema 주석).
// 마감은 누른 순간 "모집을 마감했어요" 로 바꾸고 실패하면 되돌린다(AGENTS 6장).
//
// 2026-12-03(사용자 "다음에 할 일 폼들도 내 게임 등록 화면처럼"): 폼 문법을 등록 폼(indie/post-form)에 맞췄다.
// - 필수 칸은 이름표 뒤 "필수"(RequiredMark), 이름표 줄 오른쪽에 글자 수. 모집 기간은 고르는 셀렉트 대신 칩 한 줄(indie/form-chip-row, choice-chips) —
//   셋뿐이라 한눈에 보이고 한 번에 누른다
// - 검증은 서버 액션과 같은 zod 스키마(lib/indie/playtest)로 보내기 전에 먼저 본다. 오류는 칸 아래 빨간 글(aria-describedby)이고,
//   한 번 보낸 뒤로는 고쳐 치는 동안 바로 다시 본다 — 고쳤는데 빨간 글이 남아 있으면 아직 틀린 줄 안다
// - 보내는 동안 단추가 돌며 무엇을 하는지 말하고(loadingLabel), 실패는 폼 위가 아니라 단추 바로 위 FormMessage 로 흔든다
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { closePlaytestAction, createPlaytestAction, updatePlaytestAction } from "@/app/(user)/indie/mine/[id]/playtest/actions";
import { ChoiceChips } from "@/components/indie/choice-chips";
import { Button } from "@/components/ui/button";
import { FIELD_LABEL_CLASS } from "@/components/ui/field-classes";
import { FormMessage } from "@/components/ui/form-message";
import { RequiredMark } from "@/components/ui/required-mark";
import { TEXTAREA_CLASS, TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast";
import { createPlaytestSchema, PLAYTEST_BODY_MAX, PLAYTEST_DAY_OPTIONS, PLAYTEST_SLOTS_MAX, PLAYTEST_TITLE_MAX, updatePlaytestSchema } from "@/lib/indie/playtest";
import { PLAYTEST_MESSAGES as M } from "@/lib/indie/playtest-messages";
import { cn } from "@/lib/cn";
import { askConfirm } from "@/components/ui/confirm-dialog";

/** 인원 칸의 처음 값 — 인디 첫 플레이테스트로 흔한 크기 */
const DEFAULT_SLOTS = 20;
/** 모집 기간 칩. 처음 값은 가운데 칸(폼의 useState) — 주말을 두 번 끼어 신청할 틈이 넉넉하다 */
const DAY_CHOICES = PLAYTEST_DAY_OPTIONS.map((d) => ({ value: String(d), label: M.daysOption(d) }));
const REQ = <RequiredMark>{M.requiredMark}</RequiredMark>;

type PlaytestEditValues = { id: string; title: string; body: string; slots: number };
type Errors = Partial<Record<"title" | "body" | "slots" | "days", string>>;

export function PlaytestCreateForm({ postId, edit, onDone }: { postId: string; edit?: PlaytestEditValues; onDone?: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [title, setTitle] = useState(edit?.title ?? "");
  const [body, setBody] = useState(edit?.body ?? "");
  const [slots, setSlots] = useState(String(edit?.slots ?? DEFAULT_SLOTS));
  const [days, setDays] = useState(String(PLAYTEST_DAY_OPTIONS[1]));
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [pending, start] = useTransition();

  /** 서버 액션과 같은 스키마로 본다. 칸마다 첫 오류 하나 */
  function check(next: { title: string; body: string; slots: string; days: string }): Errors {
    const r = edit
      ? updatePlaytestSchema.safeParse({ id: edit.id, title: next.title, body: next.body, slots: next.slots })
      : createPlaytestSchema.safeParse({ postId, ...next });
    const out: Errors = {};
    if (!r.success) for (const i of r.error.issues) out[String(i.path[0]) as keyof Errors] ??= i.message;
    return out;
  }
  /** 한 번 보낸 뒤로는 칸이 바뀔 때마다 다시 본다 */
  function update<K extends "title" | "body" | "slots" | "days">(key: K, value: string, set: (v: string) => void) {
    set(value);
    if (tried) setErrors(check({ title, body, slots, days, [key]: value }));
  }

  function submit() {
    setTried(true);
    setFailed(null);
    const found = check({ title, body, slots, days });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    start(async () => {
      const r = await (edit
        ? updatePlaytestAction({ id: edit.id, title, body, slots: Number(slots) })
        : createPlaytestAction({ postId, title, body, slots: Number(slots), days: Number(days) })
      ).catch(() => ({ ok: false as const, error: M.failed }));
      if (!r.ok) return setFailed(r.error);
      toast(edit ? M.saved : M.created);
      onDone?.();
      router.refresh();
    });
  }

  const bodyErrorId = "playtest-body-error";
  return (
    <form
      noValidate
      className="flex animate-rise flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <TextField
        label={M.title}
        labelMark={REQ}
        placeholder={M.titlePlaceholder}
        value={title}
        onChange={(e) => update("title", e.target.value, setTitle)}
        maxLength={PLAYTEST_TITLE_MAX}
        aside={M.count(title.length, PLAYTEST_TITLE_MAX)}
        error={errors.title}
      />
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="playtest-body" className={FIELD_LABEL_CLASS}>
            {M.body}
            {REQ}
          </label>
          <span className={cn("text-[11.5px] tabular-nums", body.length >= PLAYTEST_BODY_MAX ? "text-danger" : "text-dim")}>{M.count(body.length, PLAYTEST_BODY_MAX)}</span>
        </div>
        <textarea
          id="playtest-body"
          value={body}
          onChange={(e) => update("body", e.target.value, setBody)}
          maxLength={PLAYTEST_BODY_MAX}
          rows={6}
          placeholder={M.bodyPlaceholder}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? bodyErrorId : undefined}
          className={cn(TEXTAREA_CLASS, errors.body && "animate-shake shadow-[0_0_0_1px_var(--danger)]")}
        />
        {errors.body && (
          <p id={bodyErrorId} role="alert" className="animate-rise text-[12.5px] text-danger">
            {errors.body}
          </p>
        )}
      </div>
      {/* 인원과 기간을 한 줄에 나란히, 이름표는 둘 다 위(2026-12-03 사용자 "모집 인원, 모집 기간 필드 이상함, 숫자 필드라 위아래 단추가 있다").
          인원은 type="number" 를 걷고 숫자 자판(inputMode)만 여는 글자 칸이다 — 위아래 단추가 서고 휠에 값이 굴러갔다.
          숫자 아닌 글자는 치는 순간 걸러 내고 뒤에 "명" 을 붙인다. 기간은 옆 이름표 줄(FormChipRow)이라 혼자 다른 모양이었다 */}
      <div className="grid gap-5 sm:grid-cols-2 sm:items-start sm:gap-x-6">
        <TextField
          label={M.slots}
          labelMark={REQ}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={slots}
          onChange={(e) => update("slots", e.target.value.replace(/\D/g, ""), setSlots)}
          aside={M.slotsAside(PLAYTEST_SLOTS_MAX)}
          trailing={<span className="pr-2 text-[14px] font-semibold text-mut">{M.slotsUnit}</span>}
          error={errors.slots}
        />
        {!edit && (
          <div role="group" aria-labelledby="playtest-days-label" className="flex min-w-0 flex-col gap-1.5">
            <span id="playtest-days-label" className={FIELD_LABEL_CLASS}>
              {M.days}
              {REQ}
            </span>
            <ChoiceChips name="days" label={M.days} value={days} options={DAY_CHOICES} onChange={(v) => update("days", v, setDays)} />
          </div>
        )}
      </div>
      {failed && (
        <FormMessage tone="error" replayKey={failed}>
          {failed}
        </FormMessage>
      )}
      {edit ? (
        <div className="flex gap-2">
          <Button type="submit" loading={pending} loadingLabel={M.saving}>
            {M.save}
          </Button>
          {onDone && (
            <Button type="button" variant="secondary" onClick={onDone} disabled={pending}>
              {M.cancel}
            </Button>
          )}
        </div>
      ) : (
        <Button type="submit" size="lg" fullWidth loading={pending} loadingLabel={M.creating}>
          {M.create}
        </Button>
      )}
    </form>
  );
}

/** 열린 모집의 "모집 내용 수정" — 누르면 그 자리에 채운 폼을 편다 */
export function PlaytestEdit({ postId, playtest }: { postId: string; playtest: PlaytestEditValues }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <Button size="sm" variant="secondary" className="self-start" onClick={() => setOpen(true)}>
        {M.edit}
      </Button>
    );
  return <PlaytestCreateForm postId={postId} edit={playtest} onDone={() => setOpen(false)} />;
}

export function PlaytestCloseButton({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [done, setDone] = useState(false);
  const [, start] = useTransition();
  if (done) return <span className="text-[12.5px] text-dim">{M.closed}</span>;
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async () => {
        if (!(await askConfirm(M.closeConfirm))) return;
        setDone(true);
        start(async () => {
          const r = await closePlaytestAction(id).catch(() => ({ ok: false as const, error: M.failed }));
          if (!r.ok) {
            setDone(false);
            return toast(r.error);
          }
          router.refresh();
        });
      }}
    >
      {M.close}
    </Button>
  );
}
