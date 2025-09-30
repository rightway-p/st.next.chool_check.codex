import type { Metadata } from 'next';
import { Suspense } from 'react';

import { UpdatePasswordForm } from './update-password-form';

export const metadata: Metadata = {
  title: '새 비밀번호 설정 | 출석체크 시스템',
};

export default function UpdatePasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <Suspense fallback={<div className="text-sm text-gray-600">인증 정보를 확인하는 중입니다...</div>}>
        <UpdatePasswordForm />
      </Suspense>
    </main>
  );
}
