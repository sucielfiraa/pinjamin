# Panduan Urutan & Struktur Kode — Pinjamin

Dokumen ini menjelaskan urutan pembacaan dan alur arsitektur seluruh file kode di dalam paket proyek **Pinjamin** (Sistem Peminjaman Alat & Ruangan Kampus).

## 1. Konfigurasi Proyek & Aturan Keamanan
1. `package.json` — Daftar dependensi React, Tailwind CSS, Express, dan Firebase SDK.
2. `tsconfig.json` & `vite.config.ts` — Konfigurasi TypeScript dan bundler Vite.
3. `index.html` & `public/favicon.svg` — Entry HTML, favicon teal, dan metadata SEO.
4. `.env.example` — Contoh variabel environment untuk deployment.
5. `firebase-blueprint.json` — Skema entitas dan koleksi Firestore (`users`, `aset`, `peminjaman`, `jadwal_aset`, `app_meta`).
6. `firestore.rules` — Aturan keamanan Firestore (RBAC admin/peminjam, isolasi PII, validasi field, atomisitas batch).

## 2. Backend Node.js & Inisialisasi Firebase
7. `server.ts` — Server Node.js + Express (Vite dev middleware, static production, endpoint `/api/health`, `/api/kampus-info`, `/api/upload-foto`, `/api/download-kode`).
8. `src/config/admin.ts` — Daftar email admin awal (`ADMIN_EMAILS`).
9. `src/firebase.ts` — Inisialisasi Firebase App, Auth Google, Firestore, pengecekan koneksi awal, dan `handleFirestoreError`.
10. `src/types/index.ts` — Definisi tipe TypeScript dan batas validasi `FIELD_LIMITS`.
11. `src/data/sampleAssets.ts` — 9 data contoh aset kampus (proyektor, kamera, laptop, ruang rapat, lab komputer, aula, paket audio, gimbal).

## 3. Utilitas, Konteks & Layanan Data
12. `src/utils/dateAndConflict.ts` — Format tanggal Indonesia, deteksi keterlambatan, pengecekan bentrok jadwal, dan saran slot waktu alternatif.
13. `src/utils/imageUpload.ts` — Kompresi foto di browser dan unggah ke server.
14. `src/utils/errorMessages.ts` — Konversi pesan error terstruktur menjadi teks ramah pengguna.
15. `src/services/firestoreService.ts` — Seluruh operasi CRUD Firestore (profil pengguna, aset, pengajuan peminjaman, jadwal aset, persetujuan admin, peran pengguna).
16. `src/contexts/ThemeContext.tsx` & `src/contexts/ToastContext.tsx` — Mode gelap/terang dan notifikasi toast.
17. `src/components/ErrorBoundary.tsx` — Penangkap error global aplikasi.

## 4. Halaman Utama & Alur Aplikasi (Sesuai Urutan Tampilan)
18. `src/main.tsx` & `src/index.css` — Root render React dan konfigurasi Tailwind CSS v4.
19. `src/App.tsx` — Pengatur autentikasi, sinkronisasi real-time Firestore, dan routing halaman.
20. `src/components/LoginPage.tsx` — Halaman login Google dengan branding Pinjamin.
21. `src/components/AppShell.tsx` — Sidebar desktop yang dapat dilipat, navigasi bawah mobile, dan tombol mode gelap.
22. `src/components/StatusBadge.tsx` & `src/components/AssetVisual.tsx` — Badge status berwarna dan komponen visual aset.
23. `src/components/DashboardPage.tsx` — Beranda Peminjam (ringkasan aktif & jadwal terdekat) dan Beranda Admin (statistik & grafik mingguan).
24. `src/components/CatalogPage.tsx` — Katalog aset kampus dengan pencarian dan filter kategori/status.
25. `src/components/BookingModal.tsx` — Formulir pengajuan/edit peminjaman dengan cek bentrok otomatis.
26. `src/components/HistoryPage.tsx` — Riwayat peminjaman pribadi dengan edit & batalkan pengajuan menunggu.
27. `src/components/CalendarPage.tsx` — Kalender ketersediaan mingguan per alat/ruangan.

## 5. Halaman Khusus Admin
28. `src/components/AdminAssetsPage.tsx` — Kelola Aset (tambah, edit, hapus, toggle perawatan, unggah foto).
29. `src/components/AdminApprovalsPage.tsx` — Persetujuan pengajuan (setujui, tolak wajib alasan, tandai dipinjam/dikembalikan, indikator terlambat).
30. `src/components/AdminUsersPage.tsx` — Daftar pengguna terdaftar dan pengubahan peran (`peminjam` / `admin`).
