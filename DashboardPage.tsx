import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
} from 'lucide-react';
import type { AppRoute, AsetItem, PeminjamanItem, UserProfile } from '../types';
import {
  addDays,
  formatTanggalIndonesia,
  getTodayDateString,
  isBookingOverdue,
} from '../utils/dateAndConflict';
import { StatusPeminjamanBadge } from './StatusBadge';

interface DashboardPageProps {
  userProfile: UserProfile;
  assets: AsetItem[];
  myBookings: PeminjamanItem[];
  allBookings: PeminjamanItem[];
  loading: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenQuickBook: () => void;
}

export function DashboardPage({
  userProfile,
  assets,
  myBookings,
  allBookings,
  loading,
  onNavigate,
  onOpenQuickBook,
}: DashboardPageProps) {
  const isAdmin = userProfile.peran === 'admin';
  const todayStr = getTodayDateString();

  // Statistik Peminjam
  const borrowerStats = useMemo(() => {
    const active = myBookings.filter((b) => b.status === 'disetujui' || b.status === 'dipinjam').length;
    const pending = myBookings.filter((b) => b.status === 'menunggu').length;
    const completed = myBookings.filter((b) => b.status === 'dikembalikan').length;
    const upcoming = myBookings
      .filter(
        (b) =>
          (b.status === 'menunggu' || b.status === 'disetujui' || b.status === 'dipinjam') &&
          b.tanggalPinjam >= todayStr
      )
      .sort((a, b) => `${a.tanggalPinjam}${a.jamMulai}`.localeCompare(`${b.tanggalPinjam}${b.jamMulai}`))
      .slice(0, 5);

    return { active, pending, completed, upcoming };
  }, [myBookings, todayStr]);

  // Statistik & Grafik Admin
  const adminStats = useMemo(() => {
    const pending = allBookings.filter((b) => b.status === 'menunggu').length;
    const borrowed = allBookings.filter((b) => b.status === 'dipinjam').length;
    const overdue = allBookings.filter((b) => isBookingOverdue(b)).length;
    const totalAssets = assets.length;

    // Grafik 7 hari terakhir (H-6 sampai hari ini) berdasarkan tanggalPinjam
    const days: { dateStr: string; label: string; count: number }[] = [];
    const shortNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (let offset = -5; offset <= 1; offset++) {
      const ds = addDays(todayStr, offset);
      const [y, m, d] = ds.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      const count = allBookings.filter((b) => b.tanggalPinjam === ds && b.status !== 'dibatalkan').length;
      days.push({
        dateStr: ds,
        label: `${shortNames[dt.getDay()]} ${String(d).padStart(2, '0')}`,
        count,
      });
    }
    const maxCount = Math.max(1, ...days.map((d) => d.count));
    const recentPending = allBookings.filter((b) => b.status === 'menunggu').slice(0, 5);

    return { pending, borrowed, overdue, totalAssets, days, maxCount, recentPending };
  }, [allBookings, assets, todayStr]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-3xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Banner Sapaan */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-teal-600 dark:text-teal-400">
            {isAdmin ? 'Ringkasan Operasional Admin' : 'Portal Peminjaman Kampus'}
          </p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white [text-wrap:balance]">
            Halo, {userProfile.nama}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {isAdmin
              ? 'Pantau pengajuan masuk, ketersediaan inventaris, dan peminjaman yang sedang berjalan hari ini.'
              : 'Lihat ringkasan peminjaman aktif Anda atau ajukan peminjaman alat dan ruangan baru.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('katalog')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Lihat Katalog
          </button>
          <button
            type="button"
            onClick={onOpenQuickBook}
            className="rounded-xl bg-teal-600 hover:bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            Ajukan Peminjaman
          </button>
        </div>
      </section>

      {/* Tampilan Khusus Admin */}
      {isAdmin && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Pengajuan Menunggu
                </span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {adminStats.pending}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Perlu tinjauan persetujuan
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Sedang Dipinjam
                </span>
                <PackageCheck className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {adminStats.borrowed}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Unit/ruangan aktif digunakan
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Terlambat Kembali
                </span>
                <AlertTriangle className="h-4 w-4 text-orange-500" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-orange-600 dark:text-orange-400">
                {adminStats.overdue}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Melewati jam selesai jadwal
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Total Aset Kampus
                </span>
                <Package className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {adminStats.totalAssets}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Alat dan ruangan terdaftar
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Grafik Sederhana Peminjaman per Minggu */}
            <section className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Aktivitas Peminjaman Mingguan
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Jumlah jadwal peminjaman pada rentang 7 hari di sekitar hari ini
                  </p>
                </div>
              </div>

              <div className="h-52 flex items-end justify-between gap-3 pt-4">
                {adminStats.days.map((day) => {
                  const pct = Math.round((day.count / adminStats.maxCount) * 100);
                  const isToday = day.dateStr === todayStr;
                  return (
                    <div key={day.dateStr} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                        {day.count}
                      </span>
                      <div className="w-full max-w-[44px] h-36 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-end overflow-hidden p-1">
                        <div
                          style={{ height: `${Math.max(day.count > 0 ? 14 : 4, pct)}%` }}
                          className={`w-full rounded-lg transition-all duration-300 ${
                            isToday
                              ? 'bg-orange-400 dark:bg-orange-500'
                              : 'bg-teal-600 dark:bg-teal-500'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[11px] tabular-nums whitespace-nowrap ${
                          isToday
                            ? 'font-bold text-orange-600 dark:text-orange-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Daftar Pengajuan Terbaru */}
            <section className="lg:col-span-6 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Pengajuan Menunggu Terbaru
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Tinjau dan setujui pengajuan peminjaman mahasiswa atau dosen
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-persetujuan')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  Kelola Semua
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {adminStats.recentPending.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                  <p className="mt-2.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                    Semua pengajuan sudah ditindaklanjuti.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {adminStats.recentPending.map((item) => (
                    <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {item.namaAset}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {item.namaPeminjam} · {formatTanggalIndonesia(item.tanggalPinjam)} ({item.jamMulai}–{item.jamSelesai})
                        </p>
                      </div>
                      <StatusPeminjamanBadge status={item.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Tampilan Peminjam (atau Ringkasan Pribadi Admin juga terlihat rapi) */}
      {!isAdmin && (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Peminjaman Aktif
                </span>
                <PackageCheck className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {borrowerStats.active}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Disetujui atau sedang Anda pinjam
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Menunggu Persetujuan
                </span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {borrowerStats.pending}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Sedang ditinjau oleh petugas/laboran
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Riwayat Selesai
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                {borrowerStats.completed}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Peminjaman telah dikembalikan
              </p>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Jadwal Terdekat Anda
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Daftar peminjaman yang akan berlangsung mulai hari ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('riwayat')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Lihat Semua Riwayat
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {borrowerStats.upcoming.length === 0 ? (
              <div className="py-10 text-center">
                <CalendarClock className="h-8 w-8 text-slate-400 mx-auto" />
                <p className="mt-2.5 text-sm text-slate-500 dark:text-slate-400">
                  Belum ada jadwal peminjaman terdekat.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {borrowerStats.upcoming.map((item) => (
                  <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {item.namaAset}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                        {formatTanggalIndonesia(item.tanggalPinjam)} · {item.jamMulai}–{item.jamSelesai} · {item.keperluan}
                      </p>
                    </div>
                    <StatusPeminjamanBadge status={item.status} isOverdue={isBookingOverdue(item)} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
