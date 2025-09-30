import { NextResponse } from 'next/server';

import { clockIn } from '@/lib/attendance/mutations';
import { getActiveSession } from '@/lib/attendance/queries';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { toJsonValue } from '@/lib/utils/json';
import type { Inserts } from '@/types/database';

interface ClockInPayload {
  note?: string;
  location?: unknown;
  clockInAt?: string;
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

  const body = await parseJson<ClockInPayload>(request);
  if (body instanceof Error) {
    return NextResponse.json({ error: body.message }, { status: 400 });
  }

  try {
    const existing = await getActiveSession(session.user.id);
    if (existing) {
      return NextResponse.json(
        { error: '이미 진행 중인 근무 세션이 있습니다.' },
        { status: 409 },
      );
    }

    const location = body.location !== undefined ? toJsonValue(body.location) : undefined;
    if (body.location !== undefined && location === undefined) {
      return NextResponse.json({ error: 'location 필드가 JSON 형태가 아닙니다.' }, { status: 400 });
    }

    if (body.clockInAt && Number.isNaN(Date.parse(body.clockInAt))) {
      return NextResponse.json({ error: 'clockInAt 값이 올바른 ISO 날짜가 아닙니다.' }, { status: 400 });
    }

    const note = body.note?.trim();

    const newSession = await clockIn({
      userId: session.user.id,
      note: note?.length ? note : undefined,
      location: (location ?? null) as Inserts<'work_sessions'>['location'],
      clockInAt: body.clockInAt,
    });

    return NextResponse.json({ session: newSession }, { status: 201 });
  } catch (error) {
    console.error('Clock-in failed', error);
    return NextResponse.json({ error: '출근 처리에 실패했습니다.' }, { status: 500 });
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
