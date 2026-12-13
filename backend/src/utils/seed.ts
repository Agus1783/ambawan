import { nanoid } from 'nanoid';
import { db } from '../../prisma/db.js';
import { varchar } from './varchar.js';
import { PERMISSION_CATALOG } from './permissions.js';

/**
 * Seed data sistem (spec v2 §2.1, §2.2 + skema §18):
 * 7 industri sistem, 4 role bawaan sistem beserta izinnya, dan
 * template proyek sistem per bidang usaha beserta template tugasnya
 * (dipakai pemilih "Rekomendasi Template" saat buat project).
 *
 * Di skema SQL, INSERT seed ini ditulis sebagai komentar — desainnya
 * memang "di-seed oleh aplikasi saat pertama kali berjalan". Modul
 * ini mewujudkannya: dijalankan manual lewat `pnpm seed`.
 *
 * Idempotent: baris yang sudah ada dilewati, jadi aman dijalankan
 * berulang kali. ID memakai nilai tetap dari skema (`ind_software`,
 * `role_owner`, dst.) agar cocok dengan contoh di spec.
 */
const SYSTEM_INDUSTRIES: ReadonlyArray<{
  id: string;
  name: string;
  description: string;
}> = [
  {
    id: 'ind_software',
    name: 'Software House',
    description: 'Pengembangan perangkat lunak dan layanan IT',
  },
  {
    id: 'ind_pendidikan',
    name: 'Pendidikan',
    description: 'Sekolah, kampus, dan lembaga kursus',
  },
  {
    id: 'ind_kesehatan',
    name: 'Kesehatan',
    description: 'Klinik, rumah sakit, dan layanan kesehatan',
  },
  {
    id: 'ind_retail',
    name: 'Retail',
    description: 'Toko, distribusi, dan perdagangan',
  },
  {
    id: 'ind_manufaktur',
    name: 'Manufaktur',
    description: 'Pabrik dan produksi barang',
  },
  {
    id: 'ind_jasa',
    name: 'Jasa',
    description: 'Konsultan, agensi, dan layanan profesional',
  },
  { id: 'ind_lainnya', name: 'Lainnya', description: 'Bidang usaha lain' },
];

const SYSTEM_ROLES: ReadonlyArray<{
  id: string;
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    id: 'role_owner',
    name: 'OWNER',
    description: 'Pemilik workspace/proyek',
    // OWNER punya semua 25 izin katalog.
    permissions: PERMISSION_CATALOG.map((p) => p.permission),
  },
  {
    id: 'role_manager',
    name: 'MANAGER',
    description: 'Mengelola proyek dan tugas',
    permissions: [
      'workspace.view',
      'member.view',
      'project.create',
      'project.update',
      'project.delete',
      'project.view',
      'task.create',
      'task.update',
      'task.delete',
      'task.delegate',
      'task.update_status',
      'task.view',
      'attachment.upload',
      'attachment.delete',
      'comment.create',
      'dashboard.view',
      'analytics.view',
      'history.view',
    ],
  },
  {
    id: 'role_leader',
    name: 'DIVISION_LEADER',
    description: 'Mengelola tugas dan anggota dalam divisinya',
    permissions: [
      'workspace.view',
      'member.view',
      'member.invite',
      'task.create',
      'task.update',
      'task.delete',
      'task.delegate',
      'task.update_status',
      'task.view',
      'attachment.upload',
      'attachment.delete',
      'comment.create',
      'dashboard.view',
      'history.view',
    ],
  },
  {
    id: 'role_member',
    name: 'MEMBER',
    description: 'Mengerjakan tugas yang diberikan',
    permissions: [
      'workspace.view',
      'member.view',
      'task.update_status',
      'task.view',
      'attachment.upload',
      'comment.create',
      'dashboard.view',
      'history.view',
    ],
  },
];

/**
 * Template proyek sistem per bidang usaha (workspace_id null =
 * sistem). Tugasnya menjadi tugas biasa (status BACKLOG) saat
 * template diterapkan ke project baru; parentId menandai subtugas.
 */
