'use client';

import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';

import type { AuthFormState } from '@/lib/auth/actions';
import { signInAction } from '@/lib/auth/actions';

const INITIAL_STATE: AuthFormState = {};

export function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') ?? '';
  const prefillEmail = searchParams.get('email') ?? '';

  const [state, formAction] = useActionState(signInAction, INITIAL_STATE);

  return (
    <form action={formAction} className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded border border-gray-200 p-6">
      <h1 className="text-xl font-semibold">로그인</h1>
      {state.error ? <p className="rounded bg-red-100 p-2 text-sm text-red-700">{state.error}</p> : null}
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <label className="flex flex-col gap-1 text-sm">
        <span>이메일</span>
        <input
          defaultValue={prefillEmail}
          name="email"
          type="email"
          required
          className="rounded border border-gray-300 px-3 py-2"
          placeholder="you@example.com"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span>비밀번호</span>
        <input
          name="password"
          type="password"
          required
          className="rounded border border-gray-300 px-3 py-2"
          placeholder="••••••••"
        />
      </label>
      <button
        type="submit"
        className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800"
      >
        로그인
      </button>
      <p className="text-sm text-gray-600">
        계정이 없나요? <a href="/sign-up" className="underline">회원가입</a>
      </p>
      <p className="text-sm text-gray-600">
        비밀번호를 잊으셨나요? <a href="/reset-password" className="underline">재설정</a>
      </p>
    </form>
  );
}
