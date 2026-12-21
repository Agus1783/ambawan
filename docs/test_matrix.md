# Matriks Skenario Pengujian — AmbaDo Sprint 1

Dokumen ini adalah tabel skenario pengujian AmbaDo yang disusun oleh
Peran 3 (QA, DevOps & Integration Specialist), awalnya untuk Tugas 3
Sprint 1 dan diperbarui pada Sprint 2 (Tugas 5, Integrasi End-to-End).
Per 22 Desember 2026 suite frontend berisi 130 skenario Vitest dan
suite backend 35 skenario node:test (26 lolos, 9 dilewati Tier B).
Isinya memetakan seluruh skenario uji otomatis yang benar-benar ada di
repositori, termasuk pencarian tugas server-side,
perkakas pemeriksa format kode (linter) yang dipakai, dan temuan yang
masih harus ditindaklanjuti.

- Repositori: https://github.com/Agus1783/ambawan
- Cabang kerja: `chore/devops-lint-setup`
- Cakupan Sprint 1: fondasi sistem dan autentikasi (registrasi, login,
  sesi JWT, RBAC), sesuai Milestone *Sprint 1 - Foundation & Auth*.

## 1. Perkakas Pemeriksa Format Kode (Linter)

| Area | Berkas konfigurasi | Aturan yang dipakai | Perintah |
| --- | --- | --- | --- |
| Frontend | `frontend/eslint.config.js` | ESLint 10 flat config: `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` (Vite) | `pnpm lint` di `frontend/` |
| Backend | `backend/eslint.config.js` | ESLint 10 flat config: `@eslint/js` recommended, `eslint-config-google`, `eslint-plugin-jsdoc` (`jsdoc/require-jsdoc`), `@typescript-eslint` | `pnpm eslint` di `backend/` |

Catatan penting:

- Di backend, skrip `pnpm lint` saat ini menjalankan `tsc --noEmit`
  (pemeriksaan tipe), sedangkan ESLint dijalankan lewat skrip terpisah
  `pnpm eslint`. Akibatnya, job CI backend menjalankan pemeriksaan tipe,
  lint, test, dan build, tetapi aturan ESLint backend belum menjadi
  gerbang otomatis di CI. Ini temuan tindak lanjut nomor 1 di Bagian 5.
- Prettier belum dipasang di frontend maupun backend; format kode saat
  ini dijaga oleh aturan ESLint saja.
- Konfigurasi ESLint backend masih memuat impor ganda (`@eslint/js`
  diimpor dua kali sebagai `js` dan `pluginJs`, dan rekomendasi
  `typescript-eslint` disebar dua kali). Konfigurasi tetap terbaca,
  tetapi perlu dirapikan. Ini temuan tindak lanjut nomor 2 di Bagian 5.

## 2. Struktur Test Suite

| Area | Kerangka uji | Lokasi | Perintah |
| --- | --- | --- | --- |
| Frontend | Vitest 5 + Testing Library (React, user-event, jest-dom) | `frontend/tests/` (9 berkas, 120 skenario) | `pnpm test` di `frontend/` |
| Backend | `node:test` bawaan Node.js dijalankan lewat `tsx` | `backend/tests/` (2 berkas, 25 skenario) | `pnpm test` di `backend/` |

Seluruh test dijalankan otomatis oleh GitHub Actions
(`.github/workflows/ci.yml`) pada setiap Pull Request ke `master`, dan
hasilnya dirangkum oleh status check wajib `pipeline-gate` pada aturan
Branch Protection. Pull Request tidak dapat di-merge sebelum
`pipeline-gate` hijau dan mendapat minimal 1 approval.

Test backend terbagi dua tingkat:

- **Tier A (tanpa database):** 16 skenario selalu berjalan di CI
  (6 skenario kontrak Prisma + 10 skenario smoke HTTP).
- **Tier B (butuh `DATABASE_URL`):** 9 skenario isolasi workspace hanya
  berjalan bila database uji tersedia; tanpa `DATABASE_URL` kesembilan
  skenario ini dilewati (*skipped*), bukan gagal.

## 3. Matriks Skenario Frontend (120 skenario)

