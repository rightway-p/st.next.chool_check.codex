'use server';

import { redirect } from 'next/navigation';

import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AuthFormState = {
  error?: string;
  success?: string;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function resolveRedirectPath(input: string | null | undefined) {
  if (!input) {
    return '/';
  }

  if (input.startsWith('http://') || input.startsWith('https://')) {
    return '/';
  }

  try {
    const url = new URL(input, 'http://localhost');
    if (url.origin === 'http://localhost' && url.pathname.startsWith('/')) {
      return url.pathname + (url.search || '');
    }
  } catch (error) {
    // ignore invalid URL
  }

  return '/';
}

function getEmailRedirectPath(kind: 'signup' | 'reset') {
  const envKey = kind === 'signup' ? 'SUPABASE_EMAIL_CONFIRM_REDIRECT' : 'SUPABASE_PASSWORD_RESET_REDIRECT';
  const fallback = process.env.NEXT_PUBLIC_SITE_URL
    ? `${process.env.NEXT_PUBLIC_SITE_URL}${kind === 'reset' ? '/update-password' : ''}`
    : undefined;

  return process.env[envKey] || fallback;
}

export async function signInAction(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = getString(formData, 'email');
  const password = getString(formData, 'password');
  const redirectTo = resolveRedirectPath(formData.get('redirectTo') as string | null | undefined);

  if (!email || !password) {
    return { error: '이메일과 비밀번호를 모두 입력해주세요.' };
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect(redirectTo);
}

export async function signUpAction(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = getString(formData, 'email');
  const password = getString(formData, 'password');
  const displayName = getString(formData, 'displayName');
  const redirectTo = resolveRedirectPath(formData.get('redirectTo') as string | null | undefined);

  if (!email || !password) {
    return { error: '이메일과 비밀번호를 모두 입력해주세요.' };
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName || email,
      },
      emailRedirectTo: getEmailRedirectPath('signup'),
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect(redirectTo);
  }

  return {
    success: '가입 요청이 접수되었습니다. 이메일로 전송된 확인 링크를 확인해주세요.',
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = createSupabaseServerClient();
  await supabase.auth.signOut({ scope: 'global' });
  redirect('/login');
}

export async function requestPasswordResetAction(
  _: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = getString(formData, 'email');

  if (!email) {
    return { error: '비밀번호 재설정을 위해 이메일을 입력해주세요.' };
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: getEmailRedirectPath('reset'),
  });

  if (error) {
    return { error: error.message };
  }

  return { success: '비밀번호 재설정 링크를 이메일로 보냈습니다.' };
}

export async function updatePasswordAction(
  _: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const password = getString(formData, 'password');
  const confirm = getString(formData, 'confirmPassword');

  if (!password || !confirm) {
    return { error: '새 비밀번호와 확인 비밀번호를 입력해주세요.' };
  }

  if (password !== confirm) {
    return { error: '입력한 비밀번호가 일치하지 않습니다.' };
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message };
  }

  redirect('/login?message=password-updated');
}
