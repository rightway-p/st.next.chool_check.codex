# Quality assurance

## Test matrix

| Layer | Tooling | Command | Notes |
| ----- | ------- | ------- | ----- |
| Unit | Vitest | `npm run test` | Mocks Supabase server client to cover `lib/attendance/*` helpers. |
| Route handlers | Vitest | `npm run test` | Imports route files directly and exercises request/response branches with mocked Supabase dependencies. |
| E2E smoke | Playwright | `npm run test:e2e` | Boots the Next.js app and verifies that auth pages render core UI elements. |

All Vitest suites live under `tests/**/*.test.ts` and exclude E2E specs. Playwright scenarios live in `tests/e2e` and are backed by `playwright.config.ts`, which starts the application in either dev or production mode depending on `CI`.

## Supabase mocking strategy

- `vi.hoisted` stubs wrap `createSupabaseServerClient`, `getActiveSession`, and `getTodaySessions` so route handlers/unit tests avoid outbound calls.
- Attendance mutation tests assert that audit logs and conditional updates fire as expected, adapting the chained `supabase.from(...).insert().select().single()` API surface.
- Future integration tests against a real Supabase instance can swap the mocked factory with `createSupabaseServerClient` by setting an env flag (see TODO in test files).

## Running tests locally

```bash
npm install
npm run lint
npm run test
npm run build
npm run test:e2e
```

> Tip: `npm run test:watch` keeps Vitest in watch mode during feature work.

Playwright requires browsers; install once via `npx playwright install` when running locally.

## Coverage roadmap

- Add component-level tests with `@testing-library/react` for dashboard interactions (CTA ripple, toast lifecycle).
- Introduce Supabase Test Client or Docker Compose to spin up ephemeral Postgres for end-to-end API validation.
- Wire Playwright to stub Supabase network calls or seed test users for full authentication flow coverage.
