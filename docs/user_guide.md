# Panduan Pengguna (User Guide) — Aplikasi Ambawan v1.0.0

Dokumen ini merupakan panduan operasional bagi pengguna akhir dalam mengakses dan menggunakan aplikasi **Ambawan** pada lingkungan produksi.

---

## 1. Pendahuluan & Akses Sistem

### 1.1 Tentang Aplikasi
**Ambawan** adalah aplikasi berbasis web yang dirancang untuk **[jelaskan fungsi utama aplikasi secara ringkas dalam 1–2 kalimat, misalnya: mempermudah pengelolaan dan pemesanan layanan/produk secara daring]**.

### 1.2 Cara Mengakses Aplikasi
1. Buka peramban (*browser*) modern seperti Google Chrome, Mozilla Firefox, Microsoft Edge, atau Safari pada perangkat komputer maupun ponsel.
2. Kunjungi tautan aplikasi produksi resmi di: **[https://url-produksi-ambawan.app]**
3. Pastikan koneksi internet aktif agar seluruh data dan gambar dapat dimuat dengan optimal.

> **Catatan:** Jangan pernah membagikan kata sandi akun Anda kepada pihak lain.

---

## 2. Panduan Peran Pengguna Umum (User / Customer)

### 2.1 Registrasi Akun Baru
1. Pada halaman utama, klik tombol **Daftar** (*Register*).
2. Isi formulir pendaftaran yang tersedia (Nama Lengkap, Alamat Email aktif, dan Kata Sandi).
3. Klik tombol **Buat Akun** untuk menyelesaikan pendaftaran.
4. Sistem akan mengarahkan Anda ke halaman masuk (*Login*) setelah akun berhasil dibuat.

### 2.2 Masuk ke Sistem (Login)
1. Buka halaman **Masuk** (*Login*).
2. Masukkan **Email** dan **Kata Sandi** yang telah terdaftar.
3. Klik tombol **Masuk**. Jika kredensial valid, Anda akan diarahkan ke beranda pengguna.

![Halaman Login Ambawan](./screenshots/01-login-page.png)

### 2.3 Menjelajahi, Mencari, dan Menyaring Data
1. Buka menu **Beranda** atau **Katalog / Daftar [Nama Item]**.
2. Gunakan kolom **Pencarian** untuk mengetikkan kata kunci yang dicari.
3. Gunakan opsi **Filter Kategori** untuk menyaring daftar berdasarkan kategori tertentu.
4. Klik salah satu item untuk melihat informasi detailnya.

![Halaman Jelajah dan Pencarian](./screenshots/02-explore-search.png)

### 2.4 Melakukan Transaksi / Aktivitas Utama
1. Pada halaman detail item, periksa informasi yang ditampilkan lalu klik tombol **[Nama Aksi Utama, misal: Pesan Sekarang / Ajukan / Simpan]**.
2. Lengkapi detail formulir transaksi yang diminta dan periksa kembali ringkasan data.
3. Klik tombol **Konfirmasi / Kirim**.
4. Pantau perkembangan status transaksi Anda melalui menu **Riwayat / Pesanan Saya**.

![Halaman Transaksi Pengguna](./screenshots/03-user-transaction.png)

---

## 3. Panduan Peran Administrator (Admin)

### 3.1 Membaca Metrik Dasbor Admin
1. Masuk menggunakan akun dengan hak akses **Administrator**.
2. Buka halaman **Dashboard Admin**.
3. Periksa kartu ringkasan statistik di bagian atas (misalnya total pengguna, total item aktif, dan ringkasan transaksi) untuk memantau kondisi operasional sistem secara langsung.

![Dashboard Administrator](./screenshots/04-admin-dashboard.png)

### 3.2 Mengelola Data Master (Tambah, Ubah, Hapus, & Unggah Foto)
1. Buka menu **Manajemen [Nama Data Master]** pada panel navigasi Admin.
2. **Menambah Data Baru:**
   - Klik tombol **+ Tambah Data**.
   - Isi seluruh kolom wajib dan unggah gambar pendukung (format `.jpg`/`.png`/`.webp` sesuai batas ukuran yang ditentukan).
   - Klik **Simpan**.
3. **Mengubah Data:**
   - Pilih data pada tabel, lalu klik tombol **Edit**.
   - Perbarui informasi atau ganti foto yang diperlukan, lalu klik **Simpan Perubahan**.
4. **Menghapus Data:**
   - Klik tombol **Hapus** pada baris data yang dipilih, lalu konfirmasi pada dialog peringatan.

![Manajemen Data Master Admin](./screenshots/05-admin-crud.png)

### 3.3 Mengelola Status Transaksi / Permintaan Pengguna
1. Buka menu **Manajemen Transaksi** pada panel Admin.
2. Tinjau daftar transaksi masuk beserta detail penggunanya.
3. Ubah status transaksi (misalnya dari *Menunggu* menjadi *Diproses* atau *Selesai*) sesuai progres aktual, lalu simpan pembaruan.

![Manajemen Status Transaksi](./screenshots/06-admin-transactions.png)

---

## 4. Penanganan Kendala Umum (Troubleshooting)

| Kendala | Kemungkinan Penyebab | Solusi |
| :--- | :--- | :--- |
| Gagal masuk (*Login*) | Email atau kata sandi salah ketik | Periksa kembali penulisan email dan pastikan tombol *Caps Lock* tidak aktif. |
| Gambar gagal diunggah | Ukuran berkas terlalu besar atau format tidak didukung | Gunakan format gambar standar (`.jpg`, `.png`, atau `.webp`) dengan ukuran di bawah batas yang tertera. |
| Halaman tidak memuat data terbaru | Koneksi terputus atau sesi login berakhir | Muat ulang (*refresh*) halaman browser atau lakukan *login* ulang. |
