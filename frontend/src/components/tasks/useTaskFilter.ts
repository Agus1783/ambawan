/**
 * Filter + paginasi daftar task (Tahap 2 langkah 4: pecahan TasksPage).
 *
 * Filter status/prioritas/divisi dan paginasi 6 item per halaman.
 * Pencarian kata kunci tidak lagi di sini: sejak Tugas 5 pencarian
 * dilakukan server-side (parameter `search`, ILIKE judul/deskripsi)
 * dengan debounce di halaman Detail Project.
 * Mengubah filter apa pun mengembalikan halaman ke 1.
 */
import { useMemo, useState } from 'react';
import type { Priority, Task, TaskStatus } from '../../interfaces/types';

const PAGE_SIZE = 6;

export function useTaskFilter(tasks: Task[]) {
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');
  const [divisionFilter, setDivisionFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        const matchStatus = statusFilter === 'ALL' || t.status === statusFilter;
        const matchPriority =
          priorityFilter === 'ALL' || t.priority === priorityFilter;
        const matchDivision =
          divisionFilter === 'ALL' || t.divisionId === divisionFilter;
        return matchStatus && matchPriority && matchDivision;
      }),
    [tasks, statusFilter, priorityFilter, divisionFilter],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const resetPage = () => setPage(1);

  return {
    statusFilter,
    setStatusFilter,
    priorityFilter,
    setPriorityFilter,
    divisionFilter,
    setDivisionFilter,
    page,
    setPage,
    resetPage,
    filtered,
    pageItems,
    totalPages,
    safePage,
  };
}
