import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  RotateCcw,
  Wrench,
  XCircle,
  Ban,
} from 'lucide-react';
import type { StatusAset, StatusPeminjaman } from '../types';

export function StatusPeminjamanBadge({
  status,
  isOverdue = false,
}: {
  status: StatusPeminjaman;
  isOverdue?: boolean;
}) {
  if (isOverdue && (status === 'dipinjam' || status === 'disetujui')) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800 dark:border-orange-800/60 dark:bg-orange-950/60 dark:text-orange-300 whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        Terlambat
      </span>
    );
  }

  switch (status) {
    case 'menunggu':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300 whitespace-nowrap shrink-0">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          Menunggu
        </span>
      );
    case 'disetujui':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap shrink-0">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          Disetujui
        </span>
      );
    case 'ditolak':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300 whitespace-nowrap shrink-0">
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          Ditolak
        </span>
      );
    case 'dipinjam':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300 whitespace-nowrap shrink-0">
          <PackageCheck className="h-3.5 w-3.5 shrink-0" />
          Dipinjam
        </span>
      );
    case 'dikembalikan':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 whitespace-nowrap shrink-0">
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          Dikembalikan
        </span>
      );
    case 'dibatalkan':
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 whitespace-nowrap shrink-0">
          <Ban className="h-3.5 w-3.5 shrink-0" />
          Dibatalkan
        </span>
      );
  }
}

export function StatusAsetBadge({ status }: { status: StatusAset }) {
  if (status === 'tersedia') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300 whitespace-nowrap shrink-0">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Tersedia
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300 whitespace-nowrap shrink-0">
      <Wrench className="h-3.5 w-3.5 shrink-0" />
      Perawatan
    </span>
  );
}
