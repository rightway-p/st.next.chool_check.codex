import { redirect } from 'next/navigation';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { signOutAction } from '@/lib/auth/actions';
import AttendanceDashboard from '@/components/attendance/AttendanceDashboard';
import type { AttendanceStatus, TodaySession } from '@/types/attendance';

export default async function Home() {
  const supabase = createSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  let { data: profile } = await supabase
    .from('users')
    .select('display_name, email, role, last_active_at, created_at')
    .eq('id', session.user.id)
    .maybeSingle();

  if (!profile) {
    const { data: insertedProfile } = await supabase
      .from('users')
      .insert({
        id: session.user.id,
        email: session.user.email,
        display_name: (session.user.user_metadata as { display_name?: string })?.display_name ?? session.user.email,
      })
      .select('display_name, email, role, last_active_at, created_at')
      .single();

    profile = insertedProfile ?? null;
  }

  const { data: activeSessionData } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', session.user.id)
    .eq('status', 'active')
    .order('clock_in_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: todaySessionsData } = await supabase
    .from('v_user_today_sessions')
    .select('*')
    .eq('user_id', session.user.id)
    .order('clock_in_at', { ascending: false });

  await supabase
    .from('users')
    .update({ last_active_at: new Date().toISOString() })
    .eq('id', session.user.id);

  const initialStatus: AttendanceStatus = {
    status: activeSessionData ? 'active' : 'idle',
    activeSession: activeSessionData ?? null,
    todaySessions: (todaySessionsData as TodaySession[] | null) ?? [],
  };

  const profileSummary = {
    displayName: profile?.display_name || session.user.email || '사용자',
    email: profile?.email ?? session.user.email ?? '알 수 없음',
    role: (profile?.role ?? 'member') as 'member' | 'admin' | 'super_admin',
    createdAt: profile?.created_at ?? null,
    lastActiveAt: profile?.last_active_at ?? null,
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-100 to-slate-200 py-10 text-slate-900">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-3 rounded-3xl bg-white/70 p-6 shadow-lg shadow-slate-200/70 backdrop-blur sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-gray-500">오늘도 좋은 하루예요!</p>
            <h1 className="text-2xl font-semibold text-gray-900">출석 대시보드</h1>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-full border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50"
            >
              로그아웃
            </button>
          </form>
        </div>

        <AttendanceDashboard profile={profileSummary} initialStatus={initialStatus} />
      </div>
    </main>
  );
}