export const SYSTEM_TEMPLATES: ReadonlyArray<{
  id: string;
  industryId: string;
  name: string;
  description: string;
  tasks: ReadonlyArray<{
    id: string;
    title: string;
    description?: string;
    priority: 'P1' | 'P2' | 'P3';
    parentId?: string;
  }>;
}> = [
  {
    id: 'tpl_absensi_siswa',
    industryId: 'ind_software',
    name: 'Aplikasi Absensi Siswa',
    description: 'Aplikasi pencatatan kehadiran siswa untuk sekolah',
    tasks: [
      { id: 'tt_absensi_kebutuhan', title: 'Analisis kebutuhan', priority: 'P1' },
      { id: 'tt_absensi_database', title: 'Desain database', priority: 'P1' },
      {
        id: 'tt_absensi_skema',
        title: 'Buat skema tabel siswa dan guru',
        priority: 'P2',
        parentId: 'tt_absensi_database',
      },
      { id: 'tt_absensi_uiux', title: 'Desain UI/UX', priority: 'P2' },
      { id: 'tt_absensi_backend', title: 'Implementasi backend API', priority: 'P1' },
      { id: 'tt_absensi_frontend', title: 'Implementasi frontend', priority: 'P2' },
      { id: 'tt_absensi_testing', title: 'Pengujian dan perbaikan bug', priority: 'P2' },
      { id: 'tt_absensi_deploy', title: 'Deployment', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_ecommerce',
    industryId: 'ind_software',
    name: 'Website E-Commerce',
    description: 'Toko online dengan katalog, keranjang, dan pembayaran',
    tasks: [
      { id: 'tt_ecom_riset', title: 'Riset pasar dan katalog produk', priority: 'P2' },
      { id: 'tt_ecom_uiux', title: 'Desain UI/UX', priority: 'P2' },
      { id: 'tt_ecom_katalog', title: 'Implementasi katalog dan keranjang', priority: 'P1' },
      { id: 'tt_ecom_bayar', title: 'Integrasi pembayaran', priority: 'P1' },
      { id: 'tt_ecom_testing', title: 'Pengujian transaksi', priority: 'P2' },
      { id: 'tt_ecom_deploy', title: 'Deployment dan monitoring', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_semester_baru',
    industryId: 'ind_pendidikan',
    name: 'Persiapan Semester Baru',
    description: 'Persiapan perkuliahan satu semester',
    tasks: [
      { id: 'tt_semester_jadwal', title: 'Susun jadwal kuliah', priority: 'P1' },
      { id: 'tt_semester_materi', title: 'Siapkan materi perkuliahan', priority: 'P1' },
      { id: 'tt_semester_tugas', title: 'Buat daftar tugas dan kuis', priority: 'P2' },
      { id: 'tt_semester_ujian', title: 'Atur jadwal ujian', priority: 'P2' },
    ],
  },
  {
    id: 'tpl_akreditasi',
    industryId: 'ind_pendidikan',
    name: 'Persiapan Akreditasi',
    description: 'Dokumen dan simulasi akreditasi program studi',
    tasks: [
      { id: 'tt_akre_dokumen', title: 'Kumpulkan dokumen kurikulum', priority: 'P1' },
      { id: 'tt_akre_borang', title: 'Susun borang akreditasi', priority: 'P1' },
      { id: 'tt_akre_simulasi', title: 'Simulasi visitasi', priority: 'P2' },
      { id: 'tt_akre_perbaikan', title: 'Perbaikan temuan simulasi', priority: 'P2' },
    ],
  },
  {
    id: 'tpl_klinik_baru',
    industryId: 'ind_kesehatan',
    name: 'Pembukaan Klinik Baru',
    description: 'Persiapan operasional klinik dari perizinan sampai promosi',
    tasks: [
      { id: 'tt_klinik_izin', title: 'Urus perizinan klinik', priority: 'P1' },
      { id: 'tt_klinik_rekrut', title: 'Rekrut tenaga medis', priority: 'P1' },
      { id: 'tt_klinik_rekam', title: 'Siapkan sistem rekam medis', priority: 'P2' },
      { id: 'tt_klinik_promosi', title: 'Promosi layanan', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_toko_baru',
    industryId: 'ind_retail',
    name: 'Pembukaan Toko Baru',
    description: 'Persiapan pembukaan cabang toko baru',
    tasks: [
      { id: 'tt_toko_lokasi', title: 'Survei lokasi', priority: 'P1' },
      { id: 'tt_toko_renovasi', title: 'Renovasi dan display toko', priority: 'P2' },
      { id: 'tt_toko_stok', title: 'Stok awal barang', priority: 'P1' },
      { id: 'tt_toko_rekrut', title: 'Rekrut kasir', priority: 'P2' },
      { id: 'tt_toko_opening', title: 'Grand opening', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_produk_baru',
    industryId: 'ind_manufaktur',
    name: 'Peluncuran Produk Baru',
    description: 'Dari desain produk sampai distribusi awal',
    tasks: [
      { id: 'tt_produk_desain', title: 'Riset dan desain produk', priority: 'P1' },
      { id: 'tt_produk_prototipe', title: 'Uji prototipe', priority: 'P1' },
      { id: 'tt_produk_lini', title: 'Siapkan lini produksi', priority: 'P2' },
      { id: 'tt_produk_qc', title: 'Quality control', priority: 'P2' },
      { id: 'tt_produk_distribusi', title: 'Distribusi awal', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_onboarding_klien',
    industryId: 'ind_jasa',
    name: 'Onboarding Klien Baru',
    description: 'Alur penerimaan klien jasa dari kickoff sampai laporan',
    tasks: [
      { id: 'tt_klien_kickoff', title: 'Kickoff meeting', priority: 'P1' },
      { id: 'tt_klien_proposal', title: 'Susun proposal dan kontrak', priority: 'P1' },
      { id: 'tt_klien_eksekusi', title: 'Eksekusi layanan', priority: 'P2' },
      { id: 'tt_klien_laporan', title: 'Laporan hasil', priority: 'P3' },
    ],
  },
  {
    id: 'tpl_proyek_umum',
    industryId: 'ind_lainnya',
    name: 'Proyek Umum',
    description: 'Kerangka dasar proyek apa pun',
    tasks: [
      { id: 'tt_umum_rencana', title: 'Perencanaan', priority: 'P1' },
      { id: 'tt_umum_laksana', title: 'Pelaksanaan', priority: 'P1' },
      { id: 'tt_umum_evaluasi', title: 'Evaluasi', priority: 'P2' },
    ],
  },
];

/**
 *
 */
export async function seedSystemData(): Promise<{
  industries: number;
  roles: number;
  permissions: number;
  templates: number;
  taskTemplates: number;
}> {
  let industries = 0;
  let roles = 0;
  let permissions = 0;
  let templates = 0;
  let taskTemplates = 0;

  for (const industry of SYSTEM_INDUSTRIES) {
    const existing = await db.orm.public.Industries.where((i) =>
      i.id.eq(varchar<26>(industry.id)),
    ).first();
    if (!existing) {
      await db.orm.public.Industries.create({
        id: varchar<26>(industry.id),
        name: varchar<100>(industry.name),
        description: industry.description,
        createdBy: null,
      });
      industries += 1;
    }
  }

  for (const role of SYSTEM_ROLES) {
    const existing = await db.orm.public.WorkspaceRoles.where((r) =>
      r.id.eq(varchar<26>(role.id)),
    ).first();
    if (!existing) {
      await db.orm.public.WorkspaceRoles.create({
        id: varchar<26>(role.id),
        workspaceId: null,
        name: varchar<100>(role.name),
        description: role.description,
        isSystem: true,
        createdBy: null,
      });
      roles += 1;
    }

    const existingPermissions = await db.orm.public.RolePermissions.where(
      (p) => p.roleId.eq(varchar<26>(role.id)),
    ).all();
    const have = new Set(
      existingPermissions.map((p) => p.permission as string),
    );
    for (const permission of role.permissions) {
      if (!have.has(permission)) {
        await db.orm.public.RolePermissions.create({
          id: varchar<26>(nanoid()),
          roleId: varchar<26>(role.id),
          permission: varchar<50>(permission),
        });
        permissions += 1;
      }
    }
  }

  for (const template of SYSTEM_TEMPLATES) {
    const existing = await db.orm.public.ProjectTemplates.where((t) =>
      t.id.eq(varchar<26>(template.id)),
    ).first();
    if (!existing) {
      await db.orm.public.ProjectTemplates.create({
        id: varchar<26>(template.id),
        industryId: varchar<26>(template.industryId),
        workspaceId: null,
        name: varchar<150>(template.name),
        description: template.description,
        createdBy: null,
      });
      templates += 1;
    }

    // Tugas template: induk dibuat sebelum subtugasnya (urutan data
    // di atas memang begitu), jadi parent_template_id selalu valid.
    for (const [index, task] of template.tasks.entries()) {
      const existingTask = await db.orm.public.TaskTemplates.where((t) =>
        t.id.eq(varchar<26>(task.id)),
      ).first();
      if (!existingTask) {
        await db.orm.public.TaskTemplates.create({
          id: varchar<26>(task.id),
          projectTemplateId: varchar<26>(template.id),
          parentTemplateId: task.parentId
            ? varchar<26>(task.parentId)
            : null,
          title: varchar<200>(task.title),
          description: task.description ?? null,
          priority: varchar<10>(task.priority),
          sortOrder: index + 1,
        });
        taskTemplates += 1;
      }
    }
  }

  return { industries, roles, permissions, templates, taskTemplates };
}
