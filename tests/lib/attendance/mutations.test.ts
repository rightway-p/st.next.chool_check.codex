import { describe, expect, it, vi } from 'vitest';

import { clockIn, clockOut } from '@/lib/attendance/mutations';

const supabaseModule = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => supabaseModule);

const { createSupabaseServerClient } = supabaseModule;

function createSupabaseMock() {
  const workSessionInsertSingle = vi.fn().mockResolvedValue({
    data: {
      id: 'session-123',
      user_id: 'user-1',
      clock_in_at: '2025-02-17T00:00:00.000Z',
    },
    error: null,
  });
  const workSessionInsert = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: workSessionInsertSingle,
    }),
  });

  const workSessionUpdateSingle = vi.fn().mockResolvedValue({
    data: {
      id: 'session-123',
      user_id: 'user-1',
      clock_in_at: '2025-02-17T00:00:00.000Z',
      clock_out_at: '2025-02-17T09:00:00.000Z',
    },
    error: null,
  });

  const workSessionUpdate = vi.fn().mockReturnValue({
    eq: vi.fn().mockReturnValue({
      is: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: workSessionUpdateSingle,
        }),
      }),
    }),
  });

  const workLogsInsert = vi.fn().mockResolvedValue({ error: null });

  const from = vi.fn((table: string) => {
    if (table === 'work_sessions') {
      return {
        insert: workSessionInsert,
        update: workSessionUpdate,
      };
    }
    if (table === 'work_logs') {
      return {
        insert: workLogsInsert,
      };
    }
    throw new Error(`Unexpected table request: ${table}`);
  });

  return {
    from,
    workSessionInsert,
    workSessionInsertSingle,
    workSessionUpdate,
    workSessionUpdateSingle,
    workLogsInsert,
  };
}
let supabaseMock: ReturnType<typeof createSupabaseMock>;

describe('attendance mutations', () => {
  beforeEach(() => {
    createSupabaseServerClient.mockReset();
    supabaseMock = createSupabaseMock();
    createSupabaseServerClient.mockReturnValue(supabaseMock);
  });

  it('creates work session and audit log on clockIn', async () => {
    const session = await clockIn({
      userId: 'user-1',
      note: '테스트 출근',
    });

    expect(session.id).toBe('session-123');
    expect(supabaseMock?.workSessionInsert).toHaveBeenCalledWith({
      user_id: 'user-1',
      note: '테스트 출근',
      location: undefined,
      source: 'app',
      clock_in_at: undefined,
    });
    expect(supabaseMock?.workLogsInsert).toHaveBeenCalledWith({
      session_id: 'session-123',
      user_id: 'user-1',
      action: 'clock_in',
      note: '테스트 출근',
    });
  });

  it('updates work session and writes audit log on clockOut', async () => {
    const session = await clockOut({
      sessionId: 'session-123',
      note: '수동 정정',
      clockOutAt: '2025-02-17T09:00:00.000Z',
    });

    expect(session.clock_out_at).toBe('2025-02-17T09:00:00.000Z');
    expect(supabaseMock?.workSessionUpdate).toHaveBeenCalled();
    expect(supabaseMock?.workLogsInsert).toHaveBeenCalledWith({
      session_id: 'session-123',
      user_id: 'user-1',
      action: 'clock_out',
      note: '수동 정정',
    });
  });
});
