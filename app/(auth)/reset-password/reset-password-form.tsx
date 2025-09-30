'use client';

import { useActionState } from 'react';

import type { AuthFormState } from '@/lib/auth/actions';
import { requestPasswordResetAction } from '@/lib/auth/actions';

const INITIAL_STATE: AuthFormState = {};

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordResetAction, INITIAL_STATE);

  return (
    <form action={formAction} className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded border border-gray-200 p-6">
      <h1 className="text-xl font-semibold">비밀번호 재설정</h1>
      <p className="text-sm text-gray-600">
        등록된 이메일 주소를 입력하면 재설정 링크를 보내드립니다.
      </p>
      {state.error ? <p className="rounded bg-red-100 p-2 text-sm text-red-700">{state.error}</p> : null}
      {state.success ? <p className="rounded bg-green-100 p-2 text-sm text-green-700">{state.success}</p> : null}
      <label className="flex flex-col gap-1 text-sm">
        <span>이메일</span>
        <input
          name="email"
          type="email"
          required
          className="rounded border border-gray-300 px-3 py-2"
          placeholder="you@example.com"
        />
      </label>
      <button
        type="submit"
        className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800"
      >
        링크 보내기
      </button>
      <p className="text-sm text-gray-600">
        로그인 화면으로 돌아가기 <a href="/login" className="underline">로그인</a>
      </p>
    </form>
  );
}
