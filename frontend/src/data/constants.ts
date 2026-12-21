import type {
  Priority,
  RoleName,
  TaskStatus,
} from '../interfaces/types';

/** Label tampilan peran workspace. */
export const ROLE_LABELS: Record<RoleName, string> = {
  ADMIN: 'Administrator',
  OWNER: 'Owner',
  MANAGER: 'Manager',
  DIVISION_LEADER: 'Ketua Divisi',
  MEMBER: 'Anggota',
};

/** Label tampilan status tugas. */
export const STATUS_LABELS: Record<TaskStatus, string> = {
  BACKLOG: 'Backlog',
  ASSIGNED: 'Ditugaskan',
  IN_PROGRESS: 'Dikerjakan',
  REVIEW: 'Review',
  COMPLETED: 'Selesai',
  BLOCKED: 'Terhambat',
  CANCELLED: 'Dibatalkan',
};

/** Kelas warna chip per status tugas (neo-brutalist soft palette). */
export const STATUS_CHIP: Record<TaskStatus, string> = {
  BACKLOG: '',
  ASSIGNED: 'bg-mk-blue-soft',
  IN_PROGRESS: 'bg-mk-yellow-soft',
  REVIEW: 'bg-mk-pink-soft',
  COMPLETED: 'bg-mk-green-soft',
  BLOCKED: 'bg-mk-red-soft',
  CANCELLED: '',
};

/** Label tampilan prioritas tugas. */
export const PRIORITY_LABELS: Record<Priority, string> = {
  P1: 'P1 - Mendesak',
  P2: 'P2 - Penting',
  P3: 'P3 - Normal',
};
