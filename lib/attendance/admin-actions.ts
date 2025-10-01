'use server';

import { redirect } from 'next/navigation';

import { revalidatePath } from 'next/cache';

import { createSupabaseServerClient } from '@/lib/supabase/server';
import { deleteUser, requireAdminRole, updateUserRole } from './admin';

export interface AdjustSessionState {
  error?: string;
  success?: string;
}

export interface ManageUserState {
  error?: string;
  success?: string;
}

function getFormValue(formData: FormData, key: string) {
  const value = formData.get(key);
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}

export async function adjustSessionAction(
  _prevState: AdjustSessionState,
  formData: FormData,
): Promise<AdjustSessionState> {
  const sessionId = getFormValue(formData, 'sessionId');
  const clockOutAtInput = getFormValue(formData, 'clockOutAt');
  const note = getFormValue(formData, 'note');
  const shouldResolve = formData.get('resolveStatus') === 'on';

  if (!sessionId) {
    return { error: '세션 ID가 누락되었습니다.' };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    return { error: '세션 정보를 확인할 수 없습니다.' };
  }

  if (!session) {
    redirect('/login');
  }

  const role = await requireAdminRole(session.user.id);
  if (role !== 'admin') {
    return { error: '관리자 권한이 필요합니다.' };
  }

  let clockOutAtIso: string | null = null;
  if (clockOutAtInput) {
    const parsed = Date.parse(clockOutAtInput);
    if (Number.isNaN(parsed)) {
      return { error: '퇴근 시간 형식이 올바르지 않습니다.' };
    }
    clockOutAtIso = new Date(parsed).toISOString();
  }

  const updatePayload: Record<string, unknown> = {};
  if (clockOutAtIso) {
    updatePayload.clock_out_at = clockOutAtIso;
  }

  if (shouldResolve) {
    updatePayload.status = 'completed';
  }

  if (note) {
    updatePayload.note = note;
  }

  if (Object.keys(updatePayload).length === 0) {
    return { error: '수정할 항목을 입력해주세요.' };
  }

  const { data: updatedSession, error: updateError } = await supabase
    .from('work_sessions')
    .update(updatePayload)
    .eq('id', sessionId)
    .select('user_id, clock_in_at, clock_out_at, duration_minutes')
    .single();

  if (updateError) {
    console.error('Failed to adjust session', updateError);
    return { error: '세션을 수정하는 중 오류가 발생했습니다.' };
  }

  if (clockOutAtIso) {
    await supabase
      .from('work_logs')
      .insert({
        session_id: sessionId,
        user_id: updatedSession?.user_id,
        action: 'manual_adjust',
        note: note || null,
      });
  }

  return { success: '세션 정보가 업데이트되었습니다.' };
}

export async function updateUserRoleAction(
  _prevState: ManageUserState,
  formData: FormData,
): Promise<ManageUserState> {
  const targetUserId = getFormValue(formData, 'userId');
  const role = getFormValue(formData, 'role') as 'member' | 'admin' | 'super_admin';

  if (!targetUserId || !role) {
    return { error: '사용자와 역할을 선택해주세요.' };
  }

  if (!['member', 'admin', 'super_admin'].includes(role)) {
    return { error: '지원하지 않는 역할입니다.' };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  try {
    const currentRole = await requireAdminRole(session.user.id);

    if (currentRole !== 'super_admin') {
      return { error: '역할 변경은 슈퍼 관리자만 수행할 수 있습니다.' };
    }

    await updateUserRole(targetUserId, role);
    revalidatePath('/dashboard');
    return { success: '사용자 역할이 업데이트되었습니다.' };
  } catch (error) {
    console.error('Failed to update user role', error);
    if ((error as Error).message === 'Unauthorized') {
      return { error: '역할 변경 권한이 없습니다.' };
    }
    return { error: '역할을 변경하는 중 문제가 발생했습니다.' };
  }
}

export async function deleteUserAction(
  _prevState: ManageUserState,
  formData: FormData,
): Promise<ManageUserState> {
  const targetUserId = getFormValue(formData, 'userId');

  if (!targetUserId) {
    return { error: '삭제할 사용자를 선택해주세요.' };
  }

  const supabase = createSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect('/login');
  }

  try {
    const currentRole = await requireAdminRole(session.user.id);

    if (currentRole !== 'super_admin') {
      return { error: '사용자 삭제는 슈퍼 관리자만 수행할 수 있습니다.' };
    }

    if (targetUserId === session.user.id) {
      return { error: '본인 계정은 삭제할 수 없습니다.' };
    }

    await deleteUser(targetUserId);
    revalidatePath('/dashboard');
    return { success: '사용자가 삭제되었습니다.' };
  } catch (error) {
    console.error('Failed to delete user', error);
    if ((error as Error).message === 'Unauthorized') {
      return { error: '사용자 삭제 권한이 없습니다.' };
    }
    return { error: '사용자를 삭제하는 중 문제가 발생했습니다.' };
  }
}
