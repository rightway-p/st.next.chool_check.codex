import { describe, expect, it, vi, beforeEach } from 'vitest';

import { GET } from '@/app/api/attendance/status/route';

const supabaseStructure = vi.hoisted(() => {
  const supabaseAuthGetSession = vi.fn();
  const supabaseStub = {
    auth: {
      getSession: supabaseAuthGetSession,
    },
    from: vi.fn(),
  };

  return {
    supabaseAuthGetSession,
    supabaseStub,
  };
});

const attendanceQueries = vi.hoisted(() => ({
  getActiveSession: vi.fn(),
  getTodaySessions: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: () => supabaseStructure.supabaseStub,
}));

vi.mock('@/lib/attendance/queries', () => attendanceQueries);

const { supabaseAuthGetSession, supabaseStub } = supabaseStructure;
const { getActiveSession, getTodaySessions } = attendanceQueries;

describe('GET /api/attendance/status', () => {
  beforeEach(() => {
    supabaseAuthGetSession.mockReset();
    supabaseStub.from.mockReset();
    getActiveSession.mockReset();
    getTodaySessions.mockReset();
  });

  it('returns 401 when user is unauthenticated', async () => {
    supabaseAuthGetSession.mockResolvedValue({ data: { session: null }, error: null });

    const response = await GET();

    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toContain('인증이 필요');
  });

  it('returns attendance payload when session exists', async () => {
    const mockSession = { user: { id: 'user-1' } };
    supabaseAuthGetSession.mockResolvedValue({ data: { session: mockSession }, error: null });
    getActiveSession.mockResolvedValue({ id: 'session-1' });
    getTodaySessions.mockResolvedValue([{ id: 'session-1' }, { id: 'session-2' }]);

    const response = await GET();

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('active');
    expect(getActiveSession).toHaveBeenCalledWith('user-1');
    expect(getTodaySessions).toHaveBeenCalledWith('user-1');
  });
});
