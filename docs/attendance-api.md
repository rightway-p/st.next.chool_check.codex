# Attendance API overview

## Endpoints

### GET `/api/attendance/status`
- Requires authenticated session (401 otherwise).
- Returns `{ status: 'active' | 'idle', activeSession, todaySessions }`.
- Pulls current session via `work_sessions` and filters today’s records using the `v_user_today_sessions` view.

### POST `/api/attendance/clock-in`
- Body (JSON, optional):
  ```json
  {
    "note": "optional text",
    "location": { "lat": 37.5, "lng": 127.0 },
    "clockInAt": "2025-02-17T09:00:00+09:00"
  }
  ```
- Validations:
  - Rejects if an active session already exists (409).
  - `location` must be JSON-serialisable; invalid payloads respond with 400.
  - `clockInAt` must parse as an ISO timestamp when provided.
- On success creates a new `work_sessions` row and audit log in `work_logs`.

### POST `/api/attendance/clock-out`
- Body (JSON, optional):
  ```json
  {
    "sessionId": "{uuid}",
    "note": "optional text",
    "clockOutAt": "2025-02-17T18:00:00+09:00"
  }
  ```
- If `sessionId` omitted the API resolves the caller’s active session automatically.
- Validations:
  - Requires an active session; otherwise returns 404.
  - Ensures `clockOutAt` is ISO-formatted when supplied.
  - Deduplicates by using `clock_out_at IS NULL` constraint in the update query; duplicate requests return the first successful payload while subsequent ones result in a handled 500 (supabase error) which surfaces as “퇴근 처리에 실패했습니다.”

## Duplicate prevention strategy
- `clockIn` checks for an active session before inserting; the insert also relies on the API consumer to avoid concurrent requests.
- `clockOut` relies on a conditional update (`.is('clock_out_at', null)`) so only the first caller succeeds; retries receive a `PGRST116` error which is surfaced as the generic failure message.
- Manual overrides should hit admin tools that call `clockOut` with explicit `sessionId` values.

## Verification steps
- Unit coverage pending; currently validated via manual Supabase inspection and regression build (`npm run build`).
- Recommended future work: add integration tests with mocked Supabase client to simulate duplicate clock-in/out requests and ensure 409/404 handling is preserved.
