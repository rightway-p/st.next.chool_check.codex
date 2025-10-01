# Operations & monitoring

## CI/CD pipeline

- GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and PR.
- Steps: install dependencies (`npm ci`), lint, unit/integration tests, build, install Playwright browsers, run smoke E2E suite.
- Targets Node.js `20.x` to match Supabase SDK requirements and avoid deprecation warnings seen on Node 18.
- Secrets: provide Supabase keys and other environment variables via repository or organization secrets when deploying (e.g., `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).

## Deployment checklist

1. `npm run build` passes locally.
2. `npm run test` and `npm run test:e2e` succeed against staging Supabase credentials.
3. Apply Supabase migrations: `supabase db push` or `supabase db reset --use-migrations` in staging, then production.
4. Ensure `NEXT_PUBLIC_SITE_URL` and Supabase redirect URLs match the deployed domain.
5. Provide at least one admin user (`users.role = 'admin'`) via Supabase SQL or dashboard.

## Monitoring & alerting

- Enable Supabase log drains to a centralized sink (e.g., Logflare, Datadog) for auth and database events.
- Configure Supabase alerts for Postgres errors and Auth rate limits.
- Track Next.js server metrics via Vercel Observability or OpenTelemetry exporter; capture 5xx rates and slow responses.
- Add uptime monitoring (e.g., Better Uptime, Pingdom) for `/` and `/login` endpoints with Slack/Teams notifications.

## Incident response playbook

- Authentication outage: switch middleware to maintenance mode (temporary redirect) and notify users via status page.
- Database migration failure: run `supabase db reset --use-migrations` in isolated environment, roll back using migration history, restore from latest backup if needed.
- Client regression: revert to previous Vercel deployment / Git tag, rerun CI pipeline, open retrospective issue.
