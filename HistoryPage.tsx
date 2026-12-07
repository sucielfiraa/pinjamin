import { useMemo, useState } from 'react';
import { CalendarX2, Edit3, Trash2, X } from 'lucide-react';
import type { PeminjamanItem, StatusPeminjaman } from '../types';
import { formatTanggalIndonesia, isBookingOverdue } from '../utils/dateAndConflict';
import { cancelPendingBooking } from '../services/firestoreService';
import { useToast } from '../contexts/ToastContext';
import { StatusPeminjamanBadge } from './StatusBadge';

interface HistoryPageProps {
  bookings: PeminjamanItem[];
  loading: boolean;
  onEditBooking: (booking: PeminjamanItem) => void;
  onGoToCatalog: () => void;
}

const STATUS_TABS: { value: 'semua' | StatusPeminjaman; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'disetujui', label: 'Disetujui' },
  { value: 'dipinjam', label: 'Dipinjam' },
  { value: 'dikembalikan', label: 'Dikembalikan' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'dibatalkan', label: 'Dibatalkan' },
];

export function HistoryPage({ bookings, loading, onEditBooking, onGoToCatalog }: HistoryPageProps) {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState<'semua' | StatusPeminjaman>('semua');
  const [confirmCancel, setConfirmCancel] = useState<PeminjamanItem | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const filtered = useMemo(() => {
    if (statusFilter === 'semua') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const handleConfirmCancel = async () => {
    if (!confirmCancel) return;
    setCancelling(true);
    try {
      await cancelPendingBooking(confirmCancel.id);
      showToast(`Pengajuan untuk "${confirmCancel.namaAset}" berhasil dibatalkan.`, 'success');
      setConfirmCancel(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membatalkan pengajuan.';
      showToast(msg, 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center gap-1.5 overflow-x-auto">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === tab.value
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800" />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filtered.length === 0 && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <CalendarX2 className="h-7 w-7" />
          </div>
          <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
            Belum ada riwayat peminjaman
          </h3>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {statusFilter === 'semua'
              ? 'Anda belum pernah mengajukan peminjaman alat atau ruangan kampus.'
              : `Tidak ada pengajuan dengan status "${statusFilter}".`}
          </p>
          {statusFilter === 'semua' && (
            <button
              type="button"
              onClick={onGoToCatalog}
              className="mt-6 rounded-xl bg-teal-600 hover:bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              Jelajahi Katalog Aset
            </button>
          )}
        </div>
      )}

      {/* Table Desktop + Cards Mobile */}
      {!loading && filtered.length > 0 && (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Aset</th>
                  <th className="py-3.5 px-4">Jadwal</th>
                  <th className="py-3.5 px-4 text-right">Jumlah</th>
                  <th className="py-3.5 px-4">Keperluan</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((item) => {
                  const overdue = isBookingOverdue(item);
                  const canEditOrCancel = item.status === 'menunggu';
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-5">
                        <p className="font-semibold text-slate-900 dark:text-white">{item.namaAset}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.kategoriAset === 'alat' ? 'Alat' : 'Ruangan'}
                        </p>
                      </td>
                      <td className="py-4 px-4 tabular-nums">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {formatTanggalIndonesia(item.tanggalPinjam)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                          {item.jamMulai} – {item.jamSelesai}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-right tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {item.kategoriAset === 'alat' ? `${item.jumlahPinjam} unit` : '1 ruang'}
                      </td>
                      <td className="py-4 px-4 max-w-xs">
                        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{item.keperluan}</p>
                        {item.catatanAdmin && (
                          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                            Catatan admin: {item.catatanAdmin}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <StatusPeminjamanBadge status={item.status} isOverdue={overdue} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        {canEditOrCancel ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEditBooking(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancel(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800/70 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Batalkan
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile List */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((item) => {
              const overdue = isBookingOverdue(item);
              const canEditOrCancel = item.status === 'menunggu';
              return (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{item.namaAset}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {formatTanggalIndonesia(item.tanggalPinjam)} · {item.jamMulai}–{item.jamSelesai}
                      </p>
                    </div>
                    <StatusPeminjamanBadge status={item.status} isOverdue={overdue} />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{item.keperluan}</p>
                  {item.catatanAdmin && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      Catatan admin: {item.catatanAdmin}
                    </p>
                  )}
                  {canEditOrCancel && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onEditBooking(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Batalkan
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Dialog Konfirmasi Pembatalan */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Batalkan Pengajuan?
              </h3>
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Pengajuan untuk <strong className="text-slate-900 dark:text-white">{confirmCancel.namaAset}</strong> pada{' '}
              <span className="tabular-nums">{formatTanggalIndonesia(confirmCancel.tanggalPinjam)}</span> ({confirmCancel.jamMulai}–{confirmCancel.jamSelesai}) akan dibatalkan dan slot waktunya dilepas kembali.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                {cancelling ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
