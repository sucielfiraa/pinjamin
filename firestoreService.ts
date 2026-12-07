import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isConfiguredAdminEmail } from '../config/admin';
import { SAMPLE_ASSETS } from '../data/sampleAssets';
import {
  FIELD_LIMITS,
  type AsetItem,
  type JadwalAsetItem,
  type KategoriAset,
  type PeminjamanItem,
  type PeranPengguna,
  type StatusAset,
  type StatusPeminjaman,
  type UserProfile,
} from '../types';
import { checkScheduleConflict } from '../utils/dateAndConflict';

function sanitizeString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

let seedPromise: Promise<boolean> | null = null;

export async function syncUserProfile(firebaseUser: User): Promise<UserProfile> {
  const path = `users/${firebaseUser.uid}`;
  const userRef = doc(db, 'users', firebaseUser.uid);

  try {
    const snap = await getDoc(userRef);
    const isAdminEmail = isConfiguredAdminEmail(firebaseUser.email);

    if (!snap.exists()) {
      const nama = sanitizeString(
        firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Pengguna Kampus',
        FIELD_LIMITS.NAMA_USER_MAX
      );
      const email = sanitizeString(firebaseUser.email || '', FIELD_LIMITS.EMAIL_MAX);
      const peran: PeranPengguna = isAdminEmail ? 'admin' : 'peminjam';

      const payload: Record<string, unknown> = {
        id: firebaseUser.uid,
        nama,
        email,
        peran,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (firebaseUser.photoURL) {
        payload.photoURL = sanitizeString(firebaseUser.photoURL, FIELD_LIMITS.URL_MAX);
      }

      await setDoc(userRef, payload);
      const createdSnap = await getDoc(userRef);
      return createdSnap.data() as UserProfile;
    }

    const existing = snap.data() as UserProfile;
    // Jika email terdaftar di konfigurasi admin namun peran masih peminjam, sinkronkan menjadi admin
    if (isAdminEmail && existing.peran !== 'admin') {
      await updateDoc(userRef, {
        peran: 'admin',
        updatedAt: serverTimestamp(),
      });
      const updated = await getDoc(userRef);
      return updated.data() as UserProfile;
    }

    return existing;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSampleAssetsIfNeeded(adminUid: string): Promise<boolean> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const metaRef = doc(db, 'app_meta', 'seed_v1');
    try {
      const metaSnap = await getDoc(metaRef);
      if (metaSnap.exists()) return false;

      const batch = writeBatch(db);
      for (const item of SAMPLE_ASSETS) {
        const asetRef = doc(db, 'aset', item.id);
        const payload: Record<string, unknown> = {
          id: item.id,
          nama: sanitizeString(item.nama, FIELD_LIMITS.NAMA_ASET_MAX),
          kategori: item.kategori,
          deskripsi: sanitizeString(item.deskripsi, FIELD_LIMITS.DESKRIPSI_MAX),
          jumlah: item.jumlah,
          kapasitas: item.kapasitas,
          lokasi: sanitizeString(item.lokasi, FIELD_LIMITS.LOKASI_MAX),
          status: item.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.urlGambar) {
          payload.urlGambar = sanitizeString(item.urlGambar, FIELD_LIMITS.URL_MAX);
        }
        batch.set(asetRef, payload);
      }

      batch.set(metaRef, {
        seededAt: serverTimestamp(),
        seededBy: adminUid,
      });

      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'app_meta/seed_v1');
    }
  })();

  try {
    return await seedPromise;
  } finally {
    seedPromise = null;
  }
}

