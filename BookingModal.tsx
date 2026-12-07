import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { AsetItem, JadwalAsetItem, PeminjamanItem, UserProfile } from '../types';
import { FIELD_LIMITS } from '../types';
import { checkScheduleConflict, getTodayDateString } from '../utils/dateAndConflict';
import { createBooking, updatePendingBooking } from '../services/firestoreService';
import { useToast } from '../contexts/ToastContext';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  assets: AsetItem[];
  schedules: JadwalAsetItem[];
  userProfile: UserProfile;
  initialAsset?: AsetItem | null;
  editingBooking?: PeminjamanItem | null;
}

export function BookingModal({
  isOpen,
  onClose,
  assets,
  schedules,
  userProfile,
  initialAsset,
  editingBooking,
}: BookingModalProps) {
  const { showToast } = useToast();

  const availableAssets = useMemo(
    () => assets.filter((a) => a.status === 'tersedia' || a.id === editingBooking?.idAset),
    [assets, editingBooking]
  );

  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [tanggalPinjam, setTanggalPinjam] = useState<string>(getTodayDateString());
  const [jamMulai, setJamMulai] = useState<string>('09:00');
  const [jamSelesai, setJamSelesai] = useState<string>('11:00');
  const [jumlahPinjam, setJumlahPinjam] = useState<number>(1);
  const [keperluan, setKeperluan] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    if (editingBooking) {
      setSelectedAssetId(editingBooking.idAset);
      setTanggalPinjam(editingBooking.tanggalPinjam);
      setJamMulai(editingBooking.jamMulai);
      setJamSelesai(editingBooking.jamSelesai);
      setJumlahPinjam(editingBooking.jumlahPinjam);
      setKeperluan(editingBooking.keperluan);
    } else {
      const defaultAsset = initialAsset || availableAssets[0] || null;
      setSelectedAssetId(defaultAsset ? defaultAsset.id : '');
      setTanggalPinjam(getTodayDateString());
      setJamMulai('09:00');
      setJamSelesai('11:00');
      setJumlahPinjam(1);
      setKeperluan('');
    }
  }, [isOpen, initialAsset, editingBooking, availableAssets]);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || null,
    [assets, selectedAssetId]
  );

  const timeValid = jamMulai < jamSelesai;
  const qtyValid =
    selectedAsset?.kategori === 'ruangan'
      ? true
      : jumlahPinjam >= 1 && jumlahPinjam <= (selectedAsset?.jumlah ?? 1);

  const liveConflict = useMemo(() => {
    if (!selectedAsset || !tanggalPinjam || !timeValid || !qtyValid) return null;
    if (selectedAsset.status !== 'tersedia') return null;
    return checkScheduleConflict({
      asset: selectedAsset,
      tanggalPinjam,
      jamMulai,
      jamSelesai,
      jumlahPinjam: selectedAsset.kategori === 'ruangan' ? 1 : jumlahPinjam,
      schedules,
      excludeBookingId: editingBooking?.id,
    });
  }, [selectedAsset, tanggalPinjam, jamMulai, jamSelesai, jumlahPinjam, schedules, editingBooking, timeValid, qtyValid]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedAsset) {
      setFormError('Silakan pilih alat atau ruangan terlebih dahulu.');
      return;
    }
    if (selectedAsset.status !== 'tersedia') {
      setFormError('Aset ini sedang dalam perawatan dan belum dapat dipinjam.');
      return;
    }
    if (!tanggalPinjam) {
      setFormError('Tanggal peminjaman wajib diisi.');
      return;
    }
    if (!timeValid) {
      setFormError('Jam selesai harus lebih akhir daripada jam mulai.');
      return;
    }
    if (selectedAsset.kategori === 'alat' && (jumlahPinjam < 1 || jumlahPinjam > selectedAsset.jumlah)) {
      setFormError(`Jumlah unit harus antara 1 sampai ${selectedAsset.jumlah}.`);
      return;
    }
    const cleanKeperluan = keperluan.trim();
    if (cleanKeperluan.length < FIELD_LIMITS.KEPERLUAN_MIN) {
      setFormError(`Keperluan minimal ${FIELD_LIMITS.KEPERLUAN_MIN} karakter.`);
      return;
    }
    if (liveConflict?.hasConflict) {
      setFormError(liveConflict.message || 'Jadwal bentrok. Silakan pilih waktu lain.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        idAset: selectedAsset.id,
        tanggalPinjam,
        jamMulai,
        jamSelesai,
        jumlahPinjam: selectedAsset.kategori === 'ruangan' ? 1 : jumlahPinjam,
        keperluan: cleanKeperluan,
      };

      if (editingBooking) {
        await updatePendingBooking(editingBooking.id, payload, selectedAsset);
        showToast('Pengajuan peminjaman berhasil diperbarui.', 'success');
      } else {
        await createBooking(payload, userProfile, selectedAsset);
        showToast('Pengajuan peminjaman berhasil dikirim dan menunggu persetujuan.', 'success');
      }
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan pengajuan.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.18 }}
        className="w-full max-w-xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden my-8"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {editingBooking ? 'Edit Pengajuan Peminjaman' : 'Form Pengajuan Peminjaman'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Sistem otomatis mengecek bentrok jadwal dan sisa stok sebelum menyimpan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Pilih Alat atau Ruangan
            </label>
            <select
              value={selectedAssetId}
              onChange={(e) => {
                setSelectedAssetId(e.target.value);
                setJumlahPinjam(1);
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              {availableAssets.length === 0 && (
                <option value="">Tidak ada aset tersedia saat ini</option>
              )}
              {availableAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama} ({a.kategori === 'alat' ? `Alat · Stok ${a.jumlah}` : `Ruangan · Kapasitas ${a.kapasitas}`})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tanggal Pinjam
              </label>
              <input
                type="date"
                required
                min={getTodayDateString()}
                value={tanggalPinjam}
                onChange={(e) => setTanggalPinjam(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Jam Mulai
              </label>
              <input
                type="time"
                required
                value={jamMulai}
                onChange={(e) => setJamMulai(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Jam Selesai
              </label>
              <input
                type="time"
                required
                value={jamSelesai}
                onChange={(e) => setJamSelesai(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>

          {selectedAsset?.kategori === 'alat' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Jumlah Unit Dipinjam (Maksimal {selectedAsset.jumlah} unit)
              </label>
              <input
                type="number"
                min={1}
                max={selectedAsset.jumlah}
                value={jumlahPinjam}
                onChange={(e) => setJumlahPinjam(Math.max(1, Number(e.target.value) || 1))}
                className="w-36 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          )}

          {/* Status Pengecekan Jadwal Real-Time */}
          {!timeValid && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:border-amber-800/70 dark:bg-amber-950/40 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Jam selesai harus lebih besar dari jam mulai.</span>
            </div>
          )}

          {liveConflict && !liveConflict.hasConflict && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800/60 dark:bg-emerald-950/40 p-3.5 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Jadwal tersedia!{' '}
                {selectedAsset?.kategori === 'alat'
                  ? `Sisa stok pada jam tersebut: ${liveConflict.sisaStok} unit.`
                  : 'Ruangan kosong pada rentang waktu yang dipilih.'}
              </span>
            </div>
          )}

          {liveConflict?.hasConflict && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:border-rose-800/60 dark:bg-rose-950/40 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5 text-xs font-medium text-rose-800 dark:text-rose-200">
                <CalendarClock className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{liveConflict.message}</span>
              </div>

              {liveConflict.suggestedSlots.length > 0 ? (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 mb-2">
                    <Sparkles className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    Saran waktu tersedia di hari yang sama:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {liveConflict.suggestedSlots.map((slot) => (
                      <button
                        key={`${slot.jamMulai}-${slot.jamSelesai}`}
                        type="button"
                        onClick={() => {
                          setJamMulai(slot.jamMulai);
                          setJamSelesai(slot.jamSelesai);
                        }}
                        className="rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold tabular-nums text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 transition-colors cursor-pointer"
                      >
                        Pakai {slot.jamMulai}–{slot.jamSelesai}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-rose-700 dark:text-rose-300">
                  Tidak ada slot kosong tersisa pada tanggal ini. Silakan pilih tanggal lain atau kurangi jumlah unit.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Keperluan Peminjaman
            </label>
            <textarea
              required
              rows={3}
              maxLength={FIELD_LIMITS.KEPERLUAN_MAX}
              value={keperluan}
              onChange={(e) => setKeperluan(e.target.value)}
              placeholder="Contoh: Presentasi tugas akhir dan demonstrasi prototipe lab"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            <p className="mt-1 text-right text-[11px] tabular-nums text-slate-400">
              {keperluan.length}/{FIELD_LIMITS.KEPERLUAN_MAX} karakter
            </p>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedAsset || Boolean(liveConflict?.hasConflict) || !timeValid}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer"
            >
              {submitting
                ? 'Menyimpan...'
                : editingBooking
                ? 'Simpan Perubahan'
                : 'Kirim Pengajuan'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
