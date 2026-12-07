# Pinjamin — Sistem Peminjaman Alat & Ruangan Kampus

Aplikasi web full-stack berbahasa Indonesia untuk mengelola peminjaman sarana alat dan ruangan di lingkungan kampus. Dibangun menggunakan React, Tailwind CSS, Node.js (Express), Firebase Authentication (Google Sign-In), dan Cloud Firestore.

## Fitur Utama
- **Autentikasi Google & RBAC**: Login dengan Google; pengguna baru otomatis berperan sebagai `peminjam`, sedangkan email pada daftar admin di konfigurasi mendapatkan akses `admin`.
- **Katalog Aset & Cek Bentrok Jadwal**: Pencarian, filter kategori/status, serta validasi bentrok jam dan sisa stok secara otomatis sebelum pengajuan disimpan.
- **Dashboard & Kalender Ketersediaan**: Ringkasan peminjaman aktif untuk peminjam, statistik + grafik mingguan untuk admin, serta tampilan kalender ketersediaan mingguan per aset.
- **Riwayat & Panel Admin**: Pembatalan/edit pengajuan menunggu oleh peminjam, persetujuan/penolakan (wajib catatan alasan), penandaan pengembalian & keterlambatan, manajemen CRUD aset, dan manajemen peran pengguna.

## Struktur Proyek
```text
├── server.ts                  # Server Node.js + Express (Vite dev & static production)
├── firebase-blueprint.json    # Blueprint skema koleksi Firestore
├── firestore.rules            # Aturan keamanan Firestore (RBAC & isolasi data)
├── src/
│   ├── config/admin.ts        # Daftar email admin awal
│   ├── data/sampleAssets.ts   # 9 data contoh aset kampus
│   ├── services/              # Layanan CRUD Firestore & cek bentrok jadwal
│   ├── components/            # Komponen UI modular (Dashboard, Katalog, Kalender, Admin)
│   └── firebase.ts            # Inisialisasi Firebase SDK & penanganan error
└── package.json
```

## Menetapkan Email Admin
Buka `src/config/admin.ts` dan tambahkan email Google ke array `ADMIN_EMAILS`, lalu sinkronkan daftar email yang sama pada fungsi `isBootstrappedAdmin()` di `firestore.rules`. Admin juga dapat mengubah peran pengguna secara langsung melalui menu **Data Pengguna**.

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```
Aplikasi berjalan pada `http://localhost:3000`.

## Deploy ke Google Cloud Run
1. Pastikan `firebase-applet-config.json` sudah dikonfigurasi dengan proyek Firebase Anda dan `firestore.rules` telah di-deploy (`firebase deploy --only firestore:rules`).
2. Buat `Dockerfile` sederhana berbasis `node:22-slim`:
   ```dockerfile
   FROM node:22-slim
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci
   COPY . .
   RUN npm run build
   ENV NODE_ENV=production
   EXPOSE 3000
   CMD ["npm", "start"]
   ```
3. Build dan deploy ke Cloud Run:
   ```bash
   gcloud run deploy pinjamin \
     --source . \
     --region asia-southeast1 \
     --port 3000 \
     --allow-unauthenticated
   ```
4. Tambahkan domain Cloud Run hasil deploy ke **Authorized Domains** di Firebase Console -> Authentication -> Settings.
