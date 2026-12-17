"use client";
import Link from "next/link";
import { useActionState, useRef } from "react";
import { adminSignInAction, signInAction } from "@/app/(auth)/actions";
import { AUTH_MESSAGES as M } from "@/lib/auth/messages";
import { signInInputFromForm, signInSchema } from "@/lib/auth/schemas";
import { markAdminGreeting } from "@/lib/admin/greeting";
import { stagger } from "@/lib/motion";
import { ROUTES } from "@/lib/routes";
import { focusNextOnEnter, useAuthForm } from "@/components/auth/use-auth-form";
import { GreetIntro } from "@/components/admin/greet-frame";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";

/**
 * 회원 로그인과 관리자 로그인(`admin`)이 같은 폼을 쓴다 — 칸, 검증, 제출 흐름이 같고 다른 것은 액션과 곁 링크뿐이다.
 * 관리자 쪽은 가입, 비밀번호 찾기 링크를 걷는다. 관리자 계정은 가입으로 생기지 않고, 재설정은 회원 로그인 화면에서 한다
 */
export function SignInForm({ next, admin = false }: { next: string; admin?: boolean }) {
  const [state, formAction, pending] = useActionState(admin ? adminSignInAction : signInAction, null);
  const { formRef, formError, errorSerial, fieldProps, onSubmit, navigating } = useAuthForm({
    schema: signInSchema,
    toInput: signInInputFromForm,
    serverState: state,
    submit: formAction,
    beforeNavigate: admin ? markAdminGreeting : undefined,
  });
  const passwordRef = useRef<HTMLInputElement>(null);
  const busy = pending || navigating;

  // <form> 에 action 을 걸지 않는다 — 걸면 React 19 가 제출 때마다 form.reset() 을 불러
  // 실패한 폼의 칸이 전부 비워진다. 액션은 useAuthForm 의 onSubmit 이 직접 태운다(근거는 그 주석에)
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-4">
      {/* 관리자 로그인이 성공하면 문서를 새로 열기 전에 진입 인사의 첫 장면을 덮는다 — 새 문서의 인사 화면과 한 장면으로 이어진다(admin/greet-frame) */}
      {admin && navigating && <GreetIntro />}
      <input type="hidden" name="next" value={next} />

      {/* 보내는 동안 칸은 readOnly 로 잠근다. disabled 는 잠긴 칸 모양(회색 면, 테두리 없음)으로 바뀌어 누르는 순간 칸 테두리가
          사라져 보였다(2026-12-17 사용자 "로그인 누르면 필드 테두리가 사라지거나 이상해진다"). 입력은 똑같이 막힌다 */}
      <div className="reveal" style={stagger(1)}>
        <TextField
          label="이메일"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          autoCapitalize="none"
          inputMode="email"
          autoFocus
          readOnly={busy}
          onKeyDown={(e) => focusNextOnEnter(e, passwordRef)}
          {...fieldProps("email")}
        />
      </div>

      <div className="reveal" style={stagger(2)}>
        <PasswordField ref={passwordRef} label="비밀번호" placeholder="비밀번호" autoComplete="current-password" readOnly={busy} {...fieldProps("password")} />
        {/* 칸 바로 밑, 오른쪽 — 비밀번호를 못 떠올린 사람의 눈이 머무는 자리다. 줄 높이를 44px 로 맞춰 터치 타깃을 지킨다 */}
        {!admin && (
          <div className="flex justify-end">
            <Link href={ROUTES.forgotPassword} className="inline-flex h-11 items-center text-[13px] text-mut underline underline-offset-4 hover:text-ink">
              {M.forgotLink}
            </Link>
          </div>
        )}
      </div>

      {/* 오류는 로그인 단추 바로 위 — 다시 누를 자리에서 읽힌다(2026-12-17 로그인 팝업 시안 1). 맨 위에 두면 칸 이름표와 섞였다 */}
      {formError && (
        <div className="reveal" style={stagger(0)}>
          <FormMessage tone="error" replayKey={errorSerial}>
            {formError}
          </FormMessage>
        </div>
      )}

      <div className="reveal pt-1" style={stagger(3)}>
        <Button type="submit" size="lg" fullWidth loading={busy} loadingLabel={M.pending}>
          {M.signInCta}
        </Button>
      </div>

      {!admin && (
        <p className="reveal text-center text-sm text-mut" style={stagger(4)}>
          {M.noAccount}{" "}
          <Link href={next === ROUTES.home ? ROUTES.signUp : `${ROUTES.signUp}?next=${encodeURIComponent(next)}`} className="font-bold text-ink underline underline-offset-4">
            {M.signUpCta}
          </Link>
        </p>
      )}
    </form>
  );
}
