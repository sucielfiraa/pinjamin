import React, { useMemo, useState } from 'react';
import { Check, CheckSquare, PackageCheck, RotateCcw, X } from 'lucide-react';
import { FIELD_LIMITS, type PeminjamanItem, type StatusPeminjaman } from '../types';
import { formatTanggalIndonesia, isBookingOverdue } from '../utils/dateAndConflict';
import { adminUpdateBookingStatus } from '../services/firestoreService';
import { useToast } from '../contexts/ToastContext';
import { StatusPeminjamanBadge } from './StatusBadge';

interface AdminApprovalsPageProps {
  bookings: PeminjamanItem[];
  loading: boolean;
}

type FilterMode = 'menunggu' | 'berjalan' | 'terlambat' | 'semua';

export function AdminApprovalsPage({ bookings, loading }: AdminApprovalsPageProps) {
  const { showToast } = useToast();
  const [filterMode, setFilterMode] = useState<FilterMode>('menunggu');
  const [rejectTarget, setRejectTarget] = useState<PeminjamanItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    switch (filterMode) {
      case 'menunggu':
        return bookings.filter((b) => b.status === 'menunggu');
      case 'berjalan':
        return bookings.filter((b) => b.status === 'disetujui' || b.status === 'dipinjam');
      case 'terlambat':
        return bookings.filter((b) => isBookingOverdue(b));
      default:
        return bookings;
    }
  }, [bookings, filterMode]);

  const handleStatusChange = async (
    item: PeminjamanItem,
    nextStatus: StatusPeminjaman,
    note = ''
  ) => {
    setProcessingId(item.id);
    try {
      await adminUpdateBookingStatus(item.id, nextStatus, note);
      const labelMap: Record<StatusPeminjaman, string> = {
        menunggu: 'Menunggu',
        disetujui: 'Disetujui',
        ditolak: 'Ditolak',
        dipinjam: 'Sedang Dipinjam',
        dikembalikan: 'Dikembalikan',
        dibatalkan: 'Dibatalkan',
      };
      showToast(`Peminjaman ${item.namaAset} diubah menjadi ${labelMap[nextStatus]}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status.', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectReason.trim().length < FIELD_LIMITS.CATATAN_TOLAK_MIN) {
      showToast('Alasan penolakan wajib diisi minimal 3 karakter.', 'error');
      return;
    }
    await handleStatusChange(rejectTarget, 'ditolak', rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center gap-1.5 overflow-x-auto">
        {(
          [
            { id: 'menunggu', label: 'Menunggu Persetujuan' },
            { id: 'berjalan', label: 'Disetujui & Dipinjam' },
            { id: 'terlambat', label: 'Terlambat' },
            { id: 'semua', label: 'Semua Pengajuan' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterMode(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === tab.id
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-72 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <CheckSquare className="h-9 w-9 text-slate-400 mx-auto" />
          <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
            Tidak ada pengajuan pada kategori ini
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Semua pengajuan pada filter "{filterMode}" sudah bersih.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Peminjam</th>
                  <th className="py-3.5 px-4">Aset & Jumlah</th>
                  <th className="py-3.5 px-4">Jadwal</th>
                  <th className="py-3.5 px-4">Keperluan</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Tindakan Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((item) => {
                  const overdue = isBookingOverdue(item);
                  const busy = processingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-4 px-5 font-semibold text-slate-900 dark:text-white">
                        {item.namaPeminjam}
                      </td>
                      <td className="py-4 px-4">
                        <p className="font-medium text-slate-800 dark:text-slate-200">{item.namaAset}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.kategoriAset === 'alat' ? `${item.jumlahPinjam} unit` : '1 ruangan'}
                        </p>
                      </td>
                      <td className="py-4 px-4 tabular-nums">
                        <p className="text-slate-800 dark:text-slate-200">
                          {formatTanggalIndonesia(item.tanggalPinjam)}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {item.jamMulai} – {item.jamSelesai}
                        </p>
                      </td>
                      <td className="py-4 px-4 max-w-xs">
                        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{item.keperluan}</p>
                        {item.catatanAdmin && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Catatan: {item.catatanAdmin}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <StatusPeminjamanBadge status={item.status} isOverdue={overdue} />
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {item.status === 'menunggu' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(item, 'disetujui', 'Disetujui oleh admin')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Setujui
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setRejectTarget(item);
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer whitespace-nowrap"
                              >
                                <X className="h-3.5 w-3.5" />
                                Tolak
                              </button>
                            </>
                          )}

                          {item.status === 'disetujui' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(item, 'dipinjam', item.catatanAdmin)}
                                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                              >
                                <PackageCheck className="h-3.5 w-3.5" />
                                Tandai Dipinjam
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleStatusChange(item, 'dikembalikan', item.catatanAdmin)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Tandai Dikembalikan
                              </button>
                            </>
                          )}

                          {item.status === 'dipinjam' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(item, 'dikembalikan', item.catatanAdmin)}
                              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Tandai Dikembalikan
                            </button>
                          )}

                          {item.status !== 'menunggu' &&
                            item.status !== 'disetujui' &&
                            item.status !== 'dipinjam' && (
                              <span className="text-xs text-slate-400">Selesai</span>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Alasan Penolakan (Wajib) */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Tolak Pengajuan
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Peminjam: <strong className="text-slate-800 dark:text-slate-200">{rejectTarget.namaPeminjam}</strong> — {rejectTarget.namaAset}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Alasan Penolakan (Wajib diisi)
              </label>
              <textarea
                required
                minLength={FIELD_LIMITS.CATATAN_TOLAK_MIN}
                maxLength={FIELD_LIMITS.CATATAN_ADMIN_MAX}
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Alat diprioritaskan untuk ujian praktikum fakultas pada jam tersebut."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 hover:bg-rose-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