| ID | Berkas | Kelompok skenario | Jumlah | Jenis |
| --- | --- | --- | ---: | --- |
| FE-01 | `tests/LoginForm.test.tsx` | Render input email/password dan tombol Login, menyimpan ketikan, memanggil `login` dengan kredensial, memanggil `login` dengan string kosong saat form kosong | 4 | Positif + batas |
| FE-02 | `tests/RegisterForm.test.tsx` | Render input nama/email/password dan tombol Register, menyimpan ketikan, memanggil `register` dengan data form | 3 | Positif |
| FE-03 | `tests/api.test.ts` — api client (auth) | Login sukses menyimpan `accessToken`, login gagal 401 melempar `ApiError` tanpa menyimpan token, register tidak menyimpan token, header `Authorization: Bearer`, 401 menghapus token dan memanggil `onUnauthorized`, kegagalan jaringan menjadi `NETWORK_ERROR`, pemetaan pesan error ke Bahasa Indonesia | 7 | Positif + negatif |
| FE-04 | `tests/api.test.ts` — workspace & industri | Daftar/buat/detail workspace, penolakan workspace kedua (`WORKSPACE_LIMIT_REACHED`), daftar/buat industri, saran proyek per industri | 7 | Positif + negatif |
| FE-05 | `tests/api.test.ts` — proyek & template | Daftar/buat/detail/hapus proyek, `apply_task_template`, daftar template, pratinjau tugas template, daftar anggota proyek, pesan error proyek/template tidak ditemukan | 9 | Positif + negatif |
| FE-06 | `tests/api.test.ts` — tugas | Daftar tugas (termasuk filter `project_id`), buat/detail tugas, pemetaan relasi bersarang ke field datar, relasi `null` (deadline kosong), pesan error tugas/pengguna/divisi | 8 | Positif + negatif + batas |
| FE-07 | `tests/api.test.ts` — status, subtask, delegasi | Ubah status tugas, daftar/buat subtask, delegasi ke pengguna dan ke divisi, hapus tugas, pesan error status/delegasi tidak valid | 7 | Positif + negatif |
| FE-08 | `tests/api.test.ts` — divisi, anggota, undangan, lampiran, komentar | CRUD divisi dan ketua divisi, daftar anggota, ubah role, keluarkan anggota, daftar role, undangan (buat/kirim ulang), riwayat tugas, unggah/hapus lampiran (termasuk penolakan berkas terlalu besar), komentar (daftar/buat/hapus), pesan error terkait | 21 | Positif + negatif |
| FE-09 | `tests/api.test.ts` — dashboard & users | Ringkasan dashboard, statistik tugas dengan dan tanpa filter, detail pengguna, penolakan 404 pengguna, daftar tugas per penanggung jawab | 6 | Positif + negatif |
| FE-10 | `tests/helpers.test.ts` | `userName`, `divisionName`, `projectName` (id dikenal, `null`, tidak dikenal), `formatFileSize` (KB/MB/pembulatan), `isOverdue` (deadline lewat/besok, status selesai/batal) | 15 | Positif + batas |
| FE-11 | `tests/taskTable.test.tsx` | Varian dark-mode kartu tabel, klik baris memanggil `onSelectTask`, nama proyek dan penanggung jawab tampil dari data API | 3 | Positif |
| FE-12 | `tests/ui.test.tsx` | Komponen `Chip`, `StatusChip`, `ProgressBar` (termasuk pembatasan persen 0–100), `StatCard`, `Modal` (tutup lewat tombol/backdrop, tidak tertutup saat area dalam diklik), `Donut` | 14 | Positif + batas |
| FE-13 | `tests/useInput.test.ts` | Nilai awal, nilai kosong tanpa nilai awal, ubah nilai lewat `setValue` dan `handleChange` | 4 | Positif + batas |
| FE-14 | `tests/useTaskFilter.test.ts` | Tanpa filter, saring judul (case-insensitive), status + prioritas, divisi, paginasi 6 item, halaman kembali ke 1 saat filter berubah | 6 | Positif + batas |
| FE-15 | `tests/workspace.test.ts` | Simpan/baca/hapus workspace aktif, resolusi id tersimpan (masih ada, sudah tidak ada, belum ada workspace), pemetaan role sistem dan role kustom, label role Bahasa Indonesia | 6 | Positif + batas |

## 4. Matriks Skenario Backend (25 skenario)

| ID | Berkas | Kelompok skenario | Jumlah | Jenis |
| --- | --- | --- | ---: | --- |
| BE-01 | `tests/contract.test.ts` — artefak Prisma | `contract.prisma` mendeklarasikan 7 model, `contract.json` valid dengan 7 model yang sama, `contract.d.ts` ada dan tidak kosong, `prisma.config.ts` menunjuk contract yang benar, database client tersedia | 5 | Positif |
| BE-02 | `tests/contract.test.ts` — dokumentasi environment | `.env.example` mendokumentasikan `DATABASE_URL` | 1 | Positif |
| BE-03 | `tests/smoke.test.ts` — smoke HTTP (Tier A) | `GET /api/v1/health` 200, route tak dikenal 404 `NOT_FOUND`, `GET /permissions` tanpa token dan token sampah 401, token valid 200 dengan katalog 25 izin, login body kosong 422, register email tidak valid 422, login Google tanpa `id_token` 422, `GET /industries` dan `GET /auth/me` mengikuti ketersediaan DB | 10 | Positif + negatif |
| BE-04 | `tests/smoke.test.ts` — isolasi workspace (Tier B) | Seed data sistem idempotent, dua pengguna terdaftar dan login, workspace kedua ditolak 409, bukan anggota ditolak 403 pada workspace/dashboard dan 404 pada detail pengguna, pemilik workspace dapat mengakses, isolasi dua arah antar-workspace, industri dan profil dengan DB | 9 | Positif + negatif |