export async function restoreSampleAssets(
  adminUid: string
): Promise<{ added: number; updated: number }> {
  try {
    const existingSnap = await getDocs(query(collection(db, 'aset'), limit(120)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let added = 0;
    let updated = 0;

    for (const item of SAMPLE_ASSETS) {
      const asetRef = doc(db, 'aset', item.id);
      if (existingIds.has(item.id)) {
        const updatePayload: Record<string, unknown> = {
          nama: sanitizeString(item.nama, FIELD_LIMITS.NAMA_ASET_MAX),
          kategori: item.kategori,
          deskripsi: sanitizeString(item.deskripsi, FIELD_LIMITS.DESKRIPSI_MAX),
          jumlah: item.jumlah,
          kapasitas: item.kapasitas,
          lokasi: sanitizeString(item.lokasi, FIELD_LIMITS.LOKASI_MAX),
          status: item.status,
          updatedAt: serverTimestamp(),
        };
        if (item.urlGambar) {
          updatePayload.urlGambar = sanitizeString(item.urlGambar, FIELD_LIMITS.URL_MAX);
        } else {
          updatePayload.urlGambar = deleteField();
        }
        batch.update(asetRef, updatePayload);
        updated += 1;
      } else {
        const createPayload: Record<string, unknown> = {
          id: item.id,
          nama: sanitizeString(item.nama, FIELD_LIMITS.NAMA_ASET_MAX),
          kategori: item.kategori,
          deskripsi: sanitizeString(item.deskripsi, FIELD_LIMITS.DESKRIPSI_MAX),
          jumlah: item.jumlah,
          kapasitas: item.kapasitas,
          lokasi: sanitizeString(item.lokasi, FIELD_LIMITS.LOKASI_MAX),
          status: item.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.urlGambar) {
          createPayload.urlGambar = sanitizeString(item.urlGambar, FIELD_LIMITS.URL_MAX);
        }
        batch.set(asetRef, createPayload);
        added += 1;
      }
    }

    const metaRef = doc(db, 'app_meta', 'seed_v1');
    const metaSnap = await getDoc(metaRef);
    if (!metaSnap.exists()) {
      batch.set(metaRef, {
        seededAt: serverTimestamp(),
        seededBy: adminUid,
      });
    }

    await batch.commit();
    return { added, updated };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'aset');
  }
}

export function subscribeAssets(
  onData: (assets: AsetItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'aset'), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as AsetItem);
      list.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'aset');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAssetSchedules(
  onData: (schedules: JadwalAsetItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'jadwal_aset'), limit(300));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as JadwalAsetItem);
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'jadwal_aset');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeMyBookings(
  uid: string,
  onData: (bookings: PeminjamanItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'peminjaman'), where('idUser', '==', uid), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as PeminjamanItem);
      list.sort((a, b) => {
        const ta = a.waktuDibuat?.toMillis?.() ?? 0;
        const tb = b.waktuDibuat?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'peminjaman');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAllBookings(
  onData: (bookings: PeminjamanItem[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'peminjaman'), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as PeminjamanItem);
      list.sort((a, b) => {
        const ta = a.waktuDibuat?.toMillis?.() ?? 0;
        const tb = b.waktuDibuat?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'peminjaman');
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export interface AsetFormInput {
  nama: string;
  kategori: KategoriAset;
  deskripsi: string;
  jumlah: number;
  kapasitas: number;
  lokasi: string;
  status: StatusAset;
  urlGambar?: string;
}

export async function createAsset(input: AsetFormInput): Promise<void> {
  const id = generateDocId('aset');
  const asetRef = doc(db, 'aset', id);
  const payload: Record<string, unknown> = {
    id,
    nama: sanitizeString(input.nama, FIELD_LIMITS.NAMA_ASET_MAX),
    kategori: input.kategori,
    deskripsi: sanitizeString(input.deskripsi, FIELD_LIMITS.DESKRIPSI_MAX),
    jumlah: input.kategori === 'ruangan' ? 1 : Math.max(1, Math.min(FIELD_LIMITS.JUMLAH_MAX, Math.round(input.jumlah))),
    kapasitas: input.kategori === 'alat' ? 0 : Math.max(1, Math.min(FIELD_LIMITS.KAPASITAS_MAX, Math.round(input.kapasitas))),
    lokasi: sanitizeString(input.lokasi, FIELD_LIMITS.LOKASI_MAX),
    status: input.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.urlGambar && input.urlGambar.trim()) {
    payload.urlGambar = sanitizeString(input.urlGambar, FIELD_LIMITS.URL_MAX);
  }

  try {
    await setDoc(asetRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `aset/${id}`);
  }
}

export async function updateAsset(id: string, input: AsetFormInput): Promise<void> {
  const asetRef = doc(db, 'aset', id);
  const payload: Record<string, unknown> = {
    nama: sanitizeString(input.nama, FIELD_LIMITS.NAMA_ASET_MAX),
    kategori: input.kategori,
    deskripsi: sanitizeString(input.deskripsi, FIELD_LIMITS.DESKRIPSI_MAX),
    jumlah: input.kategori === 'ruangan' ? 1 : Math.max(1, Math.min(FIELD_LIMITS.JUMLAH_MAX, Math.round(input.jumlah))),
    kapasitas: input.kategori === 'alat' ? 0 : Math.max(1, Math.min(FIELD_LIMITS.KAPASITAS_MAX, Math.round(input.kapasitas))),
    lokasi: sanitizeString(input.lokasi, FIELD_LIMITS.LOKASI_MAX),
    status: input.status,
    updatedAt: serverTimestamp(),
  };
  if (input.urlGambar && input.urlGambar.trim()) {
    payload.urlGambar = sanitizeString(input.urlGambar, FIELD_LIMITS.URL_MAX);
  } else {
    payload.urlGambar = deleteField();
  }

  try {
    await updateDoc(asetRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `aset/${id}`);
  }
}

export async function toggleAssetMaintenance(id: string, currentStatus: StatusAset): Promise<StatusAset> {
  const nextStatus: StatusAset = currentStatus === 'tersedia' ? 'perawatan' : 'tersedia';
  try {
    await updateDoc(doc(db, 'aset', id), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    return nextStatus;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `aset/${id}`);
  }
}

export async function deleteAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'aset', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `aset/${id}`);
  }
}

export interface BookingFormInput {
  idAset: string;
  tanggalPinjam: string;
  jamMulai: string;
  jamSelesai: string;
  jumlahPinjam: number;
  keperluan: string;
}

