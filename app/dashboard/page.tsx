import { redirect } from 'next/navigation';

import AdminDashboard from '@/components/admin/AdminDashboard';
import {
  getAdminSessions,
  getAdminUsers,
  getMonthlyHoursSummary,
  getWeeklyHoursSummary,
  requireAdminRole,
} from '@/lib/attendance/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface DashboardPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSearchValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value ?? undefined;
}

function computeRange(period: string | undefined, customStart?: string, customEnd?: string) {
  const now = new Date();
  const today = now.toISOString();

  if (period === 'custom') {
    return {
      start: customStart ?? undefined,
      end: customEnd ?? undefined,
    };
  }

  const start = new Date(now);
  switch (period) {
    case '30d':
      start.setDate(start.getDate() - 29);
      break;
    case '90d':
      start.setDate(start.getDate() - 89);
      break;
    case '7d':
    default:
      start.setDate(start.getDate() - 6);
      break;
  }

  return {
    start: start.toISOString(),
    end: today,
  };
}

function normalizeDateInput(value: string | undefined) {
  if (!value) {
    return undefined;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return new Date(parsed).toISOString();
}

function toDateInputValue(value: string | undefined) {
  if (!value) {
    return undefined;
  }
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const supabase = createSupabaseServerClient();
  const params = await searchParams;
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const role = await requireAdminRole(user.id);

  const period = getSearchValue(params.period) ?? '7d';
  const customStart = getSearchValue(params.start);
  const customEnd = getSearchValue(params.end);
  const userId = getSearchValue(params.userId);
  const status = getSearchValue(params.status);

  const { start, end } = computeRange(period, customStart, customEnd);

  const [usersResult, sessionsResult, weeklyResult, monthlyResult] = await Promise.allSettled([
    getAdminUsers(),
    getAdminSessions({
      userId,
      status: status as 'active' | 'completed' | 'needs_review' | null,
      startDate: period === 'custom' ? normalizeDateInput(customStart) : start,
      endDate: period === 'custom' ? normalizeDateInput(customEnd) : end,
    }),
    getWeeklyHoursSummary({ from: start }),
    getMonthlyHoursSummary(6),
  ]);

  const users = usersResult.status === 'fulfilled' ? usersResult.value : [];
  const sessionPayload =
    sessionsResult.status === 'fulfilled'
      ? sessionsResult.value
      : { sessions: [], totalActiveSessions: 0, totalHours: 0 };
  const weeklySummary = weeklyResult.status === 'fulfilled' ? weeklyResult.value : [];
  const monthlySummary = monthlyResult.status === 'fulfilled' ? monthlyResult.value : [];

  if (sessionsResult.status === 'rejected' || weeklyResult.status === 'rejected' || monthlyResult.status === 'rejected') {
    console.warn('Some admin data failed to load', {
      sessionsError: sessionsResult.status === 'rejected' ? sessionsResult.reason : null,
      weeklyError: weeklyResult.status === 'rejected' ? weeklyResult.reason : null,
      monthlyError: monthlyResult.status === 'rejected' ? monthlyResult.reason : null,
    });
  }

  const filters = {
    period,
    startInput: period === 'custom' ? toDateInputValue(customStart ?? start) : toDateInputValue(start),
    endInput: period === 'custom' ? toDateInputValue(customEnd ?? end) : toDateInputValue(end),
    userId: userId ?? '',
    status: status ?? '',
  };

  return (
    <AdminDashboard
      summary={{ totalHours: sessionPayload.totalHours, totalActiveSessions: sessionPayload.totalActiveSessions }}
      sessions={sessionPayload.sessions}
      users={users}
      weeklySummary={weeklySummary}
      monthlySummary={monthlySummary}
      filters={filters}
      currentRole={role}
      currentUserId={user.id}
    />
  );
}
