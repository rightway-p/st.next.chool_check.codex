'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AttendanceSession } from '@/types/attendance';
import type { Inserts } from '@/types/database';

export interface ClockInInput {
  userId: string;
  note?: string;
  location?: Inserts<'work_sessions'>['location'];
  source?: Inserts<'work_sessions'>['source'];
  clockInAt?: string;
}

export interface ClockOutInput {
  sessionId: string;
  clockOutAt?: string;
  note?: string;
}

export async function clockIn({ userId, note, location, source = 'app', clockInAt }: ClockInInput) {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from('work_sessions')
    .insert({
      user_id: userId,
      note,
      location,
      source,
      clock_in_at: clockInAt,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  await supabase.from('work_logs').insert({
    session_id: data.id,
    user_id: userId,
    action: 'clock_in',
    note,
  });

  return data as AttendanceSession;
}

export async function clockOut({ sessionId, clockOutAt, note }: ClockOutInput) {
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase
    .from('work_sessions')
    .update({
      clock_out_at: clockOutAt ?? new Date().toISOString(),
      note,
      status: 'completed',
    })
    .eq('id', sessionId)
    .is('clock_out_at', null)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  const log: Inserts<'work_logs'> = {
    session_id: sessionId,
    user_id: data.user_id,
    action: 'clock_out',
    note,
  };

  await supabase.from('work_logs').insert(log);

  return data as AttendanceSession;
}
