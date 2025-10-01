import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseServiceRoleClient } from '@/lib/supabase/service-role';
import type { AttendanceSession } from '@/types/attendance';
import type { Database, Updates } from '@/types/database';

export type AdminSession = AttendanceSession & {
  user: {
    id: string;
    display_name: string | null;
    email: string | null;
    role: 'member' | 'admin' | 'super_admin';
  };
};

export interface AdminFilters {
  userId?: string | null;
  status?: 'active' | 'completed' | 'needs_review' | null;
  startDate?: string | null;
  endDate?: string | null;
  limit?: number;
}

export interface AdminSessionsResult {
  sessions: AdminSession[];
  totalHours: number;
  totalActiveSessions: number;
}

function coerceDate(value: string | null | undefined) {
  if (!value) {
    return undefined;
  }
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    return undefined;
  }
  return new Date(timestamp).toISOString();
}

export async function requireAdminRole(userId: string): Promise<'admin' | 'super_admin'> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('users')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  const role = data?.role;

  if (role === 'admin' || role === 'super_admin') {
    return role;
  }

  throw new Error('Unauthorized');
}

export async function getAdminSessions(
  filters: AdminFilters,
): Promise<AdminSessionsResult> {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from('work_sessions')
    .select('*, user:users(id, display_name, email, role)')
    .order('clock_in_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(filters.limit ?? 100);

  if (filters.userId) {
    query = query.eq('user_id', filters.userId);
  }

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const normalizedStart = coerceDate(filters.startDate);
  if (normalizedStart) {
    query = query.gte('clock_in_at', normalizedStart);
  }

  const normalizedEnd = coerceDate(filters.endDate);
  if (normalizedEnd) {
    query = query.lte('clock_in_at', normalizedEnd);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  const sessions = (data ?? []) as unknown as AdminSession[];

  const totalMinutes = sessions.reduce((acc, session) => {
    if (session.duration_minutes != null) {
      return acc + session.duration_minutes;
    }
    if (session.clock_out_at) {
      const durationMs =
        new Date(session.clock_out_at).getTime() - new Date(session.clock_in_at).getTime();
      return acc + Math.max(0, Math.floor(durationMs / 60000));
    }
    return acc;
  }, 0);

  const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const totalActiveSessions = sessions.filter((session) => session.status === 'active').length;

  return {
    sessions,
    totalHours,
    totalActiveSessions,
  };
}

export interface WeeklyHoursDatum {
  week_start: string;
  total_minutes: number;
}

export async function getWeeklyHoursSummary(options: {
  weeks?: number;
  from?: string;
}): Promise<WeeklyHoursDatum[]> {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from('mv_weekly_user_hours')
    .select('week_start, total_minutes')
    .order('week_start', { ascending: true });

  if (options.from) {
    const coerced = coerceDate(options.from);
    if (coerced) {
      query = query.gte('week_start', coerced);
    }
  }

  if (options.weeks && options.weeks > 0) {
    query = query.limit(options.weeks);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as WeeklyHoursDatum[];
}

export interface MonthlySummaryDatum {
  month: string;
  totalMinutes: number;
}

export async function getMonthlyHoursSummary(months = 6): Promise<MonthlySummaryDatum[]> {
  const supabase = createSupabaseServerClient();
  const since = new Date();
  since.setMonth(since.getMonth() - months + 1);
  const sinceIso = since.toISOString();

  const { data, error } = await supabase
    .from('work_sessions')
    .select('clock_in_at, duration_minutes')
    .gte('clock_in_at', sinceIso)
    .order('clock_in_at', { ascending: true });

  if (error) {
    throw error;
  }

  const bucket = new Map<string, number>();

  for (const session of data ?? []) {
    const clockIn = new Date(session.clock_in_at as string);
    const key = `${clockIn.getFullYear()}-${String(clockIn.getMonth() + 1).padStart(2, '0')}`;
    const minutes = session.duration_minutes ?? 0;
    bucket.set(key, (bucket.get(key) ?? 0) + minutes);
  }

  const results: MonthlySummaryDatum[] = Array.from(bucket.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([month, totalMinutes]) => ({ month, totalMinutes }));

  return results.slice(-months);
}

export async function getAdminUsers() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('users')
    .select('id, email, display_name, role, created_at, last_active_at')
    .order('display_name', { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export type ManagedUser = Awaited<ReturnType<typeof getAdminUsers>>[number];

export async function updateUserRole(userId: string, role: 'member' | 'admin' | 'super_admin') {
  const serviceClient = getSupabaseServiceRoleClient();
  const payload: Updates<'users'> = { role };
  const { error } = await (serviceClient as any)
    .from('users')
    .update(payload)
    .eq('id', userId);

  if (error) {
    throw error;
  }
}

export async function deleteUser(userId: string) {
  const serviceClient = getSupabaseServiceRoleClient();
  const { error } = await serviceClient.auth.admin.deleteUser(userId);

  if (error) {
    throw error;
  }
}
