# Password reset flow

1. 사용자가 `/reset-password`에서 이메일을 제출하면 서버 액션이 `supabase.auth.resetPasswordForEmail`을 호출합니다.
   - 리다이렉트 경로는 `.env.local`의 `SUPABASE_PASSWORD_RESET_REDIRECT` 또는 `NEXT_PUBLIC_SITE_URL + /update-password` 기본값을 사용합니다.
2. 메일의 링크를 클릭하면 Supabase가 `?code=...` 쿼리스트링과 함께 프로젝트로 리다이렉트합니다.
3. `/update-password` 페이지는 클라이언트에서 `supabase.auth.exchangeCodeForSession(code)`를 실행하여 세션을 복원합니다.
4. 폼 제출 시 서버 액션이 `supabase.auth.updateUser`로 새 비밀번호를 저장하고 `/login?message=password-updated`로 리다이렉트합니다.

운영 환경에서는 Supabase Auth 설정에서 `Site URL`을 `NEXT_PUBLIC_SITE_URL`과 맞추고, 메일 템플릿에서 사용자에게 링크가 안내되도록 구성하세요.
