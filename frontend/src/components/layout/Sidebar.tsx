import type { PageId, RoleName } from '../../interfaces/types';
import type { PublicUser } from '../../utils/api';

const NAV: { id: PageId; label: string; roles: RoleName[] }[] = [
  { id: 'dashboard', label: 'Dashboard', roles: ['ADMIN', 'OWNER', 'MANAGER', 'DIVISION_LEADER', 'MEMBER'] },
  { id: 'workspace', label: 'Workspace', roles: ['ADMIN', 'OWNER', 'MANAGER', 'DIVISION_LEADER', 'MEMBER'] },
  { id: 'projects', label: 'Project', roles: ['ADMIN', 'OWNER', 'MANAGER'] },
  { id: 'myTasks', label: 'Tugas Saya', roles: ['ADMIN', 'OWNER', 'MANAGER', 'DIVISION_LEADER', 'MEMBER'] },
];

// Menu aktif: Detail Project/Tugas dianggap bagian menu Project.
function isNavActive(navId: PageId, page: PageId): boolean {
  return (
    page === navId ||
    (navId === 'projects' && (page === 'projectDetail' || page === 'taskDetail'))
  );
}

export function Sidebar({
  page,
  role,
  user,
  roleLabel,
  onNavigate,
}: {
  page: PageId;
  role: RoleName;
  /** User yang sedang login (dari GET /auth/me). */
  user: PublicUser;
  /** Label role user di workspace aktif — nilai yang sama dengan yang dipakai Topbar, supaya tidak ada dua versi role. */
  roleLabel: string | null;
  onNavigate: (page: PageId) => void;
}) {
  return (
    <aside className="hidden lg:flex w-65 shrink-0 flex-col gap-5 bg-white dark:bg-[#262626] border-r-[3px] border-black dark:border-mk-bg p-5 sticky top-0 h-screen">
      <div className="flex items-center gap-2.5">
        <div className="w-11 h-11 bg-mk-yellow border-[3px] border-black dark:border-mk-bg rounded-full flex items-center justify-center font-black text-xl shadow-brutal-sm dark:shadow-brutal-sm-light text-black">
          A
        </div>
        <div>
          <div className="font-black text-[22px] uppercase">Ambado</div>
          <div className="font-mk-mono text-[10px] tracking-[0.18em] text-mk-muted dark:text-[#a3a3a3] uppercase">Task Management</div>
        </div>
      </div>

      <nav className="flex flex-col gap-2">
        <span className="font-mk-mono text-[10px] tracking-[0.2em] text-mk-muted dark:text-[#a3a3a3] uppercase">Navigasi</span>
        {NAV.filter((n) => n.roles.includes(role)).map((n) => (
          <button
            key={n.id}
            type="button"
            className={`text-left border-2 border-black dark:border-mk-bg rounded-lg px-3 py-2.5 font-bold shadow-[2px_2px_0_#111] dark:shadow-[2px_2px_0_#f5f5f0] hover:bg-mk-yellow-soft ${isNavActive(n.id, page) ? 'bg-mk-yellow text-black' : 'bg-white dark:bg-[#2d2d2d]'}`}
            onClick={() => onNavigate(n.id)}
          >
            {n.label}
          </button>
        ))}
      </nav>

      {/* Info akun di bawah sidebar — satu-satunya tempat info akun
          tampil. Topbar tidak menampilkan nama/email user, supaya
          tidak ada duplikasi. Tombol tema + keluar ada di Topbar. */}
      <div className="mt-auto border-t-2 border-dashed border-black dark:border-mk-bg pt-3">
        <div className="font-extrabold uppercase break-words">{user.name}</div>
        <div className="font-mk-mono text-[11px] text-mk-muted dark:text-[#a3a3a3] tracking-[0.12em] break-all">{user.email}</div>
        {roleLabel && (
          <div className="font-mk-mono text-[11px] text-mk-muted dark:text-[#a3a3a3] tracking-[0.12em]">{roleLabel}</div>
        )}
      </div>
    </aside>
  );
}

// Navigasi bawah untuk layar sempit (< lg): sidebar disembunyikan di
// ukuran ini, jadi tanpa bilah ini pengguna tidak bisa pindah menu
// sama sekali setelah login (temuan cek e2e 2026-12-13).
export function MobileNav({
  page,
  role,
  onNavigate,
}: {
  page: PageId;
  role: RoleName;
  onNavigate: (page: PageId) => void;
}) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex gap-2 bg-white dark:bg-[#262626] border-t-[3px] border-black dark:border-mk-bg px-3 py-2.5"
    >
      {NAV.filter((n) => n.roles.includes(role)).map((n) => (
        <button
          key={n.id}
          type="button"
          aria-current={isNavActive(n.id, page) ? 'page' : undefined}
          className={`flex-1 border-2 border-black dark:border-mk-bg rounded-lg px-2 py-2 font-bold text-[12px] uppercase shadow-[2px_2px_0_#111] dark:shadow-[2px_2px_0_#f5f5f0] ${isNavActive(n.id, page) ? 'bg-mk-yellow text-black' : 'bg-white dark:bg-[#2d2d2d]'}`}
          onClick={() => onNavigate(n.id)}
        >
          {n.label}
        </button>
      ))}
    </nav>
  );
}
