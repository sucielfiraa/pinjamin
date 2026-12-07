import { CalendarCheck2, Moon, ShieldCheck, Sparkles, Sun, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useTheme } from '../contexts/ThemeContext';

interface LoginPageProps {
  onLogin: () => void;
  isLoading: boolean;
  errorMsg: string | null;
}

export function LoginPage({ onLogin, isLoading, errorMsg }: LoginPageProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Pinjamin
          </span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:col-span-6 flex flex-col justify-center rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 sm:p-10 shadow-sm"
          >
            <p className="text-sm font-semibold text-teal-600 dark:text-teal-400">
              Portal Sarana & Prasarana Kampus
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
              Pinjam alat dan ruangan kampus tanpa bentrok jadwal.
            </h1>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              Ajukan peminjaman proyektor, kamera, laboratorium komputer, hingga aula secara transparan untuk mahasiswa dan dosen dengan verifikasi otomatis ketersediaan.
            </p>

            <div className="mt-8 space-y-3.5 border-t border-slate-100 dark:border-slate-800 pt-6">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Deteksi Bentrok & Cek Stok Real-Time
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Otomatis memeriksa sisa unit alat dan ketersediaan jam ruangan sebelum pengajuan dikirim.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Alur Persetujuan Laboran Terpantau
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Pantau status pengajuan dari menunggu, disetujui, dipinjam, hingga dikembalikan.
                  </p>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
                {errorMsg}
              </div>
            )}

            <div className="mt-8">
              <button
                type="button"
                onClick={onLogin}
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-3 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all cursor-pointer"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#ffffff"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{isLoading ? 'Menghubungkan akun Google...' : 'Masuk dengan Google'}</span>
              </button>
              <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">
                Gunakan akun Google kampus Anda untuk masuk sebagai peminjam atau admin.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 min-h-[300px] lg:min-h-[520px] shadow-sm"
          >
            <img
              src="/src/assets/images/campus_login_hero_1796667019336.jpg"
              alt="Suasana ruang kolaborasi dan laboratorium kampus modern"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-7 sm:p-8 text-white">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-teal-200">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Terintegrasi Kalender Mingguan Kampus</span>
              </div>
              <p className="mt-2 font-display text-xl sm:text-2xl font-bold leading-snug max-w-md [text-wrap:balance]">
                Satu sistem terpusat untuk inventaris laboratorium, media, dan ruang seminar.
              </p>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
