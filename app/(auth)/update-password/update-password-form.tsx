'use client';

import { useActionState, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import type { AuthFormState } from '@/lib/auth/actions';
import { updatePasswordAction } from '@/lib/auth/actions';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

const INITIAL_STATE: AuthFormState = {};

export function UpdatePasswordForm() {
  const searchParams = useSearchParams();
  const [state, formAction] = useActionState(updatePasswordAction, INITIAL_STATE);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [statusMessage, setStatusMessage] = useState<string>('인증 정보를 확인하는 중입니다...');

  const code = searchParams.get('code');

  useEffect(() => {
    if (!code) {
      setStatus('error');
      setStatusMessage('잘못된 접근입니다. 이메일 링크를 다시 확인해주세요.');
      return;
    }

    const supabase = getSupabaseBrowserClient();

    supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => {
        if (error) {
          setStatus('error');
          setStatusMessage(error.message);
          return;
        }

        setStatus('ready');
        setStatusMessage('새 비밀번호를 설정해주세요.');
      })
      .catch((error) => {
        setStatus('error');
        setStatusMessage(error.message);
      });
  }, [code]);

  const disabled = status !== 'ready';

  return (
    <form action={formAction} className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded border border-gray-200 p-6">
      <h1 className="text-xl font-semibold">새 비밀번호 설정</h1>
      <p className="text-sm text-gray-600">{statusMessage}</p>
      {state.error ? <p className="rounded bg-red-100 p-2 text-sm text-red-700">{state.error}</p> : null}
      <fieldset className="flex flex-col gap-3" disabled={disabled}>
        <label className="flex flex-col gap-1 text-sm">
          <span>새 비밀번호</span>
          <input
            name="password"
            type="password"
            required
            className="rounded border border-gray-300 px-3 py-2"
            placeholder="새 비밀번호"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>비밀번호 확인</span>
          <input
            name="confirmPassword"
            type="password"
            required
            className="rounded border border-gray-300 px-3 py-2"
            placeholder="비밀번호 확인"
          />
        </label>
      </fieldset>
      <button
        type="submit"
        className="rounded bg-black px-4 py-2 font-medium text-white hover:bg-gray-800"
        disabled={disabled}
      >
        변경하기
      </button>
    </form>
  );
}
