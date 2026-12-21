import type { Task } from "../interfaces/types";

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

/** Tanggal hari ini (waktu lokal) sebagai `YYYY-MM-DD` untuk perbandingan deadline. */
function todayString(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isOverdue(t: Task): boolean {
  return (
    t.deadline < todayString() &&
    t.status !== 'COMPLETED' &&
    t.status !== 'CANCELLED'
  );
}
