import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: '로그인 | 출석체크 시스템',
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <Suspense fallback={<div className="text-sm text-gray-600">로그인 화면을 불러오는 중...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
