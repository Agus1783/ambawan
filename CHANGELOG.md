# Changelog

Seluruh perubahan penting pada proyek **Ambawan** didokumentasikan pada berkas ini.
Format mengacu pada [Keep a Changelog](https://keepachangelog.com/) dan [Semantic Versioning](https://semver.org/).

## [1.0.1] - 2026-12-16
### Fixed
- Integrasi pemantauan galat produksi menggunakan Sentry pada frontend dan backend.
- Perbaikan minor pada konfigurasi dependensi dan stabilitas antarmuka.
- Penambahan keamanan

## [1.0.0] - 2026-12-14
### Added (Fitur Baru)
- Modul autentikasi pengguna aman menggunakan enkripsi password (`bcrypt`) dan JSON Web Token (`JWT`).
- Otorisasi berbasis peran (*Role-Based Access Control*) untuk **Administrator** dan **Pengguna Umum**.
- Modul manajemen CRUD data utama aplikasi **[nama domain/fitur utama Ambawan]** yang terintegrasi dengan basis data cloud.
- Fitur pencarian kata kunci, penyaringan kategori (*filter*), dan paginasi data.
- Integrasi unggah gambar/media ke *cloud object storage* dengan validasi tipe berkas dan ukuran maksimum.
- Dasbor ringkasan statistik dan pemantauan status transaksi/aktivitas operasional.
- Pemantauan galat *real-time* di lingkungan produksi menggunakan Sentry SDK.

### Security & DevOps
- Aktivasi fitur keamanan repositori GitHub (*Dependency Graph*, *Dependabot Alerts*, *Dependabot Security Updates*, dan *Secret Protection / Push Protection*).
- Remediasi kerentanan dependensi pustaka pihak ketiga pada `frontend` dan `backend`.
- Penguatan konfigurasi keamanan server produksi (pembatasan kebijakan CORS hanya untuk domain produksi resmi, *HTTP Security Headers*, serta validasi & sanitasi input).
- Otomasi *pipeline* Continuous Integration (Linting & Testing) dan Continuous Deployment via GitHub Actions.
