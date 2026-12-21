import { describe, expect, it } from 'vitest';
import type { Task } from '../src/interfaces/types';
import { formatFileSize, isOverdue } from '../src/utils/helpers';

describe('formatFileSize', () => {
  it('menampilkan KB untuk ukuran di bawah 1 MB', () => {
    expect(formatFileSize(245760)).toBe('240 KB');
  });

  it('menampilkan MB dengan satu desimal untuk ukuran 1 MB ke atas', () => {
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MB');
  });

  it('membulatkan KB ke bilangan bulat terdekat', () => {
    expect(formatFileSize(1536)).toBe('2 KB');
  });
});

describe('isOverdue', () => {
  // Tanggal relatif terhadap hari ini: 'hari ini' dihitung dinamis di
  // helpers (sebelumnya hardcode 2026-11-04 dari era mock).
  const shiftDays = (days: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
  };

  const base: Task = {
    id: 'tsk_x',
    projectId: 'prj_01',
    parentTaskId: null,
    title: 'Contoh',
    description: '',
    status: 'ASSIGNED',
    priority: 'P3',
    deadline: shiftDays(-1),
    divisionId: null,
    assigneeId: null,
  };

  it('true untuk deadline kemarin dan status belum selesai', () => {
    expect(isOverdue(base)).toBe(true);
  });

  it('false untuk deadline besok', () => {
    expect(isOverdue({ ...base, deadline: shiftDays(1) })).toBe(false);
  });

  it('false untuk task COMPLETED meski deadline lewat', () => {
    expect(isOverdue({ ...base, status: 'COMPLETED' })).toBe(false);
  });

  it('false untuk task CANCELLED meski deadline lewat', () => {
    expect(isOverdue({ ...base, status: 'CANCELLED' })).toBe(false);
  });
});
