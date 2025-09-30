import { NextResponse } from 'next/server';

import { clockOut } from '@/lib/attendance/mutations';
import { getActiveSession } from '@/lib/attendance/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface ClockOutPayload {
  sessionId?: string;
  note?: string;
  clockOutAt?: string;
}

export async function POST(request: Request) {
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

  const body = await parseJson<ClockOutPayload>(request);
  if (body instanceof Error) {
    return NextResponse.json({ error: body.message }, { status: 400 });
  }

  try {
    if (body.sessionId !== undefined && typeof body.sessionId !== 'string') {
      return NextResponse.json({ error: 'sessionId 값은 문자열이어야 합니다.' }, { status: 400 });
    }

    if (body.clockOutAt && Number.isNaN(Date.parse(body.clockOutAt))) {
      return NextResponse.json({ error: 'clockOutAt 값이 올바른 ISO 날짜가 아닙니다.' }, { status: 400 });
    }

    const note = body.note?.trim();
    let targetSessionId = body.sessionId;

    if (!targetSessionId) {
      const active = await getActiveSession(session.user.id);
      if (!active) {
        return NextResponse.json(
          { error: '퇴근 처리할 활성 세션이 없습니다.' },
          { status: 404 },
        );
      }
      targetSessionId = active.id;
    }

    const updatedSession = await clockOut({
      sessionId: targetSessionId,
      clockOutAt: body.clockOutAt,
      note: note?.length ? note : undefined,
    });

    return NextResponse.json({ session: updatedSession });
  } catch (error) {
    console.error('Clock-out failed', error);
    return NextResponse.json({ error: '퇴근 처리에 실패했습니다.' }, { status: 500 });
  }
}

async function parseJson<T>(request: Request): Promise<T | Error> {
  try {
    const raw = await request.text();
    if (!raw) {
      return {} as T;
    }

    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn('Invalid JSON payload', error);
    return new Error('잘못된 JSON 본문입니다.');
  }
}
