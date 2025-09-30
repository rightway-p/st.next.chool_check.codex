'use client';

import { useActionState } from 'react';
import { useSearchParams } from 'next/navigation';

import type { AuthFormState } from '@/lib/auth/actions';
import { signUpAction } from '@/lib/auth/actions';

const INITIAL_STATE: AuthFormState = {};

export function SignUpForm() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') ?? '/';
  const [state, formAction] = useActionState(signUpAction, INITIAL_STATE);

  return (
    <form action={formAction} className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded border border-gray-200 p-6">
      <h1 className="text-xl font-semibold">회원가입</h1>
      {state.error ? <p className="rounded bg-red-100 p-2 text-sm text-red-700">{state.error}</p> : null}
      {state.success ? <p className="rounded bg-green-100 p-2 text-sm text-green-700">{state.success}</p> : null}
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <label className="flex flex-col gap-1 text-sm">
        <span>이름 (선택)</span>
        <input
          name="displayName"
          type="text"
          className="rounded border border-gray-300 px-3 py-2"
          placeholder="홍길동"
        />
      </label>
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
      <label className="flex flex-col gap-1 text-sm">
        <span>비밀번호</span>
        <input
          name="password"
          type="password"
          required
          className="rounded border border-gray-300 px-3 py-2"
          placeholder="비밀번호 (10자 이상)"
        />
      </label>
      <button
        type="submit"
        className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800"
      >
        가입하기
      </button>
      <p className="text-sm text-gray-600">
        이미 계정이 있나요? <a href="/login" className="underline">로그인</a>
      </p>
    </form>
  );
}
