# Supabase schema

This directory follows the Supabase CLI layout. Run migrations locally with:

```bash
supabase db reset --use-migrations
```

Key files:
- `migrations/202502170001_init_attendance.sql`: core tables, RLS policies, and helper views for attendance tracking.
```
