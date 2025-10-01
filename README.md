This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Supabase setup

1. Duplicate `.env.example` to `.env.local` and provide `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` values.
2. Install the Supabase CLI and run migrations:

```bash
supabase db reset --use-migrations
```

The SQL schema lives under `supabase/migrations` and mirrors the attendance data design (users, sessions, logs, materialized view, and RLS policies).

## Auth flows

- 개발 서버 실행: `npm run dev`
- 이메일/비밀번호 로그인: `/login`
- 회원가입: `/sign-up` (이메일 확인 링크는 `SUPABASE_EMAIL_CONFIRM_REDIRECT` 또는 `NEXT_PUBLIC_SITE_URL` 기준으로 전송)
- 로그아웃: 홈 화면의 `로그아웃` 버튼
- 비밀번호 재설정: `/reset-password`에서 이메일 입력 → Supabase에서 전송한 링크를 통해 `/update-password`에서 새 비밀번호 설정

비밀번호 재설정과 이메일 인증 링크는 Supabase Dashboard에서 설정된 메일 템플릿을 사용하며, 반환 경로는 `.env.local`의 `SUPABASE_*` 변수로 제어합니다.

## Attendance API

- 현재 상태 조회: `GET /api/attendance/status`
- 출근 등록: `POST /api/attendance/clock-in`
- 퇴근 처리: `POST /api/attendance/clock-out`

상세 검증 로직과 중복 처리 전략은 `docs/attendance-api.md` 참고.

## Dashboard UI

- 홈 화면에서 실시간 근무 상태 및 Ripple 애니메이션 CTA 제공
- 출퇴근 요청 시 토스트 알림과 버튼 로더로 진행 상황 표시
- 오늘 출퇴근 기록 카드에서 누적 근무 시간 확인

## Admin dashboard

- 관리자 전용 경로: `/dashboard` (미들웨어에서 role `admin` 검증 후 접근 허용)
- 기간(7/30/90일 및 수동 지정), 사용자, 상태별 필터와 누적 시간 카드 제공
- 주차별/월별 근무 시간을 막대 차트로 가시화
- 세션 상세 모달에서 퇴근 시각/비고를 수동 정정하고 완료 상태로 전환 가능
- 슈퍼 관리자는 사용자 목록에서 역할(구성원/관리자/슈퍼 관리자) 변경 및 계정 삭제 가능

## Quality & CI

- Lint: `npm run lint`
- Unit/route tests: `npm run test`
- Playwright smoke test: `npm run test:e2e`
- GitHub Actions (`.github/workflows/ci.yml`) runs lint → tests → build → E2E for every push/PR on Node.js 20.
- 자세한 보증 전략은 `docs/quality-assurance.md`와 운영 가이드는 `docs/operations.md` 참고.
