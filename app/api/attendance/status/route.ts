import { NextResponse } from 'next/server';

import { getActiveSession, getTodaySessions } from '@/lib/attendance/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = createSupabaseServerClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    console.error('Failed to retrieve session', sessionError);
    return NextResponse.json({ error: '세션 정보를 가져오지 못했습니다.' }, { status: 500 });
  }

  if (!session) {
    return NextResponse.json({ error: '인증이 필요합니다.' }, { status: 401 });
  }

  try {
    const [activeSession, todaySessions] = await Promise.all([
      getActiveSession(session.user.id),
      getTodaySessions(session.user.id),
    ]);

    return NextResponse.json({
      status: activeSession ? 'active' : 'idle',
      activeSession,
      todaySessions,
    });
  } catch (error) {
    console.error('Failed to fetch attendance status', error);
    return NextResponse.json({ error: '출퇴근 상태를 불러오지 못했습니다.' }, { status: 500 });
  }
}
