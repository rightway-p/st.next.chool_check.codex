import type { Tables } from './database';

export type AttendanceSession = Tables<'work_sessions'>;

export type TodaySession = Tables<'work_sessions'> & {
  display_name: string | null;
  role: 'member' | 'admin' | 'super_admin';
};

export interface AttendanceStatus {
  status: 'active' | 'idle';
  activeSession: AttendanceSession | null;
  todaySessions: TodaySession[];
}
