import type { Metadata } from 'next';
import { Suspense } from 'react';

import { SignUpForm } from './sign-up-form';

export const metadata: Metadata = {
  title: '회원가입 | 출석체크 시스템',
};

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <Suspense fallback={<div className="text-sm text-gray-600">회원가입 화면을 불러오는 중...</div>}>
        <SignUpForm />
      </Suspense>
    </main>
  );
}
