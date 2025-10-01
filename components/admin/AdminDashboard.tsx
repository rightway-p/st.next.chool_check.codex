'use client';

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type {
  AdminSession,
  MonthlySummaryDatum,
  WeeklyHoursDatum,
} from '@/lib/attendance/admin';
import {
  adjustSessionAction,
  type AdjustSessionState,
  deleteUserAction,
  type ManageUserState,
  updateUserRoleAction,
} from '@/lib/attendance/admin-actions';

interface AdminDashboardProps {
  summary: {
    totalHours: number;
    totalActiveSessions: number;
  };
  sessions: AdminSession[];
  users: Array<{
    id: string;
    email: string | null;
    display_name: string | null;
    role: 'member' | 'admin' | 'super_admin';
    created_at: string;
    last_active_at: string | null;
  }>;
  weeklySummary: WeeklyHoursDatum[];
  monthlySummary: MonthlySummaryDatum[];
  filters: {
    period: string;
    startInput?: string;
    endInput?: string;
    userId: string;
    status: string;
  };
  currentRole: 'admin' | 'super_admin';
  currentUserId: string;
}

export default function AdminDashboard({
  summary,
  sessions,
  users,
  weeklySummary,
  monthlySummary,
  filters,
  currentRole,
  currentUserId,
}: AdminDashboardProps) {
  const [selectedSession, setSelectedSession] = useState<AdminSession | null>(null);
  const [period, setPeriod] = useState(filters.period);

  const usersOptions = useMemo(() => {
    return users.map((user) => ({
      id: user.id,
      label: user.display_name || user.email || '이름 없음',
      role: user.role,
    }));
  }, [users]);

  const canManageUsers = currentRole === 'super_admin';
  const router = useRouter();
  const [updateState, updateAction, updatePending] = useActionState<ManageUserState, FormData>(
    updateUserRoleAction,
    {},
  );
  const [deleteState, deleteAction, deletePending] = useActionState<ManageUserState, FormData>(
    deleteUserAction,
    {},
  );
  const [refreshingUsers, startUserRefresh] = useTransition();

  useEffect(() => {
    if (updateState.success || deleteState.success) {
      startUserRefresh(() => router.refresh());
    }
  }, [deleteState.success, router, startUserRefresh, updateState.success]);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-gray-900">관리자 대시보드</h1>
          <p className="text-sm text-gray-500">
            출퇴근 기록을 필터링하고 누락된 세션을 수동으로 정정할 수 있습니다.
          </p>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="누적 근무 시간" value={`${summary.totalHours.toFixed(1)} 시간`} />
          <SummaryCard label="진행 중 세션" value={`${summary.totalActiveSessions}건`} tone="amber" />
          <SummaryCard label="총 세션 수" value={`${sessions.length}건`} tone="indigo" />
          <SummaryCard label="필터된 사용자" value={filters.userId ? '선택됨' : '전체'} tone="emerald" />
        </section>

        <FiltersForm
          filters={filters}
          period={period}
          setPeriod={setPeriod}
          users={usersOptions}
        />

        <section className="grid gap-4 lg:grid-cols-2">
          <BarChart
            title="주간 누적 근무 시간"
            description="각 주차별 총 근무 시간 (시간 단위)"
            data={weeklySummary.map((datum) => ({
              label: formatWeekLabel(datum.week_start),
              value: Math.round((datum.total_minutes / 60) * 10) / 10,
            }))}
            emptyMessage="주간 데이터가 없습니다."
          />
          <BarChart
            title="월별 누적 근무 시간"
            description="최근 6개월 총 근무 시간 (시간 단위)"
            data={monthlySummary.map((datum) => ({
              label: datum.month,
              value: Math.round((datum.totalMinutes / 60) * 10) / 10,
            }))}
            emptyMessage="월별 데이터가 없습니다."
          />
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">세션 목록</h2>
              <p className="text-sm text-gray-500">최근 100개 세션을 표시합니다.</p>
            </div>
            <span className="text-sm text-gray-500">총 {sessions.length}건</span>
          </header>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-6 py-3">사용자</th>
                  <th className="px-6 py-3">출근</th>
                  <th className="px-6 py-3">퇴근</th>
                  <th className="px-6 py-3">상태</th>
                  <th className="px-6 py-3">근무 시간</th>
                  <th className="px-6 py-3">비고</th>
                  <th className="px-6 py-3">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {sessions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                      조건에 해당하는 세션이 없습니다.
                    </td>
                  </tr>
                ) : (
                  sessions.map((session) => {
                    const durationLabel = formatDuration(session);
                    return (
                      <tr key={session.id} className="hover:bg-slate-50">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-medium text-gray-900">
                              {session.user.display_name || session.user.email || '이름 없음'}
                            </span>
                            <span className="text-xs text-gray-500">{session.user.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-700">{formatDateTime(session.clock_in_at)}</td>
                        <td className="px-6 py-4 text-gray-700">
                          {session.clock_out_at ? formatDateTime(session.clock_out_at) : '—'}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge status={session.status} />
                        </td>
                        <td className="px-6 py-4 font-medium text-gray-900">{durationLabel}</td>
                        <td className="px-6 py-4 text-gray-600">
                          {session.note ? (
                            <span className="line-clamp-2 text-sm">{session.note}</span>
                          ) : (
                            <span className="text-xs text-gray-400">비고 없음</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedSession(session)}
                            className="rounded-full border border-slate-200 px-4 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50"
                          >
                            상세 보기
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">사용자 관리</h2>
              <p className="text-sm text-gray-500">
                역할 변경과 계정 삭제는 슈퍼 관리자만 수행할 수 있습니다.
              </p>
            </div>
            {refreshingUsers ? (
              <span className="text-xs text-indigo-600">갱신 중...</span>
            ) : null}
          </header>

          <div className="space-y-2 px-6 py-4 text-sm">
            {updateState.error ? (
              <p className="rounded-2xl bg-red-50 px-4 py-2 text-red-600">{updateState.error}</p>
            ) : null}
            {deleteState.error ? (
              <p className="rounded-2xl bg-red-50 px-4 py-2 text-red-600">{deleteState.error}</p>
            ) : null}
            {updateState.success ? (
              <p className="rounded-2xl bg-emerald-50 px-4 py-2 text-emerald-600">{updateState.success}</p>
            ) : null}
            {deleteState.success ? (
              <p className="rounded-2xl bg-emerald-50 px-4 py-2 text-emerald-600">{deleteState.success}</p>
            ) : null}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-100 text-left text-xs font-medium uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-6 py-3">사용자</th>
                  <th className="px-6 py-3">이메일</th>
                  <th className="px-6 py-3">역할</th>
                  <th className="px-6 py-3">최근 활동</th>
                  <th className="px-6 py-3">가입일</th>
                  <th className="px-6 py-3">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {users.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const isSuperAdmin = user.role === 'super_admin';
                  const roleLabel =
                    user.role === 'super_admin' ? '슈퍼 관리자' : user.role === 'admin' ? '관리자' : '구성원';

                  return (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {user.display_name || user.email || '이름 없음'}
                      </td>
                      <td className="px-6 py-4 text-gray-600">{user.email}</td>
                      <td className="px-6 py-4 text-gray-700">{roleLabel}</td>
                      <td className="px-6 py-4 text-gray-500">
                        {user.last_active_at ? formatDateTime(user.last_active_at) : '기록 없음'}
                      </td>
                      <td className="px-6 py-4 text-gray-500">{formatDateTime(user.created_at)}</td>
                      <td className="px-6 py-4">
                        {canManageUsers ? (
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <form action={updateAction} className="flex items-center gap-2">
                              <input type="hidden" name="userId" value={user.id} />
                              <select
                                name="role"
                                defaultValue={user.role}
                                disabled={updatePending || (isSuperAdmin && !isSelf)}
                                className="rounded-xl border border-slate-200 px-2 py-1 text-xs"
                              >
                                <option value="member">구성원</option>
                                <option value="admin">관리자</option>
                                <option value="super_admin">슈퍼 관리자</option>
                              </select>
                              <button
                                type="submit"
                                disabled={updatePending || (isSuperAdmin && !isSelf)}
                                className="rounded-full border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-600 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:cursor-not-allowed"
                              >
                                변경
                              </button>
                            </form>
                            <form action={deleteAction}>
                              <input type="hidden" name="userId" value={user.id} />
                              <button
                                type="submit"
                                disabled={deletePending || isSelf}
                                className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50 disabled:cursor-not-allowed"
                                onClick={(event) => {
                                  if (!confirm('정말로 이 사용자를 삭제하시겠습니까?')) {
                                    event.preventDefault();
                                  }
                                }}
                              >
                                삭제
                              </button>
                            </form>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">슈퍼 관리자만 수정 가능</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {selectedSession ? (
          <SessionModal session={selectedSession} onClose={() => setSelectedSession(null)} />
        ) : null}
      </div>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  tone = 'blue',
}: {
  label: string;
  value: string;
  tone?: 'blue' | 'amber' | 'indigo' | 'emerald';
}) {
  const toneClasses: Record<'blue' | 'amber' | 'indigo' | 'emerald', string> = {
    blue: 'bg-blue-50 text-blue-700 border-blue-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  };

  return (
    <div className={`rounded-3xl border p-5 shadow-sm ${toneClasses[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function FiltersForm({
  filters,
  period,
  setPeriod,
  users,
}: {
  filters: AdminDashboardProps['filters'];
  period: string;
  setPeriod: (period: string) => void;
  users: Array<{ id: string; label: string; role: 'member' | 'admin' | 'super_admin' }>;
}) {
  return (
    <form className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm" method="get">
      <div className="grid gap-4 md:grid-cols-3">
        <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
          기간
          <select
            name="period"
            defaultValue={filters.period}
            onChange={(event) => setPeriod(event.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
          >
            <option value="7d">최근 7일</option>
            <option value="30d">최근 30일</option>
            <option value="90d">최근 90일</option>
            <option value="custom">직접 지정</option>
          </select>
        </label>

        {period === 'custom' ? (
          <div className="flex flex-col gap-2 text-sm font-medium text-gray-700">
            시작일
            <input
              type="date"
              name="start"
              defaultValue={filters.startInput}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
            />
          </div>
        ) : null}

        {period === 'custom' ? (
          <div className="flex flex-col gap-2 text-sm font-medium text-gray-700">
            종료일
            <input
              type="date"
              name="end"
              defaultValue={filters.endInput}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
            />
          </div>
        ) : null}

        <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
          사용자
          <select
            name="userId"
            defaultValue={filters.userId}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
          >
            <option value="">전체</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.label}{' '}
                {user.role === 'super_admin'
                  ? '(슈퍼 관리자)'
                  : user.role === 'admin'
                    ? '(관리자)'
                    : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
          상태
          <select
            name="status"
            defaultValue={filters.status}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
          >
            <option value="">전체</option>
            <option value="active">진행 중</option>
            <option value="completed">완료</option>
            <option value="needs_review">확인 필요</option>
          </select>
        </label>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          필터 적용
        </button>
        <a
          href="/dashboard"
          className="rounded-full border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50"
        >
          초기화
        </a>
      </div>
    </form>
  );
}

function StatusBadge({ status }: { status: 'active' | 'completed' | 'needs_review' }) {
  const styleMap: Record<'active' | 'completed' | 'needs_review', string> = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    completed: 'bg-slate-100 text-slate-700 border-slate-200',
    needs_review: 'bg-amber-50 text-amber-700 border-amber-200',
  } as const;

  const labelMap: Record<'active' | 'completed' | 'needs_review', string> = {
    active: '진행 중',
    completed: '완료',
    needs_review: '확인 필요',
  } as const;

  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${styleMap[status]}`}>
      {labelMap[status]}
    </span>
  );
}

function BarChart({
  title,
  description,
  data,
  emptyMessage,
}: {
  title: string;
  description: string;
  data: Array<{ label: string; value: number }>;
  emptyMessage: string;
}) {
  const maxValue = data.reduce((max, datum) => (datum.value > max ? datum.value : max), 0);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <header className="mb-4 flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500">{description}</p>
      </header>

      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500">{emptyMessage}</p>
      ) : (
        <div className="flex items-end gap-3">
          {data.map((datum) => {
            const height = maxValue > 0 ? Math.max(12, (datum.value / maxValue) * 120) : 12;
            return (
              <div key={datum.label} className="flex flex-1 flex-col items-center gap-2">
                <div
                  className="flex h-[140px] w-full items-end justify-center rounded-2xl bg-indigo-50"
                >
                  <div
                    className="w-5/6 rounded-2xl bg-indigo-500"
                    style={{ height: `${height}px` }}
                    aria-label={`${datum.label} ${datum.value}시간`}
                  />
                </div>
                <span className="text-xs font-medium text-gray-600">{datum.label}</span>
                <span className="text-xs text-gray-400">{datum.value.toFixed(1)}h</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SessionModal({ session, onClose }: { session: AdminSession; onClose: () => void }) {
  const router = useRouter();
  const [state, formAction] = useActionState<AdjustSessionState, FormData>(adjustSessionAction, {});
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (state.success) {
      startTransition(() => router.refresh());
    }
  }, [router, startTransition, state.success]);

  useEffect(() => {
    if (state.success) {
      const timer = window.setTimeout(onClose, 1200);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [state.success, onClose]);

  const defaultClockOut = session.clock_out_at
    ? toDateTimeLocal(session.clock_out_at)
    : toDateTimeLocal(new Date().toISOString());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 px-4 py-8 backdrop-blur-sm">
      <div className="relative w-full max-w-xl rounded-3xl bg-white p-6 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-sm text-gray-400 transition hover:text-gray-600"
        >
          닫기
        </button>
        <header className="mb-4">
          <h3 className="text-xl font-semibold text-gray-900">세션 상세</h3>
          <p className="text-sm text-gray-500">누락된 퇴근 시간을 수동으로 입력할 수 있습니다.</p>
        </header>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <DetailItem label="사용자">
            {session.user.display_name || session.user.email || '이름 없음'}
          </DetailItem>
          <DetailItem label="이메일">{session.user.email}</DetailItem>
          <DetailItem label="출근 시각">{formatDateTime(session.clock_in_at)}</DetailItem>
          <DetailItem label="퇴근 시각">
            {session.clock_out_at ? formatDateTime(session.clock_out_at) : '미입력'}
          </DetailItem>
          <DetailItem label="상태">
            <StatusBadge status={session.status} />
          </DetailItem>
          <DetailItem label="근무 시간">{formatDuration(session)}</DetailItem>
          <DetailItem label="비고">{session.note ?? '없음'}</DetailItem>
        </dl>

        <form action={formAction} className="mt-6 space-y-4">
          <input type="hidden" name="sessionId" value={session.id} />
          <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
            퇴근 시각 (수정)
            <input
              type="datetime-local"
              name="clockOutAt"
              defaultValue={defaultClockOut}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
            비고
            <textarea
              name="note"
              placeholder="변경 사유를 입력하세요"
              defaultValue={session.note ?? ''}
              className="min-h-[90px] rounded-xl border border-slate-200 px-3 py-2 text-sm text-gray-900"
            />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" name="resolveStatus" defaultChecked={session.status !== 'completed'} />
            상태를 완료로 설정
          </label>

          {state.error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{state.error}</p>
          ) : null}
          {state.success ? (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-600">{state.success}</p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
            >
              수정 적용
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50"
            >
              취소
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="text-sm text-gray-800">{children}</dd>
    </div>
  );
}

function toDateTimeLocal(isoString: string) {
  const date = new Date(isoString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatDateTime(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatDuration(session: AdminSession) {
  if (session.duration_minutes != null) {
    const hours = Math.floor(session.duration_minutes / 60);
    const minutes = session.duration_minutes % 60;
    if (hours > 0) {
      return `${hours}시간 ${minutes}분`;
    }
    return `${minutes}분`;
  }

  if (session.clock_out_at) {
    const ms = new Date(session.clock_out_at).getTime() - new Date(session.clock_in_at).getTime();
    const minutes = Math.max(0, Math.floor(ms / 60000));
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    if (hours > 0) {
      return `${hours}시간 ${remaining}분`;
    }
    return `${remaining}분`;
  }

  return '진행 중';
}

function formatWeekLabel(isoDate: string) {
  const date = new Date(isoDate);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}/${day}`;
}
