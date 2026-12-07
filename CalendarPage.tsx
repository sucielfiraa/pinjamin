import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { AsetItem, JadwalAsetItem } from '../types';
import {
  addDays,
  BLOCKING_STATUSES,
  formatTanggalSingkat,
  getTodayDateString,
  getWeekDates,
  timeToMinutes,
} from '../utils/dateAndConflict';
import { StatusAsetBadge } from './StatusBadge';

interface CalendarPageProps {
  assets: AsetItem[];
  schedules: JadwalAsetItem[];
  loading: boolean;
  onBorrowAsset: (asset: AsetItem) => void;
}

const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

export function CalendarPage({ assets, schedules, loading, onBorrowAsset }: CalendarPageProps) {
  const [selectedAssetId, setSelectedAssetId] = useState<string>('');
  const [baseDate, setBaseDate] = useState<string>(getTodayDateString());

  useEffect(() => {
    if (!selectedAssetId && assets.length > 0) {
      setSelectedAssetId(assets[0].id);
    }
  }, [assets, selectedAssetId]);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || assets[0] || null,
    [assets, selectedAssetId]
  );

  const weekDays = useMemo(() => getWeekDates(baseDate), [baseDate]);

  const activeSlotsForAsset = useMemo(() => {
    if (!selectedAsset) return [];
    const dateSet = new Set(weekDays.map((d) => d.dateStr));
    return schedules.filter(
      (s) =>
        s.idAset === selectedAsset.id &&
        dateSet.has(s.tanggalPinjam) &&
        BLOCKING_STATUSES.has(s.status)
    );
  }, [selectedAsset, schedules, weekDays]);

  return (
    <div className="space-y-6">
      {/* Header Kontrol Kalender */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="min-w-[260px] flex-1 max-w-md">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Pilih Alat atau Ruangan
            </label>
            <select
              value={selectedAsset?.id || ''}
              onChange={(e) => setSelectedAssetId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama} ({a.kategori === 'alat' ? `Alat · ${a.jumlah} unit` : `Ruangan · ${a.kapasitas} org`})
                </option>
              ))}
            </select>
          </div>

          {selectedAsset && (
            <div className="flex items-center gap-3 pt-2 sm:pt-5">
              <StatusAsetBadge status={selectedAsset.status} />
              <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {selectedAsset.lokasi}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setBaseDate((d) => addDays(d, -7))}
              aria-label="Minggu sebelumnya"
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setBaseDate(getTodayDateString())}
              className="px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-teal-600 cursor-pointer whitespace-nowrap"
            >
              Minggu Ini
            </button>
            <button
              type="button"
              onClick={() => setBaseDate((d) => addDays(d, 7))}
              aria-label="Minggu berikutnya"
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {selectedAsset && selectedAsset.status === 'tersedia' && (
            <button
              type="button"
              onClick={() => onBorrowAsset(selectedAsset)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Ajukan Aset Ini
            </button>
          )}
        </div>
      </div>

      {/* Legenda */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-600 dark:text-slate-400">
        <span className="tabular-nums font-medium">
          Rentang minggu: {formatTanggalSingkat(weekDays[0].dateStr)} – {formatTanggalSingkat(weekDays[6].dateStr)}
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
            Menunggu Persetujuan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
            Disetujui
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
            Sedang Dipinjam
          </span>
        </div>
      </div>

      {/* Grid Kalender Mingguan */}
      {loading ? (
        <div className="h-96 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse" />
      ) : !selectedAsset ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <CalendarDays className="h-8 w-8 text-slate-400 mx-auto" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Belum ada aset untuk ditampilkan di kalender.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              {/* Header Hari */}
              <div className="grid grid-cols-8 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40">
                <div className="py-3 px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Jam
                </div>
                {weekDays.map((day) => {
                  const isToday = day.dateStr === getTodayDateString();
                  return (
                    <div
                      key={day.dateStr}
                      className={`py-3 px-2 text-center border-l border-slate-100 dark:border-slate-800 ${
                        isToday ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                      }`}
                    >
                      <p className={`text-xs font-bold ${isToday ? 'text-teal-700 dark:text-teal-300' : 'text-slate-800 dark:text-slate-200'}`}>
                        {day.dayLabel}
                      </p>
                      <p className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {day.shortDate}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Baris Jam */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {HOURS.map((hour) => {
                  const slotStartMin = hour * 60;
                  const slotEndMin = (hour + 1) * 60;
                  const hourLabel = `${String(hour).padStart(2, '0')}:00`;

                  return (
                    <div key={hour} className="grid grid-cols-8 min-h-[44px]">
                      <div className="py-2 px-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex items-center">
                        {hourLabel}
                      </div>

                      {weekDays.map((day) => {
                        const matching = activeSlotsForAsset.filter((s) => {
                          if (s.tanggalPinjam !== day.dateStr) return false;
                          const st = timeToMinutes(s.jamMulai);
                          const en = timeToMinutes(s.jamSelesai);
                          return st < slotEndMin && slotStartMin < en;
                        });

                        const totalUsed = matching.reduce(
                          (sum, m) => sum + (selectedAsset.kategori === 'ruangan' ? 1 : m.jumlahPinjam),
                          0
                        );

                        const primaryStatus = matching[0]?.status;
                        let cellBg = '';
                        if (matching.length > 0) {
                          if (primaryStatus === 'dipinjam') {
                            cellBg = 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800';
                          } else if (primaryStatus === 'disetujui') {
                            cellBg = 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800';
                          } else {
                            cellBg = 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800';
                          }
                        }

                        return (
                          <div
                            key={`${day.dateStr}-${hour}`}
                            className="p-1 border-l border-slate-100 dark:border-slate-800/80 flex items-center justify-center"
                          >
                            {matching.length > 0 ? (
                              <div
                                title={matching.map((m) => `${m.jamMulai}–${m.jamSelesai} (${m.status})`).join(', ')}
                                className={`w-full rounded-lg border px-1.5 py-1 text-[10px] font-semibold tabular-nums text-center truncate ${cellBg}`}
                              >
                                {selectedAsset.kategori === 'ruangan'
                                  ? 'Terpakai'
                                  : `${totalUsed}/${selectedAsset.jumlah} unit`}
                              </div>
                            ) : (
                              <span className="text-[10px] text-slate-300 dark:text-slate-700 select-none">
                                —
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