export async function fetchSchedulesForAssetDate(idAset: string, tanggalPinjam: string): Promise<JadwalAsetItem[]> {
  try {
    const q = query(
      collection(db, 'jadwal_aset'),
      where('idAset', '==', idAset),
      where('tanggalPinjam', '==', tanggalPinjam),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as JadwalAsetItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'jadwal_aset');
  }
}

export async function createBooking(
  input: BookingFormInput,
  userProfile: UserProfile,
  asset: AsetItem
): Promise<void> {
  // Pengecekan bentrok otoritatif ke Firestore sebelum menyimpan
  const latestSchedules = await fetchSchedulesForAssetDate(asset.id, input.tanggalPinjam);
  const conflict = checkScheduleConflict({
    asset,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    jumlahPinjam: input.jumlahPinjam,
    schedules: latestSchedules,
  });

  if (conflict.hasConflict) {
    throw new Error(conflict.message || 'Jadwal bentrok dengan peminjaman lain.');
  }

  const bookingId = generateDocId('pinjam');
  const jumlahPinjam = asset.kategori === 'ruangan' ? 1 : Math.max(1, Math.round(input.jumlahPinjam));

  const batch = writeBatch(db);
  const bookingRef = doc(db, 'peminjaman', bookingId);
  const scheduleRef = doc(db, 'jadwal_aset', bookingId);

  batch.set(bookingRef, {
    id: bookingId,
    idUser: userProfile.id,
    namaPeminjam: sanitizeString(userProfile.nama, FIELD_LIMITS.NAMA_USER_MAX),
    idAset: asset.id,
    namaAset: sanitizeString(asset.nama, FIELD_LIMITS.NAMA_ASET_MAX),
    kategoriAset: asset.kategori,
    jumlahPinjam,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    keperluan: sanitizeString(input.keperluan, FIELD_LIMITS.KEPERLUAN_MAX),
    status: 'menunggu',
    catatanAdmin: '',
    waktuDibuat: serverTimestamp(),
    waktuDiperbarui: serverTimestamp(),
  });

  batch.set(scheduleRef, {
    id: bookingId,
    idUser: userProfile.id,
    idAset: asset.id,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    jumlahPinjam,
    status: 'menunggu',
    waktuDiperbarui: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `peminjaman/${bookingId}`);
  }
}

export async function updatePendingBooking(
  bookingId: string,
  input: BookingFormInput,
  asset: AsetItem
): Promise<void> {
  const latestSchedules = await fetchSchedulesForAssetDate(asset.id, input.tanggalPinjam);
  const conflict = checkScheduleConflict({
    asset,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    jumlahPinjam: input.jumlahPinjam,
    schedules: latestSchedules,
    excludeBookingId: bookingId,
  });

  if (conflict.hasConflict) {
    throw new Error(conflict.message || 'Jadwal bentrok dengan peminjaman lain.');
  }

  const jumlahPinjam = asset.kategori === 'ruangan' ? 1 : Math.max(1, Math.round(input.jumlahPinjam));
  const batch = writeBatch(db);

  batch.update(doc(db, 'peminjaman', bookingId), {
    idAset: asset.id,
    namaAset: sanitizeString(asset.nama, FIELD_LIMITS.NAMA_ASET_MAX),
    kategoriAset: asset.kategori,
    jumlahPinjam,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    keperluan: sanitizeString(input.keperluan, FIELD_LIMITS.KEPERLUAN_MAX),
    waktuDiperbarui: serverTimestamp(),
  });

  batch.update(doc(db, 'jadwal_aset', bookingId), {
    idAset: asset.id,
    jumlahPinjam,
    tanggalPinjam: input.tanggalPinjam,
    jamMulai: input.jamMulai,
    jamSelesai: input.jamSelesai,
    waktuDiperbarui: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `peminjaman/${bookingId}`);
  }
}

export async function cancelPendingBooking(bookingId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'peminjaman', bookingId), {
    status: 'dibatalkan',
    waktuDiperbarui: serverTimestamp(),
  });
  batch.update(doc(db, 'jadwal_aset', bookingId), {
    status: 'dibatalkan',
    waktuDiperbarui: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `peminjaman/${bookingId}`);
  }
}

export async function adminUpdateBookingStatus(
  bookingId: string,
  status: StatusPeminjaman,
  catatanAdmin: string
): Promise<void> {
  const cleanNote = sanitizeString(catatanAdmin, FIELD_LIMITS.CATATAN_ADMIN_MAX);
  if (status === 'ditolak' && cleanNote.length < FIELD_LIMITS.CATATAN_TOLAK_MIN) {
    throw new Error('Alasan penolakan wajib diisi minimal 3 karakter.');
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'peminjaman', bookingId), {
    status,
    catatanAdmin: cleanNote,
    waktuDiperbarui: serverTimestamp(),
  });
  batch.update(doc(db, 'jadwal_aset', bookingId), {
    status,
    waktuDiperbarui: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `peminjaman/${bookingId}`);
  }
}

export async function listAllUsers(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => d.data() as UserProfile);
    list.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminUpdateUserRole(targetUid: string, peran: PeranPengguna): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      peran,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}
