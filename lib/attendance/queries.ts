'use server';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AttendanceSession, TodaySession } from '@/types/attendance';

export async function getActiveSession(userId: string): Promise<AttendanceSession | null> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('clock_in_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export interface PaginationCursor {
  clockInAt: string;
  id: string;
}

export interface PaginatedSessionsOptions {
  userId: string;
  cursor?: PaginationCursor;
  limit?: number;
  from?: string;
}

export interface PaginatedSessionsResult {
  items: AttendanceSession[];
  nextCursor: PaginationCursor | null;
}

export async function getSessionsPage({
  userId,
  cursor,
  limit = 10,
  from,
}: PaginatedSessionsOptions): Promise<PaginatedSessionsResult> {
  const supabase = createSupabaseServerClient();

  let query = supabase
    .from('work_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('clock_in_at', { ascending: false })
    .order('id', { ascending: false });

  if (from) {
    query = query.gte('clock_in_at', from);
  }

  if (cursor) {
    query = query.or(
      `clock_in_at.lt.${cursor.clockInAt},and(clock_in_at.eq.${cursor.clockInAt},id.lt.${cursor.id})`
    );
  }

  const { data, error } = await query.limit(limit + 1);

  if (error) {
    throw error;
  }

  if (!data) {
    return { items: [], nextCursor: null };
  }

  const hasNextPage = data.length > limit;
  const items = hasNextPage ? data.slice(0, limit) : data;
  const nextCursor = hasNextPage && items.length
    ? {
        clockInAt: items[items.length - 1]!.clock_in_at,
        id: items[items.length - 1]!.id,
      }
    : null;

  return { items, nextCursor };
}

export async function getTodaySessions(userId: string): Promise<TodaySession[]> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from('v_user_today_sessions')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    throw error;
  }

  return (data as TodaySession[]) ?? [];
}