## 5. Cakupan Fokus Sprint 1 (Autentikasi & Fondasi)

Skenario yang langsung membuktikan fondasi autentikasi Sprint 1:

- **Form klien:** FE-01 (Login, 4 skenario) dan FE-02 (Register,
  3 skenario) membuktikan komponen modular halaman autentikasi.
- **Sesi JWT di klien:** FE-03 membuktikan token disimpan hanya setelah
  login sukses, dikirim sebagai header Bearer, dan dihapus saat server
  menjawab 401.
- **Validasi dan penolakan di server:** BE-03 membuktikan penolakan
  tanpa token (401), token tidak valid (401), dan body tidak valid
  (422) untuk login, register, dan login Google.
- **RBAC dan isolasi:** katalog 25 izin (BE-03) serta isolasi
  workspace antar-pengguna (BE-04) membuktikan pembatasan hak akses.
- **Fondasi data:** BE-01 dan BE-02 membuktikan artefak kontrak Prisma
  dan dokumentasi variabel lingkungan konsisten.

## 6. Temuan dan Tindak Lanjut

1. **ESLint backend belum menjadi gerbang CI.** Skrip `pnpm lint` di
   backend menjalankan `tsc --noEmit`; ESLint berjalan lewat skrip
   terpisah `pnpm eslint` dan belum dipanggil workflow CI. Saat log
   bukti linter diambil pada 11 Desember 2026, ditemukan pula skrip
   `eslint` di `backend/package.json` memanggil dirinya sendiri
   (`"eslint": "pnpm eslint ."`), sehingga perintah berputar tanpa
   henti; skrip itu diperbaiki menjadi `"eslint": "eslint ."` pada
   Pull Request yang sama dengan dokumen ini. Tindak lanjut: tambahkan
   langkah ESLint backend ke `.github/workflows/ci.yml` atau satukan
   skrip lint, setelah temuan nomor 2 dirapikan.
2. **Konfigurasi ESLint backend awalnya tidak dapat dimuat sama
   sekali.** Plugin `@typescript-eslint` didefinisikan dua kali
   (manual dan lewat rekomendasi `typescript-eslint`), `@eslint/js`
   diimpor dua kali, dan berkas itu mengimpor paket `globals` serta
   `typescript-eslint` yang bukan dependensi langsung backend —
   pada instalasi bersih, ESLint berhenti dengan `ConfigError`
   sebelum memeriksa satu baris kode pun. Konfigurasi ditulis ulang
   pada Pull Request yang sama dengan dokumen ini: hanya memakai
   dependensi langsung, tiap rekomendasi dimuat sekali, dan aturan
   gaya diselaraskan dengan kode yang sudah berjalan di tim
   (indentasi 2 spasi, operator ternary di awal baris, batas baris
   100 karakter, `Router()` bukan konstruktor). Hasil akhirnya
   **0 error dan 151 warning**: 85 warning JSDoc yang belum lengkap
   dan 66 warning tanda kutip ganda, keduanya dicatat sebagai utang
   terdokumentasi untuk dibereskan bertahap, bukan disembunyikan.
   Pemeriksaan pertama ini juga menemukan dan memperbaiki tiga
   masalah kode nyata: impor `AuthenticationError` yang tidak
   terpakai, penugasan `parentTask` yang tidak pernah dibaca, dan
   nama konstruktor `pgClientCtor` yang melanggar konvensi.
3. **Prettier belum dipasang.** Format kode dijaga ESLint saja; bila tim
   menginginkan pemformat otomatis, tambahkan Prettier beserta aturan
   integrasinya di kedua sisi.
4. **Peer code review berkomentar inline belum berjalan.** Seluruh
   approval Pull Request sampai 11 Desember 2026 diberikan tanpa
   komentar pada baris kode. Mulai Tugas 3, setiap review wajib memuat
   minimal 2 komentar inline yang menyentuh logika, keamanan, atau
   struktur kode sebelum status Approve diberikan.

## 7. Cara Menjalankan

```bash
# Frontend: lint + test
cd frontend
pnpm install
pnpm lint
pnpm test

# Backend: pemeriksaan tipe, ESLint, test
cd backend
pnpm install
pnpm lint        # tsc --noEmit
pnpm eslint      # ESLint
pnpm test        # Tier A selalu jalan; Tier B butuh DATABASE_URL
```
