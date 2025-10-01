'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';
import type { MouseEvent } from 'react';

import type { AttendanceStatus, AttendanceSession, TodaySession } from '@/types/attendance';

interface ProfileSummaryProps {
  displayName: string;
  email: string;
  role: 'member' | 'admin' | 'super_admin';
  createdAt: string | null;
  lastActiveAt: string | null;
}

interface AttendanceDashboardProps {
  profile: ProfileSummaryProps;
  initialStatus: AttendanceStatus;
}

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface Ripple {
  id: number;
  x: number;
  y: number;
}

const CTA_LABEL: Record<AttendanceStatus['status'], string> = {
  active: '퇴근하기',
  idle: '출근하기',
};

const CTA_SUB_LABEL: Record<AttendanceStatus['status'], string> = {
  active: '근무를 종료하고 근무 시간을 기록합니다.',
  idle: '근무를 시작하고 오늘 시간을 트래킹합니다.',
};

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Seoul',
});

const timeFormatter = new Intl.DateTimeFormat('ko-KR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Seoul',
});

export default function AttendanceDashboard({ profile, initialStatus }: AttendanceDashboardProps) {
  const [status, setStatus] = useState<AttendanceStatus>(initialStatus);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    initialStatus.activeSession ? secondsSince(initialStatus.activeSession.clock_in_at) : 0,
  );
  const router = useRouter();
  const [isNavigating, startNavigation] = useTransition();

  const activeSession = status.activeSession;

  useEffect(() => {
    if (!activeSession) {
      setElapsedSeconds(0);
      return;
    }

    const tick = () => {
      setElapsedSeconds(secondsSince(activeSession.clock_in_at));
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const todaySummary = useMemo(
    () => buildTodaySummary(status.todaySessions, activeSession, elapsedSeconds),
    [status.todaySessions, activeSession, elapsedSeconds],
  );

  const triggerRipple = useCallback((event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = event.clientX - rect.left - size / 2;
    const y = event.clientY - rect.top - size / 2;

    const ripple: Ripple = {
      id: Date.now(),
      x,
      y,
    };

    setRipples((prev) => [...prev, ripple]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== ripple.id));
    }, 600);
  }, []);

  const showToast = useCallback((message: string, tone: ToastState['tone']) => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const refreshStatus = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch('/api/attendance/status', { cache: 'no-store' });
      const data = (await response.json()) as AttendanceStatus & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? '상태 정보를 불러오지 못했습니다.');
      }

      setStatus({
        status: data.status,
        activeSession: data.activeSession,
        todaySessions: data.todaySessions,
      });
    } catch (error) {
      console.error(error);
      showToast((error as Error).message, 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [showToast]);

  const handleClockIn = useCallback(async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/attendance/clock-in', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const payload = (await response.json()) as { error?: string; session?: AttendanceSession };

      if (!response.ok) {
        throw new Error(payload.error ?? '출근 처리에 실패했습니다.');
      }

      await refreshStatus();
      showToast('출근이 등록되었습니다.', 'success');
    } catch (error) {
      console.error(error);
      showToast((error as Error).message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, refreshStatus, showToast]);

  const handleClockOut = useCallback(async () => {
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/attendance/clock-out', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      const payload = (await response.json()) as { error?: string; session?: AttendanceSession };

      if (!response.ok) {
        throw new Error(payload.error ?? '퇴근 처리에 실패했습니다.');
      }

      await refreshStatus();
      showToast('퇴근이 완료되었습니다.', 'success');
    } catch (error) {
      console.error(error);
      showToast((error as Error).message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, refreshStatus, showToast]);

  const onCtaClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      triggerRipple(event);
      if (status.status === 'active') {
        void handleClockOut();
      } else {
        void handleClockIn();
      }
    },
    [handleClockIn, handleClockOut, status.status, triggerRipple],
  );

  const ctaDisabled = isSubmitting;
  const ctaVariant = status.status === 'active' ? 'leave' : 'enter';

  return (
    <section className="flex flex-col gap-8">
      <div className="rounded-3xl bg-white/80 p-8 shadow-lg shadow-slate-200/60 backdrop-blur">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">오늘의 근무 현황</p>
            <h2 className="text-2xl font-semibold text-gray-900">{profile.displayName} 님</h2>
          </div>
          <div className="flex flex-col items-start gap-2 text-sm text-gray-600 sm:items-end sm:text-right">
            <div className="flex flex-col">
              <span>{profile.email}</span>
              <span>
                {profile.role === 'super_admin'
                  ? '슈퍼 관리자'
                  : profile.role === 'admin'
                    ? '관리자'
                    : '구성원'}
              </span>
            </div>
            {profile.role !== 'member' ? (
              <button
                type="button"
                onClick={() => startNavigation(() => router.push('/dashboard'))}
                disabled={isNavigating}
                className="rounded-full border border-indigo-200 px-4 py-1 text-xs font-medium text-indigo-600 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-80"
              >
                {isNavigating ? '이동 중...' : '관리자 페이지'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-6">
          <div className="relative">
            <button
              type="button"
              disabled={ctaDisabled}
              onClick={onCtaClick}
              className={`attendance-cta ${ctaVariant} ${ctaDisabled ? 'disabled' : ''}`}
            >
              {ripples.map((ripple) => (
                <span
                  key={ripple.id}
                  className="ripple"
                  style={{ left: ripple.x, top: ripple.y }}
                />
              ))}
              <span className="label">{CTA_LABEL[status.status]}</span>
              <span className="sublabel">{CTA_SUB_LABEL[status.status]}</span>
              {isSubmitting ? <span className="cta-spinner" aria-hidden /> : null}
            </button>
          </div>

          <div className="flex flex-col items-center gap-2 text-center">
            <p className="text-xs uppercase tracking-wide text-gray-500">현재 상태</p>
            <p className="text-lg font-medium text-gray-900">
              {status.status === 'active' ? '근무 중' : '대기 중'}
            </p>
            {status.status === 'active' ? (
              <p className="text-sm text-emerald-600">
                근무 시간 {formatDuration(elapsedSeconds)} 경과
              </p>
            ) : (
              <p className="text-sm text-gray-500">버튼을 눌러 근무를 시작하세요.</p>
            )}
          </div>

          <div className="w-full rounded-2xl bg-slate-50 p-4 text-sm text-gray-600">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">오늘 누적 근무</p>
                <p className="text-base font-semibold text-gray-900">{formatDuration(todaySummary.totalSeconds)}</p>
              </div>
              <div className="text-xs text-gray-500">
                {profile.createdAt
                  ? `가입일 ${formatDate(profile.createdAt)}`
                  : '가입일 정보 없음'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="rounded-3xl bg-white/70 p-6 shadow-lg shadow-slate-200/60 backdrop-blur">
        <header className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">오늘의 출퇴근 기록</h3>
          <button
            type="button"
            onClick={() => void refreshStatus()}
            className="text-sm text-indigo-600 hover:text-indigo-500"
            disabled={isRefreshing}
          >
            {isRefreshing ? '새로고침 중...' : '새로고침'}
          </button>
        </header>
        {status.todaySessions.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-gray-500">
            아직 오늘의 출퇴근 기록이 없습니다. 출근 버튼을 눌러 근무를 시작하세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {status.todaySessions.map((session) => (
              <li
                key={session.id}
                className="group rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-gray-900">
                      {formatTimeRange(session.clock_in_at, session.clock_out_at)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {session.status === 'completed'
                        ? '완료'
                        : session.status === 'active'
                          ? '진행 중'
                          : '확인 필요'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-gray-700">
                    {formatDuration(resolveDurationSeconds(session, activeSession, elapsedSeconds))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {toast ? (
        <div
          role="status"
          className={`toast ${toast.tone}`}
        >
          {toast.message}
        </div>
      ) : null}
    </section>
  );
}

function secondsSince(clockInAt: string) {
  const clockIn = new Date(clockInAt).getTime();
  return Math.max(0, Math.floor((Date.now() - clockIn) / 1000));
}

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}시간 ${minutes}분`;
  }

  if (minutes > 0) {
    return `${minutes}분 ${seconds.toString().padStart(2, '0')}초`;
  }

  return `${seconds}초`;
}

function formatTimeRange(clockIn: string, clockOut: string | null) {
  const start = new Date(clockIn);
  const end = clockOut ? new Date(clockOut) : null;

  const startText = timeFormatter.format(start);
  const endText = end ? timeFormatter.format(end) : '진행 중';

  return `${startText} - ${endText}`;
}

function resolveDurationSeconds(
  session: TodaySession,
  activeSession: AttendanceSession | null,
  elapsedSeconds: number,
) {
  if (session.status === 'active' && activeSession && session.id === activeSession.id) {
    return elapsedSeconds;
  }

  if (session.duration_minutes != null) {
    return session.duration_minutes * 60;
  }

  if (session.clock_out_at) {
    return Math.max(
      0,
      Math.floor(
        (new Date(session.clock_out_at).getTime() - new Date(session.clock_in_at).getTime()) /
          1000,
      ),
    );
  }

  return 0;
}

function buildTodaySummary(
  sessions: TodaySession[],
  activeSession: AttendanceSession | null,
  elapsedSeconds: number,
) {
  const totalSeconds = sessions.reduce((acc, session) => {
    return acc + resolveDurationSeconds(session, activeSession, elapsedSeconds);
  }, 0);

  return {
    totalSeconds,
  };
}

function formatDate(isoString: string) {
  return dateFormatter.format(new Date(isoString));
}
