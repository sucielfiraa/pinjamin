import type { Timestamp } from 'firebase/firestore';

export type PeranPengguna = 'peminjam' | 'admin';
export type KategoriAset = 'alat' | 'ruangan';
export type StatusAset = 'tersedia' | 'perawatan';
export type StatusPeminjaman =
  | 'menunggu'
  | 'disetujui'
  | 'ditolak'
  | 'dipinjam'
  | 'dikembalikan'
  | 'dibatalkan';

// Konstanta validasi sinkron dengan firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  NAMA_USER_MAX: 100,
  EMAIL_MAX: 160,
  NAMA_ASET_MIN: 2,
  NAMA_ASET_MAX: 120,
  DESKRIPSI_MAX: 600,
  LOKASI_MIN: 2,
  LOKASI_MAX: 120,
  URL_MAX: 1000,
  KEPERLUAN_MIN: 3,
  KEPERLUAN_MAX: 400,
  CATATAN_ADMIN_MAX: 400,
  CATATAN_TOLAK_MIN: 3,
  JUMLAH_MIN: 1,
  JUMLAH_MAX: 1000,
  KAPASITAS_MAX: 5000,
} as const;

export interface UserProfile {
  id: string;
  nama: string;
  email: string;
  peran: PeranPengguna;
  photoURL?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AsetItem {
  id: string;
  nama: string;
  kategori: KategoriAset;
  deskripsi: string;
  jumlah: number;
  kapasitas: number;
  lokasi: string;
  status: StatusAset;
  urlGambar?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PeminjamanItem {
  id: string;
  idUser: string;
  namaPeminjam: string;
  idAset: string;
  namaAset: string;
  kategoriAset: KategoriAset;
  jumlahPinjam: number;
  tanggalPinjam: string; // YYYY-MM-DD
  jamMulai: string; // HH:MM
  jamSelesai: string; // HH:MM
  keperluan: string;
  status: StatusPeminjaman;
  catatanAdmin: string;
  waktuDibuat: Timestamp;
  waktuDiperbarui: Timestamp;
}

export interface JadwalAsetItem {
  id: string;
  idUser: string;
  idAset: string;
  tanggalPinjam: string; // YYYY-MM-DD
  jamMulai: string; // HH:MM
  jamSelesai: string; // HH:MM
  jumlahPinjam: number;
  status: StatusPeminjaman;
  waktuDiperbarui: Timestamp;
}

export type AppRoute =
  | 'dashboard'
  | 'katalog'
  | 'riwayat'
  | 'kalender'
  | 'admin-aset'
  | 'admin-persetujuan'
  | 'admin-pengguna';
